/**
 * Runs React code inside the sandbox iframe. Serialised with
 * Function.prototype.toString like worker-main.ts, so it must not reference
 * anything outside itself except `createExpect`, which is passed in. The content
 * tests call it directly in jsdom.
 */
import type { createExpect as CreateExpect } from "./expect";
import type { ConsoleEntry, RunResponse, TestOutcome, TestSpec } from "./worker-main";

export type ReactKit = { modules: Record<string, Record<string, unknown>> };

export type ReactRequest = {
  mode: "tests" | "preview";
  /** Result of reactBody(). */
  body: string;
  /** What static tests read. */
  source: string;
  tests: TestSpec[];
};

export type ReactResponse = RunResponse & { hasApp: boolean };

export async function reactMain(
  kit: ReactKit,
  createExpect: typeof CreateExpect,
  request: ReactRequest,
  onConsole?: (entry: ConsoleEntry) => void,
): Promise<ReactResponse> {
  const GUARD_MS = 2000;
  const MAX_ENTRIES = 300;
  const { expect, format } = createExpect();
  const entries: ConsoleEntry[] = [];
  const started = performance.now();
  const later = setTimeout;

  // ---- Guard against endless loops -----------------------------------------
  let taskStart = 0;
  let calls = 0;
  let stopped: Error | null = null;
  const guard = () => {
    if (stopped) throw stopped;
    if (!taskStart) {
      taskStart = performance.now();
      // Fires only when the running code has paused, so it marks a new task.
      later(() => {
        taskStart = 0;
      }, 0);
    }
    calls += 1;
    if (calls % 64 === 0 && performance.now() - taskStart > GUARD_MS) {
      stopped = new Error("Stopped: the code ran for 2 seconds without a pause. Check for an endless loop.");
      throw stopped;
    }
  };

  // ---- Console --------------------------------------------------------------
  const push = (level: ConsoleEntry["level"], args: unknown[]) => {
    const rest = [...args];
    let first = rest.shift();
    // React passes its explanations as a format string.
    if (typeof first === "string")
      first = first.replace(/%[sdo]/g, () => (rest.length ? String(rest.shift()) : ""));
    const describe = (value: unknown) =>
      typeof value === "string"
        ? value
        : value instanceof Error
          ? `${value.name}: ${value.message}`
          : format(value);
    const text = [first, ...rest].map(describe).join(" ").trim().slice(0, 2000);
    if (level === "error" && text.startsWith("Maximum update depth exceeded")) {
      // An effect that sets its own state renders for ever, with pauses in between.
      stopped ??= new Error(
        "Stopped: the component renders again and again. Check the dependencies of your effects.",
      );
    }
    if (entries.length >= MAX_ENTRIES) return;
    const entry = { level, text };
    entries.push(entry);
    onConsole?.(entry);
  };
  const originalConsole = globalThis.console;
  // React also uses other methods of the browser, such as console.timeStamp.
  const sandboxConsole = Object.assign(Object.create(originalConsole) as object, {
    log: (...args: unknown[]) => push("log", args),
    info: (...args: unknown[]) => push("info", args),
    debug: (...args: unknown[]) => push("log", args),
    table: (...args: unknown[]) => push("log", args),
    warn: (...args: unknown[]) => push("warn", args),
    error: (...args: unknown[]) => push("error", args),
  });
  const scope = globalThis as unknown as { console: unknown; IS_REACT_ACT_ENVIRONMENT?: boolean };
  const onError = (event: ErrorEvent) => {
    event.preventDefault();
    push("error", [event.error ?? event.message]);
  };

  // Sending a form would replace this document, and with it the running code.
  const onSubmit = (event: SubmitEvent) => {
    if (event.defaultPrevented) return;
    event.preventDefault();
    push("error", ["The form was sent, and the page would load again. Is event.preventDefault() missing?"]);
  };

  const response: ReactResponse = { console: entries, durationMs: 0, hasApp: false };
  const fail = (error: unknown) => {
    const e = error instanceof Error ? error : new Error(String(error));
    response.error = { name: e.name, message: e.message };
  };

  type Program = {
    App?: unknown;
    tests: (testing: object, expect: unknown, logs: ConsoleEntry[]) => (() => Promise<void>)[];
  };
  const load = () =>
    new Function("__modules", "__guard", "console", request.body)(
      kit.modules,
      guard,
      sandboxConsole,
    ) as Program;

  scope.console = sandboxConsole;
  window.addEventListener("error", onError);
  window.addEventListener("submit", onSubmit);

  if (request.mode === "preview") {
    // The page stays alive: the student can use the component, and later output is reported too.
    scope.IS_REACT_ACT_ENVIRONMENT = false;
    try {
      const { App } = load();
      response.hasApp = typeof App === "function";
      if (response.hasApp) {
        const { createElement } = kit.modules.react as unknown as { createElement: (c: unknown) => unknown };
        const { createRoot } = kit.modules["react-dom/client"] as unknown as {
          createRoot: (el: Element) => { render: (node: unknown) => void };
        };
        createRoot(document.getElementById("root")!).render(createElement(App));
      }
    } catch (error) {
      fail(error);
    }
    response.durationMs = Math.round(performance.now() - started);
    return response;
  }

  const testing = kit.modules["@testing-library/react"] as unknown as { cleanup: () => void };
  const userEvent = kit.modules["@testing-library/user-event"].userEvent;
  const outcomes = new Map<string, TestOutcome>();
  const record = (test: TestSpec, error?: unknown) => {
    const e = error as { message?: string; expected?: string; actual?: string } | undefined;
    outcomes.set(test.id, {
      id: test.id,
      name: test.name,
      passed: error === undefined,
      // Testing Library appends the whole page to its messages.
      ...(error !== undefined
        ? { message: (e?.message ?? String(error)).split("\n\n")[0].slice(0, 600) }
        : {}),
      ...(e?.expected !== undefined ? { expected: e.expected } : {}),
      ...(e?.actual !== undefined ? { actual: e.actual } : {}),
    });
  };

  // ---- Focus ----------------------------------------------------------------
  // Browsers do not let a hidden frame take the focus, and it should stay in the
  // student's editor anyway. So the tests get a focus that exists only in here.
  const simulateFocus = () => {
    const FOCUSABLE =
      'input:not([type=hidden]), button, select, textarea, a[href], [tabindex], [contenteditable=""], [contenteditable=true], summary';
    const proto = HTMLElement.prototype;
    const { focus, blur } = proto;
    let last: HTMLElement | null = null;
    const active = () => (last?.isConnected ? last : null);
    const fire = (target: HTMLElement, type: string, relatedTarget: HTMLElement | null) =>
      target.dispatchEvent(
        new FocusEvent(type, {
          bubbles: type.startsWith("focus") && type !== "focus",
          composed: true,
          relatedTarget,
        }),
      );
    const leave = (next: HTMLElement | null) => {
      const previous = active();
      last = null;
      if (!previous) return;
      fire(previous, "blur", next);
      fire(previous, "focusout", next);
    };
    const enter = (element: HTMLElement) => {
      const previous = active();
      if (previous === element || !element.isConnected) return;
      if (!element.matches(FOCUSABLE) || element.matches(":disabled")) return;
      leave(element);
      last = element;
      fire(element, "focus", previous);
      fire(element, "focusin", previous);
    };
    proto.focus = function (this: HTMLElement) {
      enter(this);
    };
    proto.blur = function (this: HTMLElement) {
      if (active() === this) leave(null);
    };
    const own = {
      activeElement: { configurable: true, get: () => active() ?? document.body },
      visibilityState: { configurable: true, get: () => "visible" },
      hasFocus: { configurable: true, value: () => true },
    };
    Object.defineProperties(document, own);
    return () => {
      proto.focus = focus;
      proto.blur = blur;
      for (const key of Object.keys(own)) Reflect.deleteProperty(document, key);
    };
  };

  scope.IS_REACT_ACT_ENVIRONMENT = true;
  const restoreFocus = simulateFocus();
  try {
    const unit = request.tests.filter((t) => t.kind === "unit");
    let factories: (() => Promise<void>)[] = [];
    try {
      const program = load();
      response.hasApp = typeof program.App === "function";
      factories = program.tests({ ...testing, userEvent }, expect, entries);
    } catch (error) {
      fail(error);
    }
    for (const [index, test] of unit.entries()) {
      if (!factories[index]) {
        record(test, new Error(response.error?.message ?? "Not run"));
        continue;
      }
      try {
        await factories[index]();
        record(test);
      } catch (error) {
        record(test, error ?? new Error("Unknown error"));
      }
      try {
        testing.cleanup();
      } catch {
        // A component that fails while unmounting has already been reported.
      }
      document.body.replaceChildren();
    }
    for (const test of request.tests.filter((t) => t.kind === "static")) {
      try {
        new Function("expect", "source", test.code)(expect, request.source);
        record(test);
      } catch (error) {
        record(test, error);
      }
    }
  } finally {
    window.removeEventListener("error", onError);
    window.removeEventListener("submit", onSubmit);
    restoreFocus();
    scope.console = originalConsole;
  }
  response.tests = request.tests.flatMap((t) => outcomes.get(t.id) ?? []);
  response.durationMs = Math.round(performance.now() - started);
  return response;
}
