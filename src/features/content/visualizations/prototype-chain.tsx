"use client";

import { clsx } from "clsx";
import { ArrowDown } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { boxClass, OutputPanel, type Tone } from "./parts";
import { StepPlayer, type Step } from "./player";

/** 0: cat, 1: animal, 2: Object.prototype, 3: null */
type State = { cat: string[]; at?: number; found?: boolean; property?: string; output: string[] };

export const code = `const animal = {
  describe() { return "I am " + this.name; },
};
const cat = Object.create(animal);
cat.name = "Tom";

console.log(cat.name);
console.log(cat.describe());
console.log(cat.toString());
console.log(cat.color);

cat.describe = () => "Meow";
console.log(cat.describe());`;

const cat = ['name: "Tom"'];
const own = [...cat, "describe()"];

export const steps: Step<State>[] = [
  {
    line: 4,
    state: { cat: [], output: [] },
    description: {
      en: "Object.create(animal) makes an empty object. It has a link to animal, its prototype. animal in turn is linked to Object.prototype, and there the chain ends with null.",
      ka: "Object.create(animal) ცარიელ ობიექტს ქმნის. ის დაკავშირებულია animal-თან, თავის პროტოტიპთან. animal თავის მხრივ Object.prototype-ს უკავშირდება და იქ ჯაჭვი null-ით მთავრდება.",
    },
  },
  {
    line: 5,
    state: { cat, output: [] },
    description: {
      en: "Writing creates a property on cat itself. animal does not change.",
      ka: "ჩაწერა თვისებას თავად cat-ზე ქმნის. animal არ იცვლება.",
    },
  },
  {
    line: 7,
    state: { cat, at: 0, found: true, property: "name", output: ["Tom"] },
    description: {
      en: "Reading always starts with the object itself. cat has its own name, so the search ends at once.",
      ka: "კითხვა ყოველთვის თავად ობიექტით იწყება. cat-ს საკუთარი name აქვს, ამიტომ ძებნა მაშინვე მთავრდება.",
    },
  },
  {
    line: 8,
    state: { cat, at: 0, property: "describe", output: ["Tom"] },
    description: {
      en: "cat has no describe of its own. The search follows the link to the prototype.",
      ka: "cat-ს საკუთარი describe არ აქვს. ძებნა კავშირს პროტოტიპისკენ მიჰყვება.",
    },
  },
  {
    line: 8,
    state: { cat, at: 1, found: true, property: "describe", output: ["Tom", "I am Tom"] },
    description: {
      en: "animal has describe. It is called with this = cat, because cat stands before the dot. That is why it says Tom.",
      ka: "animal-ს describe აქვს. ის this = cat-ით გამოიძახება, რადგან წერტილის წინ cat დგას. ამიტომ წერია Tom.",
    },
  },
  {
    line: 9,
    state: { cat, at: 1, property: "toString", output: ["Tom", "I am Tom"] },
    description: {
      en: "Neither cat nor animal has toString. The search goes one step further.",
      ka: "toString არც cat-ს აქვს და არც animal-ს. ძებნა კიდევ ერთ ნაბიჯს დგამს.",
    },
  },
  {
    line: 9,
    state: {
      cat,
      at: 2,
      found: true,
      property: "toString",
      output: ["Tom", "I am Tom", "[object Object]"],
    },
    description: {
      en: "Object.prototype has toString. That is why nearly every object can do this, although nobody wrote it.",
      ka: "toString Object.prototype-ს აქვს. ამიტომ შეუძლია ეს თითქმის ყოველ ობიექტს, თუმცა ის არავის დაუწერია.",
    },
  },
  {
    line: 10,
    state: {
      cat,
      at: 3,
      property: "color",
      output: ["Tom", "I am Tom", "[object Object]", "undefined"],
    },
    description: {
      en: "Nobody in the chain has color. The search arrives at null, and the result is undefined, not an error.",
      ka: "color ჯაჭვში არავის აქვს. ძებნა null-მდე მიდის და შედეგი undefined-ია და არა შეცდომა.",
    },
  },
  {
    line: 12,
    state: { cat: own, output: ["Tom", "I am Tom", "[object Object]", "undefined"] },
    description: {
      en: "This writes describe to cat itself. The one of animal still exists, but cat now shadows it.",
      ka: "describe თავად cat-ზე იწერება. animal-ის ვერსია ისევ არსებობს, მაგრამ cat მას ახლა ფარავს.",
    },
  },
  {
    line: 13,
    state: {
      cat: own,
      at: 0,
      found: true,
      property: "describe",
      output: ["Tom", "I am Tom", "[object Object]", "undefined", "Meow"],
    },
    description: {
      en: "The search finds describe on cat and does not get as far as animal. Other objects with the prototype animal are not affected.",
      ka: "ძებნა describe-ს cat-ზევე პოულობს და animal-მდე აღარ მიდის. სხვა ობიექტებს, რომელთა პროტოტიპიც animal-ია, ეს არ ეხება.",
    },
  },
];

const text = {
  en: {
    title: "The prototype chain: where a property is found",
    looking: "Looking for",
    nothing: "no own properties",
    out: "Console",
    empty: "empty",
  },
  ka: {
    title: "პროტოტიპების ჯაჭვი: სად მოიძებნება თვისება",
    looking: "ვეძებთ",
    nothing: "საკუთარი თვისებები არ აქვს",
    out: "კონსოლი",
    empty: "ცარიელია",
  },
};

export default function PrototypeChainVisualization() {
  const { locale } = useI18n();
  const l = text[locale];
  return (
    <StepPlayer
      title={{ en: text.en.title, ka: text.ka.title }}
      steps={steps}
      code={code}
      render={(state) => {
        const chain = [
          { name: "cat", properties: state.cat },
          { name: "animal", properties: ["describe()"] },
          { name: "Object.prototype", properties: ["toString()", "hasOwnProperty()", "..."] },
          { name: "null", properties: null },
        ];
        const tone = (i: number): Tone => {
          if (state.at === undefined || i > state.at) return "idle";
          if (i < state.at) return "faded";
          return state.found ? "done" : i === 3 ? "warning" : "active";
        };
        return (
          <div className="grid gap-3 sm:grid-cols-[1fr_12rem]">
            <div>
              <p className="mb-2 min-h-5 text-xs text-muted">
                {state.property ? (
                  <>
                    {l.looking}: <span className="font-mono text-fg">{state.property}</span>
                  </>
                ) : null}
              </p>
              <ol>
                {chain.map((object, i) => (
                  <li key={object.name}>
                    {i > 0 ? (
                      <p
                        className={clsx(
                          "flex items-center gap-1 py-1 pl-2 font-mono text-[0.6875rem] transition-colors duration-300",
                          state.at !== undefined && i <= state.at ? "text-accent" : "text-subtle",
                        )}
                      >
                        <ArrowDown className="size-3.5" aria-hidden />
                        [[Prototype]]
                      </p>
                    ) : null}
                    <div className={boxClass(tone(i))}>
                      <span className="font-semibold">{object.name}</span>
                      {object.properties ? (
                        <p className="mt-0.5 break-words text-muted">
                          {object.properties.length ? object.properties.join(", ") : l.nothing}
                        </p>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ol>
            </div>
            <OutputPanel label={l.out} empty={l.empty} lines={state.output} className="self-start" />
          </div>
        );
      }}
    />
  );
}
