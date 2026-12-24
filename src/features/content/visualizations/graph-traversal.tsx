"use client";

import { useMemo } from "react";
import { useI18n } from "@/lib/i18n/client";
import { Chips, Graph } from "./parts";
import { Panel, StepPlayer, type Step } from "./player";

type State = {
  current?: string;
  seen: string[];
  order: string[];
  waiting: string[];
  distance: Record<string, number>;
  /** Edges over which a node was discovered, as "A-B". */
  used: string[];
};

export const graph: Record<string, string[]> = {
  A: ["B", "C"],
  B: ["A", "D"],
  C: ["A", "D", "E"],
  D: ["B", "C", "F"],
  E: ["C", "F"],
  F: ["D", "E"],
};

const codes = {
  bfs: `function bfs(graph, start) {
  const seen = new Set([start]);
  const queue = [start];
  for (const node of queue) {
    visit(node);
    for (const next of graph[node]) {
      if (seen.has(next)) continue;
      seen.add(next);
      queue.push(next);
    }
  }
}`,
  dfs: `function dfs(graph, node, seen = new Set()) {
  seen.add(node);
  visit(node);
  for (const next of graph[node]) {
    if (!seen.has(next)) dfs(graph, next, seen);
  }
}`,
};
export type Traversal = keyof typeof codes;
export const graphCode = (kind: Traversal) => codes[kind];

export function graphSteps(kind: Traversal, start = "A"): Step<State>[] {
  const steps: Step<State>[] = [];
  const seen = [start];
  const order: string[] = [];
  const waiting: string[] = [];
  const used: string[] = [];
  const distance: Record<string, number> = { [start]: 0 };
  const frame = (line: number | undefined, current: string | undefined, en: string, ka: string) =>
    steps.push({
      line,
      state: {
        current,
        seen: [...seen],
        order: [...order],
        waiting: [...waiting],
        used: [...used],
        distance: { ...distance },
      },
      description: { en, ka },
    });

  if (kind === "bfs") {
    const queue = [start];
    waiting.push(start);
    frame(
      3,
      undefined,
      `${start} joins the queue and is marked as seen at once.`,
      `${start} რიგში დგება და მაშინვე მონიშნულია, როგორც ნანახი.`,
    );
    for (const node of queue) {
      waiting.shift();
      order.push(node);
      frame(
        5,
        node,
        `${node} is the first in the queue. Visit it. Distance from ${start}: ${distance[node]}.`,
        `${node} რიგში პირველია. ვსტუმრობთ: ${start}-დან ${distance[node]} ნაბიჯია.`,
      );
      const fresh = graph[node].filter((next) => !seen.includes(next));
      const known = graph[node].filter((next) => seen.includes(next));
      for (const next of fresh) {
        seen.push(next);
        queue.push(next);
        waiting.push(next);
        used.push(`${node}-${next}`);
        distance[next] = distance[node] + 1;
      }
      const skipped = known.length ? ` ${known.join(", ")}: already seen.` : "";
      const skippedKa = known.length ? ` ${known.join(", ")}: უკვე ნანახია.` : "";
      if (fresh.length)
        frame(
          9,
          node,
          `New neighbours of ${node}: ${fresh.join(", ")}. They join the end of the queue.${skipped}`,
          `${node}-ის ახალი მეზობლები: ${fresh.join(", ")}. ისინი რიგის ბოლოში დგებიან.${skippedKa}`,
        );
      else
        frame(
          7,
          node,
          `${node} has no new neighbours.${skipped} Without this check, we would walk in circles.`,
          `${node}-ს ახალი მეზობელი არ ჰყავს.${skippedKa} ამ შემოწმების გარეშე წრეზე ვივლიდით.`,
        );
    }
    frame(
      undefined,
      undefined,
      `Done: ${order.join(", ")}. The nodes came in the order of their distance, so BFS finds the way with the fewest steps.`,
      `დასრულდა: ${order.join(", ")}. კვანძები მანძილის მიხედვით მოვიდა, ამიტომ BFS ყველაზე ცოტა ნაბიჯიან გზას პოულობს.`,
    );
  } else {
    const walk = (node: string) => {
      if (!seen.includes(node)) seen.push(node);
      waiting.push(node);
      order.push(node);
      frame(
        3,
        node,
        `Visit ${node}. Its call stays open.`,
        `ვსტუმრობთ ${node}-ს. მისი გამოძახება ღია რჩება.`,
      );
      for (const next of graph[node]) {
        if (seen.includes(next)) continue;
        used.push(`${node}-${next}`);
        walk(next);
      }
      waiting.pop();
      const back = waiting.at(-1);
      if (back)
        frame(
          4,
          back,
          `${node} has no unseen neighbours left. Back to ${back}, to look for other ways.`,
          `${node}-ს უნახავი მეზობელი აღარ დარჩა. ვბრუნდებით ${back}-თან და სხვა გზას ვეძებთ.`,
        );
    };
    walk(start);
    frame(
      undefined,
      undefined,
      `Done: ${order.join(", ")}. DFS goes as deep as possible first, so the way it finds is not always the shortest.`,
      `დასრულდა: ${order.join(", ")}. DFS ჯერ რაც შეიძლება ღრმად მიდის, ამიტომ მისი ნაპოვნი გზა ყოველთვის უმოკლესი არ არის.`,
    );
  }
  return steps;
}

const places: Record<string, [number, number]> = {
  A: [35, 80],
  B: [115, 28],
  C: [115, 132],
  D: [205, 28],
  E: [205, 132],
  F: [285, 80],
};
const edges = Object.entries(graph).flatMap(([from, list]) =>
  list.filter((to) => from < to).map((to) => ({ from, to })),
);

const text = {
  en: {
    bfs: "Graph traversal in breadth (BFS)",
    dfs: "Graph traversal in depth (DFS)",
    order: "Visited",
    queue: "Queue",
    calls: "Open calls",
    empty: "empty",
    label: "Graph",
  },
  ka: {
    bfs: "გრაფის გავლა სიგანეში (BFS)",
    dfs: "გრაფის გავლა სიღრმეში (DFS)",
    order: "მონახულებული",
    queue: "რიგი",
    calls: "ღია გამოძახებები",
    empty: "ცარიელია",
    label: "გრაფი",
  },
};

export default function GraphTraversalVisualization({ scenario }: { scenario?: string }) {
  const { locale } = useI18n();
  const l = text[locale];
  const kind: Traversal = scenario === "dfs" ? "dfs" : "bfs";
  const steps = useMemo(() => graphSteps(kind), [kind]);
  return (
    <StepPlayer
      title={{ en: text.en[kind], ka: text.ka[kind] }}
      steps={steps}
      code={codes[kind]}
      render={(state) => (
        <div className="space-y-3">
          <Graph
            height={170}
            label={`${l.label}: ${l.order} ${state.order.join(", ")}`}
            nodes={Object.entries(places).map(([id, [x, y]]) => ({
              id,
              x,
              y,
              label: id,
              note: kind === "bfs" && id in state.distance ? String(state.distance[id]) : undefined,
              tone:
                state.current === id
                  ? "active"
                  : state.order.includes(id)
                    ? "done"
                    : state.seen.includes(id)
                      ? "warning"
                      : "idle",
            }))}
            edges={edges.map((edge) => ({
              ...edge,
              active:
                state.used.includes(`${edge.from}-${edge.to}`) ||
                state.used.includes(`${edge.to}-${edge.from}`),
            }))}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <Panel label={kind === "bfs" ? l.queue : l.calls}>
              <Chips items={state.waiting} tone={kind === "bfs" ? "warning" : "active"} empty={l.empty} />
            </Panel>
            <Panel label={l.order}>
              <Chips items={state.order} tone="done" empty={l.empty} />
            </Panel>
          </div>
        </div>
      )}
    />
  );
}
