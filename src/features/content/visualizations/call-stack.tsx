"use client";

import { useI18n } from "@/lib/i18n/client";
import { OutputPanel, StackPanel } from "./parts";
import { StepPlayer, type Step } from "./player";

type Frame = { name: string; variables?: string };
type State = { stack: Frame[]; output: string[] };

export const code = `function greet(name) {
  const text = addHello(name);
  console.log(text);
}

function addHello(name) {
  return "Hello, " + name;
}

greet("Ana");
console.log("done");`;

const script: Frame = { name: "script" };
const greet = (text?: string): Frame => ({
  name: 'greet("Ana")',
  variables: text ? `name: "Ana", text: "${text}"` : 'name: "Ana"',
});

export const steps: Step<State>[] = [
  {
    state: { stack: [script], output: [] },
    description: {
      en: "The script starts. Its frame is the first one on the call stack. The two functions are only defined, not executed.",
      ka: "პროგრამა იწყება. call stack-ზე პირველი მისი frame დევს. ორივე ფუნქცია მხოლოდ განსაზღვრულია და ჯერ არ სრულდება.",
    },
  },
  {
    line: 10,
    state: { stack: [script, greet()], output: [] },
    description: {
      en: 'greet("Ana") is called. A new frame with its own variables goes on top. The script waits in line 10.',
      ka: 'გამოიძახება greet("Ana"). ზემოდან ახალი frame იდება საკუთარი ცვლადებით. პროგრამა მე-10 ხაზზე ელოდება.',
    },
  },
  {
    line: 2,
    state: { stack: [script, greet(), { name: 'addHello("Ana")', variables: 'name: "Ana"' }], output: [] },
    description: {
      en: "greet needs the result of addHello, so another frame goes on top. Only the topmost function runs, and greet waits.",
      ka: "greet-ს addHello-ს შედეგი სჭირდება, ამიტომ ზემოდან კიდევ ერთი frame იდება. სრულდება მხოლოდ ყველაზე ზედა ფუნქცია, greet კი ელოდება.",
    },
  },
  {
    line: 7,
    state: { stack: [script, greet(), { name: 'addHello("Ana")', variables: 'name: "Ana"' }], output: [] },
    description: {
      en: 'addHello calculates "Hello, Ana" and returns it. Its variable name is a different one from the variable name in greet.',
      ka: 'addHello ითვლის "Hello, Ana"-ს და აბრუნებს. მისი ცვლადი name greet-ის ცვლადი name-ისგან განსხვავებულია.',
    },
  },
  {
    line: 2,
    state: { stack: [script, greet("Hello, Ana")], output: [] },
    description: {
      en: "The frame of addHello is removed together with its variables. greet continues exactly where it stopped and stores the result in text.",
      ka: "addHello-ს frame თავის ცვლადებთან ერთად იშლება. greet ზუსტად იქიდან აგრძელებს, სადაც გაჩერდა, და შედეგს text-ში ინახავს.",
    },
  },
  {
    line: 3,
    state: { stack: [script, greet("Hello, Ana"), { name: "console.log(text)" }], output: ["Hello, Ana"] },
    description: {
      en: "console.log is a function too, so it gets a frame as well. It prints the text.",
      ka: "console.log-იც ფუნქციაა, ამიტომ მასაც frame აქვს. ის ტექსტს ბეჭდავს.",
    },
  },
  {
    line: 4,
    state: { stack: [script, greet("Hello, Ana")], output: ["Hello, Ana"] },
    description: {
      en: "greet reaches its end. Without return, the result is undefined.",
      ka: "greet ბოლომდე მივიდა. return-ის გარეშე შედეგი undefined-ია.",
    },
  },
  {
    line: 11,
    state: { stack: [script, { name: 'console.log("done")' }], output: ["Hello, Ana", "done"] },
    description: {
      en: "The frame of greet is gone, and the script continues with the next line.",
      ka: "greet-ის frame აღარ არის და პროგრამა შემდეგი ხაზით აგრძელებს.",
    },
  },
  {
    state: { stack: [], output: ["Hello, Ana", "done"] },
    description: {
      en: "The script is finished, and the stack is empty. The frame that came last always left first.",
      ka: "პროგრამა დასრულდა და stack ცარიელია. ბოლოს მოსული frame ყოველთვის პირველი წავიდა.",
    },
  },
];

const text = {
  en: { title: "The call stack", stack: "Call stack", out: "Console", empty: "empty" },
  ka: { title: "Call stack", stack: "Call stack", out: "კონსოლი", empty: "ცარიელია" },
};

export default function CallStackVisualization() {
  const { locale } = useI18n();
  const l = text[locale];
  return (
    <StepPlayer
      title={{ en: text.en.title, ka: text.ka.title }}
      steps={steps}
      code={code}
      render={(state) => (
        <div className="grid gap-3 sm:grid-cols-2">
          <StackPanel
            label={l.stack}
            empty={l.empty}
            frames={state.stack.map((f) => ({ name: f.name, details: f.variables }))}
          />
          <OutputPanel label={l.out} empty={l.empty} lines={state.output} />
        </div>
      )}
    />
  );
}
