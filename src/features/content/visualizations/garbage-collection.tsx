"use client";

import { useI18n } from "@/lib/i18n/client";
import { Graph, type GraphEdge, type GraphNode } from "./parts";
import { StepPlayer, type Step } from "./player";

/** Variables are the roots. Objects refer to other objects by their id. */
type State = {
  roots: Record<string, string | null>;
  objects: Record<string, string[]>;
  marked?: string[];
  swept?: string[];
  hot?: string;
};

export const code = `let user = { name: "Ana" };
const list = [user];

let a = {};
let b = { partner: a };
a.partner = b;

user = null;
a = null;
b = null;
// The garbage collector runs.

list.pop();
// It runs again.`;

/** Everything that can be reached from the variables. */
export function reachable({ roots, objects }: State) {
  const found = new Set<string>();
  const open = Object.values(roots).filter((id) => id !== null);
  for (let id = open.pop(); id !== undefined; id = open.pop()) {
    if (found.has(id) || !objects[id]) continue;
    found.add(id);
    open.push(...objects[id]);
  }
  return [...found].sort();
}

const all = { Ana: [], "[ ]": ["Ana"], A: ["B"], B: ["A"] };
const cleared = { user: null, list: "[ ]", a: null, b: null };

export const steps: Step<State>[] = [
  {
    line: 1,
    state: { roots: { user: "Ana" }, objects: { Ana: [] }, hot: "Ana" },
    description: {
      en: "The variable user leads to an object. Variables are roots: whatever can be reached from them must be kept.",
      ka: "ცვლადი user ობიექტთან მიდის. ცვლადები ფესვებია: რაც მათგან მიიღწევა, უნდა დარჩეს.",
    },
  },
  {
    line: 2,
    state: { roots: { user: "Ana", list: "[ ]" }, objects: { Ana: [], "[ ]": ["Ana"] }, hot: "[ ]" },
    description: {
      en: "The array is an object too. Two ways now lead to Ana.",
      ka: "მასივიც ობიექტია. Ana-სთან ახლა ორი გზა მიდის.",
    },
  },
  {
    line: 6,
    state: { roots: { user: "Ana", list: "[ ]", a: "A", b: "B" }, objects: all, hot: "A" },
    description: {
      en: "Two more objects refer to each other. This is a cycle.",
      ka: "კიდევ ორი ობიექტი ერთმანეთზე მიუთითებს. ეს წრეა.",
    },
  },
  {
    line: 8,
    state: { roots: { user: null, list: "[ ]", a: "A", b: "B" }, objects: all, hot: "Ana" },
    description: {
      en: "user no longer leads to Ana. But the way through list remains, so Ana is kept.",
      ka: "user Ana-სთან აღარ მიდის. მაგრამ გზა list-ის გავლით რჩება, ამიტომ Ana ინახება.",
    },
  },
  {
    line: 10,
    state: { roots: cleared, objects: all },
    description: {
      en: "No variable leads to A or B any more. They still refer to each other, but nobody can get to them. Nothing has been deleted yet.",
      ka: "A-სა და B-სთან აღარც ერთი ცვლადი აღარ მიდის. ისინი ისევ ერთმანეთზე მიუთითებენ, მაგრამ მათთან ვერავინ მივა. ჯერ არაფერი წაშლილა.",
    },
  },
  {
    line: 11,
    state: { roots: cleared, objects: all, marked: ["[ ]"], hot: "[ ]" },
    description: {
      en: "Mark: at some point the garbage collector runs. It starts from the roots and marks everything it gets to. First comes the array.",
      ka: "მონიშვნა: რაღაც მომენტში garbage collector ეშვება. ის ფესვებიდან იწყებს და ნიშნავს ყველაფერს, რასაც მიაღწევს. პირველია მასივი.",
    },
  },
  {
    line: 11,
    state: { roots: cleared, objects: all, marked: ["Ana", "[ ]"], hot: "Ana" },
    description: {
      en: "It follows the references of the array and marks Ana. There are no further ways. A and B stay without a mark.",
      ka: "ის მასივის მითითებებს მიჰყვება და Ana-ს ნიშნავს. სხვა გზა აღარ არის. A და B მოუნიშნავი რჩება.",
    },
  },
  {
    line: 11,
    state: { roots: cleared, objects: all, marked: ["Ana", "[ ]"], swept: ["A", "B"] },
    description: {
      en: "Sweep: whatever has no mark is removed. That A and B refer to each other does not help them.",
      ka: "გასუფთავება: რასაც ნიშანი არ აქვს, იშლება. ის, რომ A და B ერთმანეთზე მიუთითებენ, მათ ვერ უშველის.",
    },
  },
  {
    line: 13,
    state: { roots: cleared, objects: { Ana: [], "[ ]": [] } },
    description: {
      en: "The array is emptied. With that, the last way to Ana disappears.",
      ka: "მასივი ცარიელდება. ამით Ana-სკენ მიმავალი ბოლო გზაც ქრება.",
    },
  },
  {
    line: 14,
    state: { roots: cleared, objects: { Ana: [], "[ ]": [] }, marked: ["[ ]"], swept: ["Ana"] },
    description: {
      en: "The next run removes Ana as well. You never decide when that happens, only whether something can still be reached.",
      ka: "შემდეგი გაშვება Ana-საც შლის. როდის მოხდება ეს, შენ ვერასდროს წყვეტ. წყვეტ მხოლოდ იმას, მიიღწევა თუ არა ობიექტი.",
    },
  },
];

const text = {
  en: {
    title: "Garbage collection: mark and sweep",
    label: "Variables and the objects they lead to",
    legend: "Left: variables. Right: objects. Green: marked. Dashed: removed or null.",
  },
  ka: {
    title: "Garbage collection: მონიშვნა და გასუფთავება",
    label: "ცვლადები და ობიექტები, რომლებთანაც ისინი მიდიან",
    legend: "მარცხნივ: ცვლადები. მარჯვნივ: ობიექტები. მწვანე: მონიშნული. წყვეტილი: წაშლილი ან null.",
  },
};

const rows: Record<string, number> = { user: 24, list: 74, a: 124, b: 174 };
const places: Record<string, [number, number]> = {
  Ana: [270, 24],
  "[ ]": [165, 74],
  A: [165, 124],
  B: [165, 174],
};

function draw(state: State) {
  const nodes: GraphNode[] = [];
  const edges: GraphEdge[] = [];
  for (const [name, target] of Object.entries(state.roots)) {
    nodes.push({
      id: `var-${name}`,
      x: 45,
      y: rows[name],
      label: name,
      tone: target ? "idle" : "faded",
      box: 56,
    });
    if (target) edges.push({ from: `var-${name}`, to: target, directed: true, active: target === state.hot });
  }
  for (const [id, targets] of Object.entries(state.objects)) {
    const [x, y] = places[id];
    const tone = state.swept?.includes(id)
      ? "faded"
      : state.marked?.includes(id)
        ? "done"
        : id === state.hot
          ? "active"
          : "idle";
    nodes.push({ id, x, y, label: id, tone, box: 50 });
    for (const to of targets) {
      const gone = state.swept?.includes(id);
      if (!gone) edges.push({ from: id, to, directed: true, active: to === state.hot && !!state.marked });
    }
  }
  return { nodes, edges };
}

export default function GarbageCollectionVisualization() {
  const { locale } = useI18n();
  const l = text[locale];
  return (
    <StepPlayer
      title={{ en: text.en.title, ka: text.ka.title }}
      steps={steps}
      code={code}
      render={(state) => (
        <div>
          <Graph {...draw(state)} height={198} label={l.label} />
          <p className="mt-2 text-xs text-subtle">{l.legend}</p>
        </div>
      )}
    />
  );
}
