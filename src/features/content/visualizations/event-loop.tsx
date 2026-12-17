"use client";

import { clsx } from "clsx";
import { useI18n } from "@/lib/i18n/client";
import { Panel, StepPlayer, type Step } from "./player";

type State = {
  stack: string[];
  webApis: string[];
  tasks: string[];
  microtasks: string[];
  output: string[];
  phase: "script" | "microtasks" | "task" | "idle";
};

const CODE = `console.log("A");

setTimeout(() => console.log("B"), 0);

Promise.resolve().then(() => console.log("C"));

queueMicrotask(() => console.log("D"));

console.log("E");`;

const s = (p: Partial<State>, prev?: State): State => ({
  stack: [],
  webApis: [],
  tasks: [],
  microtasks: [],
  output: [],
  phase: "script",
  ...prev,
  ...p,
});

const steps: Step<State>[] = [];
const push = (line: number | undefined, state: State, en: string, ka: string) =>
  steps.push({ line, state, description: { en, ka } });

let st = s({ stack: ["script"] });
push(
  undefined,
  st,
  "The whole script runs as one task. The engine pushes it onto the call stack.",
  "მთელი script ერთი task-ის სახით სრულდება. ძრავი მას call stack-ზე ათავსებს.",
);
st = s({ stack: ["script", 'console.log("A")'] }, st);
push(
  1,
  st,
  'console.log("A") is called. It runs synchronously on top of the stack.',
  'გამოიძახება console.log("A"). ის სინქრონულად სრულდება stack-ის თავში.',
);
st = s({ stack: ["script"], output: ["A"] }, st);
push(
  1,
  st,
  "A is printed and the call returns, so its frame leaves the stack.",
  "იბეჭდება A, გამოძახება სრულდება და მისი frame stack-იდან გადის.",
);
st = s({ webApis: ["timer 0 ms: () => log B"] }, st);
push(
  3,
  st,
  "setTimeout hands the callback and a 0 ms timer to the host (browser or Node.js). JavaScript does not wait: the stack moves on immediately.",
  "setTimeout callback-ს და 0 ms-იან ტაიმერს host-ს (ბრაუზერს ან Node.js-ს) გადასცემს. JavaScript არ ელოდება: stack მაშინვე გრძელდება.",
);
st = s({ webApis: [], tasks: ["() => log B"] }, st);
push(
  3,
  st,
  "The timer expires. Its callback is placed in the task queue (also called the macrotask queue). It cannot run until the stack is empty.",
  "ტაიმერი იწურება. მისი callback task queue-ში (macrotask queue-ში) ხვდება. ის ვერ შესრულდება, სანამ stack ცარიელი არ გახდება.",
);
st = s({ microtasks: ["() => log C"] }, st);
push(
  5,
  st,
  "The promise is already resolved, so .then() queues its reaction immediately in the microtask queue.",
  "Promise უკვე resolved-ია, ამიტომ .then() თავის reaction-ს მაშინვე microtask queue-ში ათავსებს.",
);
st = s({ microtasks: ["() => log C", "() => log D"] }, st);
push(
  7,
  st,
  "queueMicrotask adds a second microtask behind the first one. Microtasks keep their order.",
  "queueMicrotask პირველის უკან მეორე microtask-ს ამატებს. Microtask-ები რიგს ინარჩუნებენ.",
);
st = s({ stack: ["script"], output: ["A", "E"] }, st);
push(
  9,
  st,
  'console.log("E") runs synchronously, so E is printed before any queued callback.',
  'console.log("E") სინქრონულად სრულდება, ამიტომ E ნებისმიერ რიგში მდგომ callback-ზე ადრე იბეჭდება.',
);
st = s({ stack: [], phase: "microtasks" }, st);
push(
  undefined,
  st,
  "The script task finishes and the stack is empty. Before taking the next task, the event loop drains the entire microtask queue.",
  "Script-ის task სრულდება და stack ცარიელია. შემდეგი task-ის აღებამდე event loop microtask queue-ს მთლიანად ცლის.",
);
st = s({ stack: ["() => log C"], microtasks: ["() => log D"] }, st);
push(5, st, "The first microtask moves onto the stack.", "პირველი microtask stack-ზე გადადის.");
st = s({ stack: [], output: ["A", "E", "C"] }, st);
push(5, st, "C is printed.", "იბეჭდება C.");
st = s({ stack: ["() => log D"], microtasks: [] }, st);
push(
  7,
  st,
  "The queue is not empty yet, so the next microtask runs right away. Microtasks added now would also run before any task.",
  "რიგი ჯერ ცარიელი არ არის, ამიტომ შემდეგი microtask მაშინვე სრულდება. ახლა დამატებული microtask-ებიც ნებისმიერ task-ზე ადრე შესრულდებოდა.",
);
st = s({ stack: [], output: ["A", "E", "C", "D"], phase: "idle" }, st);
push(
  7,
  st,
  "D is printed. The microtask queue is empty, so the browser may now render a frame before the next task.",
  "იბეჭდება D. Microtask queue ცარიელია, ამიტომ ბრაუზერს ახლა შეუძლია frame-ის დახატვა შემდეგ task-მდე.",
);
st = s({ stack: ["() => log B"], tasks: [], phase: "task" }, st);
push(
  3,
  st,
  "The event loop takes the oldest task: the timer callback.",
  "Event loop უძველეს task-ს იღებს: ტაიმერის callback-ს.",
);
st = s({ stack: [], output: ["A", "E", "C", "D", "B"], phase: "idle" }, st);
push(
  3,
  st,
  "B is printed last, even though its delay was 0 ms. Final order: A, E, C, D, B.",
  "B ბოლოს იბეჭდება, მიუხედავად იმისა, რომ დაყოვნება 0 ms იყო. საბოლოო რიგი: A, E, C, D, B.",
);

const text = {
  en: {
    title: "The event loop: tasks and microtasks",
    stack: "Call stack",
    web: "Web APIs / host",
    tasks: "Task queue",
    micro: "Microtask queue",
    out: "Console",
    empty: "empty",
  },
  ka: {
    title: "Event loop: task-ები და microtask-ები",
    stack: "Call stack",
    web: "Web API-ები / host",
    tasks: "Task queue",
    micro: "Microtask queue",
    out: "Console",
    empty: "ცარიელია",
  },
};

function Items({ items, empty, tone }: { items: string[]; empty: string; tone: string }) {
  return items.length ? (
    <ul className="space-y-1">
      {items.map((item, i) => (
        <li
          key={`${item}-${i}`}
          className={clsx("rounded-sm border px-2 py-1 font-mono text-xs transition-all duration-300", tone)}
        >
          {item}
        </li>
      ))}
    </ul>
  ) : (
    <p className="text-xs text-subtle">{empty}</p>
  );
}

export default function EventLoopVisualization() {
  const { locale } = useI18n();
  const l = text[locale];
  return (
    <StepPlayer
      title={{ en: text.en.title, ka: text.ka.title }}
      steps={steps}
      code={CODE}
      render={(state) => (
        <div className="grid gap-3 sm:grid-cols-2">
          <Panel label={l.stack}>
            <div className="flex flex-col-reverse gap-1">
              <Items items={state.stack} empty={l.empty} tone="border-accent bg-accent-soft text-fg" />
            </div>
          </Panel>
          <Panel label={l.web}>
            <Items items={state.webApis} empty={l.empty} tone="border-border text-muted" />
          </Panel>
          <Panel label={l.micro} className={state.phase === "microtasks" ? "border-accent" : undefined}>
            <Items
              items={state.microtasks}
              empty={l.empty}
              tone="border-success/50 bg-success-soft text-fg"
            />
          </Panel>
          <Panel label={l.tasks} className={state.phase === "task" ? "border-accent" : undefined}>
            <Items items={state.tasks} empty={l.empty} tone="border-warning/50 bg-warning-soft text-fg" />
          </Panel>
          <Panel label={l.out} className="sm:col-span-2">
            <p className="font-mono text-sm">
              {state.output.length ? (
                state.output.join("  ")
              ) : (
                <span className="text-xs text-subtle">{l.empty}</span>
              )}
            </p>
          </Panel>
        </div>
      )}
    />
  );
}
