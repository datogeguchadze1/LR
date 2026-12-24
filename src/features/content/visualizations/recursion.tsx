"use client";

import { useI18n } from "@/lib/i18n/client";
import { OutputPanel, StackPanel, type Tone } from "./parts";
import { StepPlayer, type Step } from "./player";

type Frame = { n: number; result?: number };
type State = { frames: Frame[]; output: string[]; down: boolean };

export const code = `function factorial(n) {
  if (n === 1) return 1;
  return n * factorial(n - 1);
}

console.log(factorial(4));`;

export function factorialSteps(start: number): Step<State>[] {
  const steps: Step<State>[] = [];
  const frames: Frame[] = [];
  const frame = (line: number, down: boolean, en: string, ka: string, output: string[] = []) =>
    steps.push({
      line,
      state: { frames: frames.map((f) => ({ ...f })), output, down },
      description: { en, ka },
    });

  function factorial(n: number): number {
    frames.push({ n });
    if (n === 1) {
      frame(
        1,
        true,
        "factorial(1) is called. Four calls are now open, and each has its own n.".replace(
          "Four",
          String(start),
        ),
        `გამოიძახება factorial(1). ახლა ღიაა ${start} გამოძახება და თითოეულს საკუთარი n აქვს.`,
      );
      frames[frames.length - 1].result = 1;
      frame(
        2,
        false,
        "This is the base case. The answer is known without another call, so now the way back begins.",
        "ეს base case-ია. პასუხი შემდეგი გამოძახების გარეშეც ცნობილია, ამიტომ აქედან უკან დაბრუნება იწყება.",
      );
      return 1;
    }
    frame(
      3,
      true,
      `factorial(${n}) needs factorial(${n - 1}) first. It has to wait and stays on the stack.`,
      `factorial(${n})-ს ჯერ factorial(${n - 1}) სჭირდება. ის ელოდება და stack-ზე რჩება.`,
    );
    const inner = factorial(n - 1);
    frames.pop();
    frames[frames.length - 1].result = n * inner;
    frame(
      3,
      false,
      `factorial(${n - 1}) returned ${inner} and is gone. Now ${n} * ${inner} = ${n * inner} can be calculated.`,
      `factorial(${n - 1})-მა ${inner} დააბრუნა და გაქრა. ახლა ${n} * ${inner} = ${n * inner} გამოითვლება.`,
    );
    return n * inner;
  }

  const result = factorial(start);
  frames.pop();
  frame(
    6,
    false,
    `The first call returns ${result}. The stack is empty again.`,
    `პირველი გამოძახება ${result}-ს აბრუნებს. stack ისევ ცარიელია.`,
    [String(result)],
  );
  return steps;
}

const steps = factorialSteps(4);

const text = {
  en: {
    title: "Recursion: down to the base case and back",
    stack: "Open calls",
    out: "Console",
    empty: "empty",
    waits: "waits for",
    returns: "returns",
    down: "On the way down",
    up: "On the way back",
  },
  ka: {
    title: "რეკურსია: base case-მდე და უკან",
    stack: "ღია გამოძახებები",
    out: "კონსოლი",
    empty: "ცარიელია",
    waits: "ელოდება",
    returns: "აბრუნებს",
    down: "გზა ქვემოთ",
    up: "გზა უკან",
  },
};

export default function RecursionVisualization() {
  const { locale } = useI18n();
  const l = text[locale];
  return (
    <StepPlayer
      title={{ en: text.en.title, ka: text.ka.title }}
      steps={steps}
      code={code}
      render={(state) => (
        <div>
          <p className="mb-2 text-xs font-semibold text-muted">{state.down ? l.down : l.up}</p>
          <div className="grid gap-3 sm:grid-cols-[1fr_10rem]">
            <StackPanel
              label={l.stack}
              empty={l.empty}
              frames={state.frames.map((f, i) => {
                const last = i === state.frames.length - 1;
                const tone: Tone = f.result !== undefined ? "done" : last ? "active" : "idle";
                return {
                  name: `factorial(${f.n})`,
                  tone,
                  details:
                    f.result !== undefined
                      ? `${l.returns} ${f.result}`
                      : f.n > 1
                        ? `${f.n} * ? (${l.waits} factorial(${f.n - 1}))`
                        : undefined,
                };
              })}
            />
            <OutputPanel label={l.out} empty={l.empty} lines={state.output} className="self-start" />
          </div>
        </div>
      )}
    />
  );
}
