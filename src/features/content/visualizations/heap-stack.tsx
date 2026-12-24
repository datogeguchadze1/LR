"use client";

import { clsx } from "clsx";
import { useI18n } from "@/lib/i18n/client";
import { boxClass, type Tone } from "./parts";
import { Panel, StepPlayer, type Step } from "./player";

/** A value that starts with # is a reference to an object on the heap. */
type Variable = { name: string; value: string; tone?: Tone };
type HeapObject = { id: string; color: string; tone?: Tone };
type State = { variables: Variable[]; heap: HeapObject[] };

export const code = `let a = 5;
let b = a;
b = 10;

const first = { color: "white" };
const second = first;
second.color = "green";

const copy = { ...first };
copy.color = "red";`;

const v = (name: string, value: string, tone?: Tone): Variable => ({ name, value, tone });
const o = (id: string, color: string, tone?: Tone): HeapObject => ({ id, color, tone });

export const steps: Step<State>[] = [
  {
    line: 1,
    state: { variables: [v("a", "5", "active")], heap: [] },
    description: {
      en: "A number is a simple value. It stands directly in the variable.",
      ka: "რიცხვი მარტივი მნიშვნელობაა. ის პირდაპირ ცვლადში დგას.",
    },
  },
  {
    line: 2,
    state: { variables: [v("a", "5"), v("b", "5", "active")], heap: [] },
    description: {
      en: "The value is copied. a and b have nothing to do with each other from now on.",
      ka: "მნიშვნელობა კოპირდება. ამის შემდეგ a-სა და b-ს ერთმანეთთან კავშირი აღარ აქვს.",
    },
  },
  {
    line: 3,
    state: { variables: [v("a", "5"), v("b", "10", "active")], heap: [] },
    description: {
      en: "Only b changes. a is still 5.",
      ka: "იცვლება მხოლოდ b. a ისევ 5-ია.",
    },
  },
  {
    line: 5,
    state: {
      variables: [v("a", "5"), v("b", "10"), v("first", "#1", "active")],
      heap: [o("#1", "white", "active")],
    },
    description: {
      en: "The object is created on the heap. The variable first contains only a reference to it, a kind of address. The number #1 is made up for this picture; JavaScript never shows it.",
      ka: "ობიექტი heap-ზე იქმნება. ცვლადი first მხოლოდ მასზე მითითებას შეიცავს, ერთგვარ მისამართს. ნომერი #1 ამ სურათისთვის არის მოგონილი; JavaScript მას არასდროს აჩვენებს.",
    },
  },
  {
    line: 6,
    state: {
      variables: [v("a", "5"), v("b", "10"), v("first", "#1"), v("second", "#1", "active")],
      heap: [o("#1", "white")],
    },
    description: {
      en: "Again the content of the variable is copied, but the content is a reference. Both variables now lead to the same object. No second object was created.",
      ka: "ისევ ცვლადის შიგთავსი კოპირდება, მაგრამ შიგთავსი მითითებაა. ორივე ცვლადი ახლა ერთსა და იმავე ობიექტთან მიდის. მეორე ობიექტი არ შექმნილა.",
    },
  },
  {
    line: 7,
    state: {
      variables: [v("a", "5"), v("b", "10"), v("first", "#1", "warning"), v("second", "#1", "active")],
      heap: [o("#1", "green", "active")],
    },
    description: {
      en: "The object is changed through second. first.color is green now too, because there is only this one object.",
      ka: "ობიექტი second-ის საშუალებით იცვლება. first.color-იც ახლა green-ია, რადგან მხოლოდ ეს ერთი ობიექტი არსებობს.",
    },
  },
  {
    line: 9,
    state: {
      variables: [v("a", "5"), v("b", "10"), v("first", "#1"), v("second", "#1"), v("copy", "#2", "active")],
      heap: [o("#1", "green"), o("#2", "green", "active")],
    },
    description: {
      en: "The braces create a new object, and the three dots copy the properties into it. copy has a reference of its own.",
      ka: "ფიგურული ფრჩხილები ახალ ობიექტს ქმნის, სამი წერტილი კი მასში თვისებებს აკოპირებს. copy-ს საკუთარი მითითება აქვს.",
    },
  },
  {
    line: 10,
    state: {
      variables: [v("a", "5"), v("b", "10"), v("first", "#1"), v("second", "#1"), v("copy", "#2", "active")],
      heap: [o("#1", "green"), o("#2", "red", "active")],
    },
    description: {
      en: "Only the new object becomes red. first === second is true, first === copy is false: the comparison looks at the references.",
      ka: "წითელი მხოლოდ ახალი ობიექტი ხდება. first === second არის true, first === copy კი false: შედარება მითითებებს უყურებს.",
    },
  },
];

const text = {
  en: {
    title: "Stack and heap: values and references",
    stack: "Stack (variables)",
    heap: "Heap (objects)",
    empty: "empty",
  },
  ka: {
    title: "Stack და heap: მნიშვნელობები და მითითებები",
    stack: "Stack (ცვლადები)",
    heap: "Heap (ობიექტები)",
    empty: "ცარიელია",
  },
};

const Reference = ({ id }: { id: string }) => (
  <span
    className={clsx(
      "rounded-sm px-1 font-semibold",
      id === "#1" ? "bg-accent text-accent-fg" : "bg-fg text-bg",
    )}
  >
    {id}
  </span>
);

export default function HeapStackVisualization() {
  const { locale } = useI18n();
  const l = text[locale];
  return (
    <StepPlayer
      title={{ en: text.en.title, ka: text.ka.title }}
      steps={steps}
      code={code}
      render={(state) => (
        <div className="grid grid-cols-2 gap-3">
          <Panel label={l.stack}>
            <ol className="space-y-1.5">
              {state.variables.map((variable) => (
                <li
                  key={variable.name}
                  className={clsx(boxClass(variable.tone ?? "idle"), "flex justify-between gap-2")}
                >
                  <span>{variable.name}</span>
                  {variable.value.startsWith("#") ? (
                    <Reference id={variable.value} />
                  ) : (
                    <span className="text-fg">{variable.value}</span>
                  )}
                </li>
              ))}
            </ol>
          </Panel>
          <Panel label={l.heap}>
            {state.heap.length ? (
              <ul className="space-y-2">
                {state.heap.map((object) => (
                  <li key={object.id} className={boxClass(object.tone ?? "idle")}>
                    <Reference id={object.id} />
                    <p className="mt-1 break-words">
                      color: <span className="text-fg">&quot;{object.color}&quot;</span>
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-subtle">{l.empty}</p>
            )}
          </Panel>
        </div>
      )}
    />
  );
}
