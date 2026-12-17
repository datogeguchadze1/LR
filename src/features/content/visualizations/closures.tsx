"use client";

import { clsx } from "clsx";
import { useI18n } from "@/lib/i18n/client";
import { Panel, StepPlayer, type Step } from "./player";

type Env = {
  id: string;
  name: string;
  bindings: [string, string][];
  outer?: string;
  active?: boolean;
  retained?: boolean;
};
type State = { stack: string[]; envs: Env[]; functions: { name: string; env: string }[]; output: string[] };

const CODE = `function makeCounter() {
  let count = 0;
  return function increment() {
    count += 1;
    return count;
  };
}

const next = makeCounter();
next();
next();`;

const g = (bindings: [string, string][], active = false): Env => ({
  id: "global",
  name: "Global",
  bindings,
  active,
});

const steps: Step<State>[] = [
  {
    line: 1,
    state: {
      stack: ["global"],
      envs: [
        g(
          [
            ["makeCounter", "fn"],
            ["next", "<uninitialized>"],
          ],
          true,
        ),
      ],
      functions: [{ name: "makeCounter", env: "global" }],
      output: [],
    },
    description: {
      en: "The script starts. The global environment holds makeCounter (a function object whose [[Environment]] is the global environment) and next, which is in its temporal dead zone.",
      ka: "Script იწყება. გლობალურ გარემოში არის makeCounter (ფუნქციის ობიექტი, რომლის [[Environment]] გლობალური გარემოა) და next, რომელიც ჯერ temporal dead zone-შია.",
    },
  },
  {
    line: 9,
    state: {
      stack: ["global", "makeCounter()"],
      envs: [
        g([
          ["makeCounter", "fn"],
          ["next", "<uninitialized>"],
        ]),
        {
          id: "mc1",
          name: "makeCounter call",
          bindings: [["count", "<uninitialized>"]],
          outer: "Global",
          active: true,
        },
      ],
      functions: [{ name: "makeCounter", env: "global" }],
      output: [],
    },
    description: {
      en: "Calling makeCounter creates a new environment record. Its outer reference is makeCounter's [[Environment]], the global environment, because that is where makeCounter was written.",
      ka: "makeCounter-ის გამოძახება ქმნის ახალ environment record-ს. მისი გარე მიმართვა არის makeCounter-ის [[Environment]], ანუ გლობალური გარემო, რადგან makeCounter იქ დაიწერა.",
    },
  },
  {
    line: 2,
    state: {
      stack: ["global", "makeCounter()"],
      envs: [
        g([
          ["makeCounter", "fn"],
          ["next", "<uninitialized>"],
        ]),
        { id: "mc1", name: "makeCounter call", bindings: [["count", "0"]], outer: "Global", active: true },
      ],
      functions: [{ name: "makeCounter", env: "global" }],
      output: [],
    },
    description: {
      en: "let count = 0 initialises the binding count inside the call's environment.",
      ka: "let count = 0 ამ გამოძახების გარემოში count binding-ს ინიციალიზაციას უკეთებს.",
    },
  },
  {
    line: 3,
    state: {
      stack: ["global", "makeCounter()"],
      envs: [
        g([
          ["makeCounter", "fn"],
          ["next", "<uninitialized>"],
        ]),
        { id: "mc1", name: "makeCounter call", bindings: [["count", "0"]], outer: "Global", active: true },
      ],
      functions: [
        { name: "makeCounter", env: "global" },
        { name: "increment", env: "makeCounter call" },
      ],
      output: [],
    },
    description: {
      en: "Evaluating the function expression creates increment. Its [[Environment]] slot is set to the current environment: the makeCounter call. This link is the closure.",
      ka: "Function expression-ის შესრულება ქმნის increment-ს. მისი [[Environment]] slot მიმდინარე გარემოზე, ანუ makeCounter-ის გამოძახებაზე, მიუთითებს. ეს კავშირი არის closure.",
    },
  },
  {
    line: 9,
    state: {
      stack: ["global"],
      envs: [
        g(
          [
            ["makeCounter", "fn"],
            ["next", "increment"],
          ],
          true,
        ),
        { id: "mc1", name: "makeCounter call", bindings: [["count", "0"]], outer: "Global", retained: true },
      ],
      functions: [
        { name: "makeCounter", env: "global" },
        { name: "increment", env: "makeCounter call" },
      ],
      output: [],
    },
    description: {
      en: "makeCounter returns and leaves the call stack, but its environment is not discarded: increment still references it, and next references increment.",
      ka: "makeCounter სრულდება და call stack-იდან გადის, მაგრამ მისი გარემო არ იშლება: increment კვლავ მიმართავს მას, ხოლო next მიმართავს increment-ს.",
    },
  },
  {
    line: 10,
    state: {
      stack: ["global", "increment()"],
      envs: [
        g([
          ["makeCounter", "fn"],
          ["next", "increment"],
        ]),
        { id: "mc1", name: "makeCounter call", bindings: [["count", "0"]], outer: "Global", retained: true },
        { id: "inc1", name: "increment call", bindings: [], outer: "makeCounter call", active: true },
      ],
      functions: [
        { name: "makeCounter", env: "global" },
        { name: "increment", env: "makeCounter call" },
      ],
      output: [],
    },
    description: {
      en: "next() runs increment. The new environment's outer reference is increment's [[Environment]]: the retained makeCounter environment, not the global code that called it.",
      ka: "next() უშვებს increment-ს. ახალი გარემოს გარე მიმართვა არის increment-ის [[Environment]], ანუ შენახული makeCounter-ის გარემო, და არა გლობალური კოდი, რომელმაც ის გამოიძახა.",
    },
  },
  {
    line: 4,
    state: {
      stack: ["global", "increment()"],
      envs: [
        g([
          ["makeCounter", "fn"],
          ["next", "increment"],
        ]),
        {
          id: "mc1",
          name: "makeCounter call",
          bindings: [["count", "1"]],
          outer: "Global",
          retained: true,
          active: true,
        },
        { id: "inc1", name: "increment call", bindings: [], outer: "makeCounter call" },
      ],
      functions: [
        { name: "makeCounter", env: "global" },
        { name: "increment", env: "makeCounter call" },
      ],
      output: [],
    },
    description: {
      en: "count is not in increment's own environment, so lookup follows the outer reference and updates count in the retained environment to 1.",
      ka: "count increment-ის საკუთარ გარემოში არ არის, ამიტომ ძებნა გარე მიმართვას მიჰყვება და შენახულ გარემოში count-ს 1-მდე ზრდის.",
    },
  },
  {
    line: 11,
    state: {
      stack: ["global", "increment()"],
      envs: [
        g([
          ["makeCounter", "fn"],
          ["next", "increment"],
        ]),
        {
          id: "mc1",
          name: "makeCounter call",
          bindings: [["count", "2"]],
          outer: "Global",
          retained: true,
          active: true,
        },
        { id: "inc2", name: "increment call", bindings: [], outer: "makeCounter call" },
      ],
      functions: [
        { name: "makeCounter", env: "global" },
        { name: "increment", env: "makeCounter call" },
      ],
      output: [],
    },
    description: {
      en: "The second call gets a fresh environment of its own, but both calls share the same outer environment, so count continues from 1 to 2.",
      ka: "მეორე გამოძახება საკუთარ ახალ გარემოს იღებს, მაგრამ ორივე გამოძახებას ერთი და იგივე გარე გარემო აქვს, ამიტომ count 1-დან 2-მდე გრძელდება.",
    },
  },
];

const text = {
  en: {
    title: "Closures: environments that outlive their call",
    stack: "Call stack",
    envs: "Environment records",
    fns: "Function objects",
    outer: "outer",
    retained: "kept alive by a closure",
    env: "[[Environment]]",
  },
  ka: {
    title: "Closure-ები: გარემოები, რომლებიც გამოძახებას გადარჩებიან",
    stack: "Call stack",
    envs: "Environment record-ები",
    fns: "ფუნქციის ობიექტები",
    outer: "outer",
    retained: "ცოცხალია closure-ის გამო",
    env: "[[Environment]]",
  },
};

export default function ClosuresVisualization() {
  const { locale } = useI18n();
  const l = text[locale];
  return (
    <StepPlayer
      title={{ en: text.en.title, ka: text.ka.title }}
      steps={steps}
      code={CODE}
      render={(state) => (
        <div className="grid gap-3 sm:grid-cols-[9rem_1fr]">
          <Panel label={l.stack}>
            <ol className="flex flex-col-reverse gap-1.5">
              {state.stack.map((frame, i) => (
                <li
                  key={`${frame}-${i}`}
                  className={clsx(
                    "rounded-sm border px-2 py-1 font-mono text-xs transition-all duration-300",
                    i === state.stack.length - 1
                      ? "border-accent bg-accent-soft text-fg"
                      : "border-border text-muted",
                  )}
                >
                  {frame}
                </li>
              ))}
            </ol>
          </Panel>
          <div className="space-y-3">
            <Panel label={l.envs}>
              <ul className="space-y-2">
                {state.envs.map((env) => (
                  <li
                    key={env.id}
                    className={clsx(
                      "rounded-sm border px-2.5 py-1.5 text-xs transition-all duration-300",
                      env.active
                        ? "border-accent bg-accent-soft"
                        : env.retained
                          ? "border-warning/60 bg-warning-soft/50"
                          : "border-border",
                    )}
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="font-semibold text-fg">{env.name}</span>
                      {env.outer ? (
                        <span className="font-mono text-subtle">
                          {l.outer}: {env.outer}
                        </span>
                      ) : null}
                    </div>
                    {env.bindings.length ? (
                      <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-3 font-mono">
                        {env.bindings.map(([k, v]) => (
                          <div key={k} className="contents">
                            <dt className="text-muted">{k}</dt>
                            <dd className="text-fg">{v}</dd>
                          </div>
                        ))}
                      </dl>
                    ) : null}
                    {env.retained && !env.active ? <p className="mt-1 text-warning">{l.retained}</p> : null}
                  </li>
                ))}
              </ul>
            </Panel>
            <Panel label={l.fns}>
              <ul className="space-y-1 font-mono text-xs">
                {state.functions.map((f) => (
                  <li key={f.name}>
                    <span className="text-fg">{f.name}</span>
                    <span className="text-subtle">
                      {" "}
                      {l.env} = {f.env}
                    </span>
                  </li>
                ))}
              </ul>
            </Panel>
          </div>
        </div>
      )}
    />
  );
}
