"use client";

import { useMemo } from "react";
import { useI18n } from "@/lib/i18n/client";
import { Chips, Graph } from "./parts";
import { Panel, StepPlayer, type Localized, type Step } from "./player";

export type Order = "preorder" | "inorder" | "postorder" | "level";
type Node = { value: number; left?: Node; right?: Node };
/** `waiting` holds the open calls, or the queue of the breadth-first order. */
type State = { current?: number; visited: number[]; waiting: number[] };

const leaf = (value: number): Node => ({ value });
export const tree: Node = {
  value: 4,
  left: { value: 2, left: leaf(1), right: leaf(3) },
  right: { value: 6, left: leaf(5), right: leaf(7) },
};

const codes: Record<Order, string> = {
  preorder: `function preorder(node) {
  if (!node) return;
  visit(node);
  preorder(node.left);
  preorder(node.right);
}`,
  inorder: `function inorder(node) {
  if (!node) return;
  inorder(node.left);
  visit(node);
  inorder(node.right);
}`,
  postorder: `function postorder(node) {
  if (!node) return;
  postorder(node.left);
  postorder(node.right);
  visit(node);
}`,
  level: `function levelOrder(root) {
  const queue = [root];
  for (const node of queue) {
    visit(node);
    if (node.left) queue.push(node.left);
    if (node.right) queue.push(node.right);
  }
}`,
};
export const treeCode = (order: Order) => codes[order];

export function treeSteps(order: Order): Step<State>[] {
  const steps: Step<State>[] = [];
  const visited: number[] = [];
  const waiting: number[] = [];
  const frame = (line: number, current: number | undefined, en: string, ka: string) =>
    steps.push({
      line,
      state: { current, visited: [...visited], waiting: [...waiting] },
      description: { en, ka },
    });

  if (order === "level") {
    const queue = [tree];
    waiting.push(tree.value);
    frame(2, undefined, "The queue contains only the root.", "რიგში მხოლოდ ფესვია.");
    for (const node of queue) {
      waiting.shift();
      visited.push(node.value);
      const children = [node.left, node.right].filter((child) => child !== undefined);
      queue.push(...children);
      waiting.push(...children.map((child) => child.value));
      const names = children.map((child) => child.value).join(", ");
      frame(
        4,
        node.value,
        children.length
          ? `Visit ${node.value}, the first in the queue. Its children ${names} join the end.`
          : `Visit ${node.value}. It is a leaf, so nothing joins the queue.`,
        children.length
          ? `ვსტუმრობთ ${node.value}-ს, რიგში პირველს. მისი შვილები ${names} ბოლოში დგებიან.`
          : `ვსტუმრობთ ${node.value}-ს. ის ფოთოლია, ამიტომ რიგს არაფერი ემატება.`,
      );
    }
  } else {
    const visitLine = { preorder: 3, inorder: 4, postorder: 5 }[order];
    const walk = (node: Node) => {
      waiting.push(node.value);
      const visit = () => {
        visited.push(node.value);
        frame(visitLine, node.value, `Visit ${node.value}.`, `ვსტუმრობთ ${node.value}-ს.`);
      };
      const down = (child: Node | undefined, line: number, en: string, ka: string) => {
        if (!child) return;
        frame(
          line,
          node.value,
          `From ${node.value} to the ${en} child ${child.value}.`,
          `${node.value}-დან ${ka} შვილისკენ, ${child.value}-ისკენ.`,
        );
        walk(child);
      };
      if (order === "preorder") visit();
      down(node.left, order === "preorder" ? 4 : 3, "left", "მარცხენა");
      if (order === "inorder") visit();
      down(node.right, order === "postorder" ? 4 : 5, "right", "მარჯვენა");
      if (order === "postorder") visit();
      waiting.pop();
    };
    walk(tree);
  }

  const result = visited.join(", ");
  const why: Record<Order, Localized> = {
    preorder: {
      en: "Every node comes before its children. This is how you copy a tree or print folders.",
      ka: "ყოველი კვანძი თავის შვილებზე ადრეა. ასე აკოპირებენ ხეს ან ბეჭდავენ საქაღალდეებს.",
    },
    inorder: {
      en: "In a binary search tree, the values come out sorted.",
      ka: "ორობითი ძებნის ხეში მნიშვნელობები დალაგებული გამოდის.",
    },
    postorder: {
      en: "Every node comes after its children. This is how you calculate the size of folders.",
      ka: "ყოველი კვანძი თავისი შვილების შემდეგაა. ასე ითვლიან საქაღალდეების ზომას.",
    },
    level: {
      en: "The nodes come out level by level, from top to bottom.",
      ka: "კვანძები დონე-დონე გამოდის, ზემოდან ქვემოთ.",
    },
  };
  frame(0, undefined, `Done: ${result}. ${why[order].en}`, `დასრულდა: ${result}. ${why[order].ka}`);
  delete steps[steps.length - 1].line;
  return steps;
}

const places: Record<number, [number, number]> = {
  4: [160, 24],
  2: [80, 84],
  6: [240, 84],
  1: [40, 144],
  3: [120, 144],
  5: [200, 144],
  7: [280, 144],
};
const lines = [
  [4, 2],
  [4, 6],
  [2, 1],
  [2, 3],
  [6, 5],
  [6, 7],
];

const titles: Record<Order, Localized> = {
  preorder: { en: "Tree traversal in depth: preorder", ka: "ხის გავლა სიღრმეში: preorder" },
  inorder: { en: "Tree traversal in depth: inorder", ka: "ხის გავლა სიღრმეში: inorder" },
  postorder: { en: "Tree traversal in depth: postorder", ka: "ხის გავლა სიღრმეში: postorder" },
  level: { en: "Tree traversal in breadth: level by level", ka: "ხის გავლა სიგანეში: დონე-დონე" },
};

const text = {
  en: { visited: "Visited", calls: "Open calls", queue: "Queue", empty: "empty", label: "Tree" },
  ka: { visited: "მონახულებული", calls: "ღია გამოძახებები", queue: "რიგი", empty: "ცარიელია", label: "ხე" },
};

export default function TreeTraversalVisualization({ scenario }: { scenario?: string }) {
  const { locale } = useI18n();
  const l = text[locale];
  const order: Order = scenario && scenario in codes ? (scenario as Order) : "preorder";
  const steps = useMemo(() => treeSteps(order), [order]);
  return (
    <StepPlayer
      title={titles[order]}
      steps={steps}
      code={codes[order]}
      render={(state) => (
        <div className="space-y-3">
          <Graph
            height={168}
            label={`${l.label}: ${l.visited} ${state.visited.join(", ")}`}
            nodes={Object.entries(places).map(([value, [x, y]]) => ({
              id: value,
              x,
              y,
              label: value,
              tone:
                state.current === Number(value)
                  ? "active"
                  : state.visited.includes(Number(value))
                    ? "done"
                    : "idle",
            }))}
            edges={lines.map(([from, to]) => ({ from: String(from), to: String(to) }))}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <Panel label={order === "level" ? l.queue : l.calls}>
              <Chips items={state.waiting.map(String)} tone="active" empty={l.empty} />
            </Panel>
            <Panel label={l.visited}>
              <Chips items={state.visited.map(String)} tone="done" empty={l.empty} />
            </Panel>
          </div>
        </div>
      )}
    />
  );
}
