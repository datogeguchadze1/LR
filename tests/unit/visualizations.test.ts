// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { visualizationIds } from "@/features/content/blocks";
import * as binarySearch from "@/features/content/visualizations/binary-search";
import * as callStack from "@/features/content/visualizations/call-stack";
import * as domTree from "@/features/content/visualizations/dom-tree";
import * as coins from "@/features/content/visualizations/dynamic-programming";
import * as garbage from "@/features/content/visualizations/garbage-collection";
import * as graphs from "@/features/content/visualizations/graph-traversal";
import * as heap from "@/features/content/visualizations/heap-stack";
import { implementedVisualizations } from "@/features/content/visualizations/ids";
import * as prototypes from "@/features/content/visualizations/prototype-chain";
import * as recursion from "@/features/content/visualizations/recursion";
import * as trees from "@/features/content/visualizations/tree-traversal";

/** The pictures must show what the code beside them really does, so the code is executed here. */
function run(code: string, result = "undefined", globals: Record<string, unknown> = {}) {
  const output: string[] = [];
  const names = ["console", ...Object.keys(globals)];
  const values = [{ log: (value: unknown) => output.push(String(value)) }, ...Object.values(globals)];
  const value = new Function(...names, `${code}\nreturn ${result};`)(...values);
  return { output, value };
}

const { treeCode, treeSteps, tree } = trees;
const { graphCode, graphSteps, graph } = graphs;
const orders = ["preorder", "inorder", "postorder", "level"] as const;

const all = [
  ["call-stack", callStack.steps, callStack.code],
  ["prototype-chain", prototypes.steps, prototypes.code],
  ["dom-tree", domTree.steps, domTree.code],
  ["heap-stack", heap.steps, heap.code],
  ["garbage-collection", garbage.steps, garbage.code],
  ["binary-search", binarySearch.binarySearchSteps([1, 2, 3, 4, 5], 5), binarySearch.code],
  ["recursion", recursion.factorialSteps(4), recursion.code],
  ["dynamic-programming", coins.coinSteps([1, 3, 4], 6), coins.code],
  ...orders.map((order) => [`tree-traversal ${order}`, treeSteps(order), treeCode(order)] as const),
  ...(["bfs", "dfs"] as const).map((k) => [`graph-traversal ${k}`, graphSteps(k), graphCode(k)] as const),
] as const;

describe("visualizations", () => {
  it("implements every id", () => {
    expect([...implementedVisualizations].sort()).toEqual([...visualizationIds].sort());
  });

  it.each(all)("%s describes every step in both languages and points at real lines", (_name, steps, code) => {
    const lines = code.split("\n");
    expect(steps.length).toBeGreaterThan(4);
    for (const { description, line } of steps) {
      expect(description.en).toMatch(/\.$/);
      expect(description.ka).toMatch(/[ა-ჰ][\s\S]*\.$/);
      expect(description.en).not.toMatch(/[ა-ჰ]|undefined values|NaN/);
      if (line !== undefined) expect(lines[line - 1]?.trim()).toBeTruthy();
    }
  });

  it("call stack: prints what the code prints", () => {
    expect(callStack.steps.at(-1)!.state.output).toEqual(run(callStack.code).output);
  });

  it("prototype chain: prints what the code prints", () => {
    expect(prototypes.steps.at(-1)!.state.output).toEqual(run(prototypes.code).output);
  });

  it("DOM tree: ends with the page that the code creates", () => {
    document.documentElement.innerHTML = `<head></head>${domTree.html}`;
    run(domTree.code, undefined, { document });
    const { page } = domTree.steps.at(-1)!.state;
    expect(document.querySelector("h1")).toBeNull();
    expect([...document.querySelectorAll("p.note")].map((p) => p.textContent)).toEqual(page.notes);
  });

  it("heap and stack: ends with the values of the variables", () => {
    const { value } = run(heap.code, "{ a, b, first, second, copy }");
    const { variables, heap: objects } = heap.steps.at(-1)!.state;
    const actual = value as Record<string, unknown>;
    for (const { name, value: shown } of variables) {
      const object = objects.find((o) => o.id === shown);
      if (object) expect(actual[name]).toEqual({ color: object.color });
      else expect(String(actual[name])).toBe(shown);
    }
    expect(actual.first === actual.second).toBe(true);
  });

  it("garbage collection: marks what can be reached and removes only the rest", () => {
    const sweeps = garbage.steps.map((s) => s.state).filter((s) => s.swept);
    expect(sweeps).toHaveLength(2);
    for (const state of sweeps) {
      const kept = garbage.reachable(state);
      expect([...state.marked!].sort()).toEqual(kept);
      expect([...state.swept!].sort()).toEqual(
        Object.keys(state.objects)
          .filter((id) => !kept.includes(id))
          .sort(),
      );
    }
  });

  it("binary search: finds every value and notices missing ones", () => {
    const values = [3, 8, 12, 17, 21, 26, 34, 41, 55, 63, 78];
    for (let target = 0; target <= 80; target++) {
      const last = binarySearch.binarySearchSteps(values, target).at(-1)!.state;
      const expected = run(binarySearch.code, `indexOfSorted(${JSON.stringify(values)}, ${target})`).value;
      expect(last.found ?? -1).toBe(expected);
      expect(last.looks).toBeLessThanOrEqual(4);
    }
  });

  it("recursion: opens one call for each number and closes all of them", () => {
    const steps = recursion.factorialSteps(4);
    expect(Math.max(...steps.map((s) => s.state.frames.length))).toBe(4);
    expect(steps.at(-1)!.state).toMatchObject({ frames: [], output: run(recursion.code).output });
  });

  it.each(orders)("tree traversal %s: visits in the order of the code", (order) => {
    const visited: number[] = [];
    const name = order === "level" ? "levelOrder" : order;
    run(treeCode(order), `${name}(tree)`, { tree, visit: (n: { value: number }) => visited.push(n.value) });
    expect(treeSteps(order).at(-1)!.state).toMatchObject({ visited, waiting: [] });
    if (order === "inorder") expect(visited).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it.each(["bfs", "dfs"] as const)("graph traversal %s: visits in the order of the code", (kind) => {
    const visited: string[] = [];
    run(graphCode(kind), `${kind}(graph, "A")`, { graph, visit: (n: string) => visited.push(n) });
    expect(graphSteps(kind).at(-1)!.state).toMatchObject({ order: visited, waiting: [] });
  });

  it("dynamic programming: fills the table with the right numbers", () => {
    const { best, path } = coins.coinSteps([1, 3, 4], 6).at(-1)!.state;
    expect(best).toEqual(
      [0, 1, 2, 3, 4, 5, 6].map((n) => run(coins.code, `fewestCoins([1, 3, 4], ${n})`).value),
    );
    expect(path).toEqual([6, 3, 0]);
  });
});
