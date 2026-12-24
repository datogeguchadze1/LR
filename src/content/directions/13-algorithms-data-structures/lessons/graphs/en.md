---
title: Graphs
summary: Roads between cities, friendships, links and dependencies are all graphs. This lesson shows how to store a graph, how to walk through it in depth and in breadth, and how to find the shortest way and a valid order.
objectives:
  - Recognise a graph in an everyday problem and name its parts
  - Store a graph as an adjacency list
  - Walk through a graph with BFS and DFS without going round in circles
  - Choose between BFS, Dijkstra and topological sorting
---

## Everything that is connected {#why}

A tree has one root, and exactly one way leads to every node. The real world is rarely so tidy. Several roads lead from one city to another, friends know each other in a circle, and web pages link back and forth. Such a structure is called a **graph**: a set of things and the connections between them. Your route planner, the friend suggestions of a social network and the order in which npm installs packages are all questions to a graph.

:::beginner
Think of a map of the metro. The stations are the **nodes** (or vertices), and the tracks between them are the **edges**. Nothing more is needed for a graph.

| Term           | Meaning                                  | Example                            |
| -------------- | ---------------------------------------- | ---------------------------------- |
| **Undirected** | The edge counts both ways                | Friendship, a track                |
| **Directed**   | The edge counts in one direction         | "Follows", a link, a one-way road  |
| **Weighted**   | The edge has a number                    | Minutes, kilometres, price         |
| **Cycle**      | A way that leads back to its start       | A ring line                        |
| **Connected**  | Every node can be reached from every other | A network without separate islands |

Now you are standing in a station and want to explore the whole network. There are two ways to go about it.

**In breadth (BFS).** First visit all the stations that are one stop away, then all that are two stops away, and so on. Like a wave in water.

**In depth (DFS).** Take one line and follow it as far as it goes. At the end go back to the last junction and try the next way. Like in a maze.

In both cases you need a **list of the stations you have already visited**. Without it you would ride round the ring line for ever. This is the most important difference from a tree.
:::

:::deep

## The cost of a traversal {#cost}

With V nodes and E edges, BFS and DFS need O(V + E): every node is visited once, and every edge is looked at once, or twice if it is undirected. The memory for the visited nodes is O(V).

## List or matrix {#matrix}

An **adjacency matrix** is a table with V × V cells. It answers "is there an edge from a to b?" in O(1) but always needs O(V²) memory. With a million users and 200 friends each, that is a trillion cells, almost all of them empty. Real graphs are usually **sparse**, so the list is the normal choice. A `Map` of `Set`s combines both advantages.

## Negative weights {#negative}

Dijkstra assumes that a way never becomes cheaper by getting longer. With negative weights this is wrong, and the result may be wrong too. The Bellman-Ford algorithm copes with them in O(V · E) and also detects cycles that get cheaper with every round.

## A* {#a-star}

Dijkstra spreads in all directions, even away from the destination. A* adds an estimate of the remaining distance to the priority, for example the distance as the crow flies. As long as the estimate is never too high, the way found is still the shortest, but far fewer nodes are visited.

## Recursion and depth {#depth}

A recursive DFS needs one call per level. A chain of 100,000 nodes overflows the call stack. For large graphs use an array of your own as the stack.
:::

## Storing a graph {#store}

The most common form is the **adjacency list**: for each node, the list of its neighbours.

```js title="graph.js" runnable
function buildGraph(edges) {
  const graph = new Map();
  for (const [a, b] of edges) {
    if (!graph.has(a)) graph.set(a, []);
    if (!graph.has(b)) graph.set(b, []);
    graph.get(a).push(b);
    graph.get(b).push(a); // leave this out for a directed graph
  }
  return graph;
}

const metro = buildGraph([
  ["Park", "Centre"],
  ["Centre", "Station"],
  ["Station", "Harbour"],
  ["Park", "Harbour"],
]);

console.log(metro.get("Park").join(", ")); // Centre, Harbour
console.log(metro.size); // 4
```

## Breadth-first: the fewest steps {#bfs}

BFS uses a **queue**. Whoever is discovered first is also processed first. Because the wave advances evenly, the first time you reach a node is always by a way with the **fewest edges**.

```js title="bfs.js" runnable
const graph = new Map([
  ["A", ["B", "C"]],
  ["B", ["A", "D"]],
  ["C", ["A", "D"]],
  ["D", ["B", "C", "E"]],
  ["E", ["D"]],
]);

function distances(graph, start) {
  const distance = new Map([[start, 0]]);
  const queue = [start];

  for (const node of queue) {
    for (const next of graph.get(node)) {
      if (distance.has(next)) continue;
      distance.set(next, distance.get(node) + 1);
      queue.push(next);
    }
  }
  return distance;
}

console.log([...distances(graph, "A")].join(" | ")); // A,0 | B,1 | C,1 | D,2 | E,3
```

Two details are worth a look. `for...of` also goes through elements that are added to the array during the loop, so no expensive `shift()` is needed. And `distance` is at the same time the list of visited nodes. A node is marked **when it is put into the queue**, not when it is taken out. Otherwise it could get in several times.

If you also want to know the way itself, remember for each node **where you came from**, and go back from the destination to the start.

The number below each node is its distance from the start:

::visualization{id="graph-traversal" scenario="bfs"}

## Depth-first: everything that belongs together {#dfs}

DFS follows one way to its end. With recursion it is very short:

```js title="dfs.js" runnable
const links = {
  home: ["blog", "shop"],
  blog: ["post"],
  post: ["home"],
  shop: [],
  old: ["home"],
};

function reachable(graph, node, seen = new Set()) {
  if (seen.has(node)) return seen;
  seen.add(node);
  for (const next of graph[node]) reachable(graph, next, seen);
  return seen;
}

console.log([...reachable(links, "home")].join(" ")); // home blog post shop
```

`post` links back to `home`, but `seen` stops the circle. `old` is missing from the result: it links to others, but nobody links to it.

The same graph in depth. Compare the order with the one above:

::visualization{id="graph-traversal" scenario="dfs"}

## Weighted: Dijkstra {#dijkstra}

The way with the fewest stops is not always the fastest. If the edges have weights, always continue with the node that is **nearest to the start so far**. This is exactly what a priority queue is for.

```js title="dijkstra.js" runnable
const roads = {
  A: { B: 10, C: 2 },
  B: { D: 1 },
  C: { B: 3, D: 9 },
  D: {},
};

function shortest(graph, start) {
  const best = { [start]: 0 };
  const open = [[0, start]]; // a heap in real code

  while (open.length > 0) {
    open.sort((a, b) => a[0] - b[0]);
    const [cost, node] = open.shift();
    if (cost > best[node]) continue; // outdated entry

    for (const [next, weight] of Object.entries(graph[node])) {
      const total = cost + weight;
      if (total < (best[next] ?? Infinity)) {
        best[next] = total;
        open.push([total, next]);
      }
    }
  }
  return best;
}

console.log(JSON.stringify(shortest(roads, "A"))); // {"A":0,"B":5,"C":2,"D":6}
```

The direct road to B costs 10, the detour through C only 5. Sorting in every round keeps the example short. With the heap from the last lesson the whole search costs O((V + E) log V).

## An order for dependencies {#topological}

"First install A, then B" is a directed edge. A **topological order** puts all the nodes in a row so that every edge points forwards. The idea (Kahn's algorithm):

1. Count for each node how many others it is still waiting for.
2. Take those waiting for nothing.
3. Cross them out. Whoever now waits for nothing is next.

If nodes are left at the end, they are waiting for each other: there is a **cycle**, and no valid order exists. This is how build tools find circular dependencies.

## Which algorithm? {#choose}

| Question                                     | Algorithm         |
| -------------------------------------------- | ----------------- |
| The fewest steps, all edges equal            | BFS               |
| The cheapest way, weights not negative       | Dijkstra          |
| Can it be reached at all? What belongs together? | BFS or DFS    |
| In which order? Is there a circle?           | Topological order |

## Common mistakes {#mistakes}

:::mistake[Forgetting the visited nodes]
In a tree it works without them. In a graph the first cycle leads to an endless loop or a stack overflow.
:::

:::mistake[Marking only when taking out]
Until then, other neighbours put the same node into the queue again. The result is often still right, but the queue can become huge.
:::

:::mistake[DFS for the shortest way]
DFS finds **some** way, not the shortest one. For the fewest steps you need BFS.
:::

:::mistake[BFS despite weights]
BFS counts edges. Three short roads can be faster than one long one.
:::

## Practice {#practice}

::exercise{slug="graph-shortest-path"}

::exercise{slug="graph-predict-order"}

::exercise{slug="graph-fix-cycle"}

::exercise{slug="graph-complete-bfs"}

::exercise{slug="graph-choose-algorithm"}

::exercise{slug="graph-install-order"}

## Check your knowledge {#check}

::knowledge-check
