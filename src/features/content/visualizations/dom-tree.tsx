"use client";

import { useI18n } from "@/lib/i18n/client";
import { boxClass, type Tone } from "./parts";
import { Panel, StepPlayer, type Step } from "./player";

type Item = { depth: number; label: string; tone?: Tone };
type State = { tree: Item[]; loose?: Item[]; page: { title?: string; notes: string[] } };

export const html = `<body>
  <h1 id="title">Tea House</h1>
  <p class="note">Open today</p>
</body>`;

export const code = `const title = document.querySelector("#title");
title.textContent = "Welcome";

const note = document.createElement("p");
note.textContent = "New: cake";
document.body.append(note);

note.classList.add("note");
title.remove();`;

const item = (depth: number, label: string, tone?: Tone): Item => ({ depth, label, tone });
const top = [item(0, "document"), item(1, "html"), item(2, "head"), item(2, "body")];
const heading = (text: string, element?: Tone, content?: Tone) => [
  item(3, "h1#title", element),
  item(4, `"${text}"`, content),
];
const open = [item(3, "p.note"), item(4, '"Open today"')];
const cake = (name: string, element?: Tone) => [item(3, name, element), item(4, '"New: cake"')];
const up = (items: Item[]) => items.map((i) => ({ ...i, depth: i.depth - 3 }));

export const steps: Step<State>[] = [
  {
    state: {
      tree: [...top, ...heading("Tea House"), ...open],
      page: { title: "Tea House", notes: ["Open today"] },
    },
    description: {
      en: "The browser has read the HTML and built a tree from it. Every element is a node, and so is every text. h1 and p are children of body.",
      ka: "ბრაუზერმა HTML წაიკითხა და მისგან ხე ააგო. ყოველი ელემენტი კვანძია და ყოველი ტექსტიც. h1 და p body-ის შვილები არიან.",
    },
  },
  {
    line: 1,
    state: {
      tree: [...top, ...heading("Tea House", "active"), ...open],
      page: { title: "Tea House", notes: ["Open today"] },
    },
    description: {
      en: "querySelector goes through the tree from top to bottom and returns the first node that fits the selector. The variable title now refers to this node. Nothing has changed on the page.",
      ka: "querySelector ხეს ზემოდან ქვემოთ გადის და პირველ კვანძს აბრუნებს, რომელიც სელექტორს შეესაბამება. ცვლადი title ახლა ამ კვანძზე მიუთითებს. გვერდზე არაფერი შეცვლილა.",
    },
  },
  {
    line: 2,
    state: {
      tree: [...top, ...heading("Welcome", undefined, "done"), ...open],
      page: { title: "Welcome", notes: ["Open today"] },
    },
    description: {
      en: "textContent replaces everything inside the element with one new text node. The browser draws the page again.",
      ka: "textContent ელემენტის მთელ შიგთავსს ერთი ახალი ტექსტური კვანძით ცვლის. ბრაუზერი გვერდს თავიდან ხატავს.",
    },
  },
  {
    line: 4,
    state: {
      tree: [...top, ...heading("Welcome"), ...open],
      loose: [item(0, "p", "warning")],
      page: { title: "Welcome", notes: ["Open today"] },
    },
    description: {
      en: "createElement makes a new node, but it hangs nowhere. It exists only in memory, and nobody can see it.",
      ka: "createElement ახალ კვანძს ქმნის, მაგრამ ის არსად კიდია. მხოლოდ მეხსიერებაშია და არავინ ხედავს.",
    },
  },
  {
    line: 5,
    state: {
      tree: [...top, ...heading("Welcome"), ...open],
      loose: [item(0, "p", "warning"), item(1, '"New: cake"', "warning")],
      page: { title: "Welcome", notes: ["Open today"] },
    },
    description: {
      en: "The new node gets a text. It is still outside the page.",
      ka: "ახალი კვანძი ტექსტს იღებს. ის ისევ გვერდის გარეთაა.",
    },
  },
  {
    line: 6,
    state: {
      tree: [...top, ...heading("Welcome"), ...open, ...cake("p", "done")],
      page: { title: "Welcome", notes: ["Open today", "New: cake"] },
    },
    description: {
      en: "append hangs it into the tree as the last child of body. Only now does it appear on the page.",
      ka: "append მას ხეში body-ის ბოლო შვილად კიდებს. გვერდზე მხოლოდ ახლა ჩნდება.",
    },
  },
  {
    line: 8,
    state: {
      tree: [...top, ...heading("Welcome"), ...open, ...cake("p.note", "active")],
      page: { title: "Welcome", notes: ["Open today", "New: cake"] },
    },
    description: {
      en: "note still refers to the same node, wherever it hangs. It gets the class note, and the CSS rules for it apply at once.",
      ka: "note ისევ იმავე კვანძზე მიუთითებს, სადაც არ უნდა ეკიდოს. ის კლასს note იღებს და მისი CSS წესები მაშინვე მოქმედებს.",
    },
  },
  {
    line: 9,
    state: {
      tree: [...top, ...open, ...cake("p.note")],
      loose: up(heading("Welcome", "warning", "warning")),
      page: { notes: ["Open today", "New: cake"] },
    },
    description: {
      en: "remove takes the node and everything below it out of the tree. The variable title still refers to it, so it could be inserted again.",
      ka: "remove კვანძს ყველაფერ მის ქვეშ მდგომთან ერთად ხიდან იღებს. ცვლადი title ისევ მასზე მიუთითებს, ამიტომ თავიდან ჩასმა შეიძლება.",
    },
  },
];

const text = {
  en: {
    title: "The DOM tree: find, change, insert, remove",
    tree: "Tree",
    page: "Page",
    loose: "Outside the page",
    none: "nothing",
  },
  ka: {
    title: "DOM ხე: პოვნა, შეცვლა, ჩასმა, წაშლა",
    tree: "ხე",
    page: "გვერდი",
    loose: "გვერდის გარეთ",
    none: "არაფერი",
  },
};

function Tree({ items }: { items: Item[] }) {
  return (
    <ul className="space-y-1">
      {items.map((node, i) => (
        <li
          key={`${node.label}-${i}`}
          className="border-l border-border"
          style={{ marginLeft: `${node.depth * 0.8}rem`, paddingLeft: node.depth ? "0.4rem" : 0 }}
        >
          <span className={`${boxClass(node.tone ?? "idle")} inline-block py-0.5 break-words`}>
            {node.label}
          </span>
        </li>
      ))}
    </ul>
  );
}

export default function DomTreeVisualization() {
  const { locale } = useI18n();
  const l = text[locale];
  return (
    <StepPlayer
      title={{ en: text.en.title, ka: text.ka.title }}
      steps={steps}
      code={code}
      render={(state) => (
        <div className="grid gap-3 sm:grid-cols-2">
          <Panel label={l.tree}>
            <Tree items={state.tree} />
          </Panel>
          <div className="space-y-3">
            <Panel label={l.page}>
              <div className="min-h-20 space-y-1.5 p-1">
                {state.page.title ? <p className="text-lg font-bold">{state.page.title}</p> : null}
                {state.page.notes.map((note) => (
                  <p key={note} className="text-sm">
                    {note}
                  </p>
                ))}
              </div>
            </Panel>
            <Panel label={l.loose}>
              {state.loose ? <Tree items={state.loose} /> : <p className="text-xs text-subtle">{l.none}</p>}
            </Panel>
          </div>
        </div>
      )}
    />
  );
}
