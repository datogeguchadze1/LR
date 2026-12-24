---
title: Trees
summary: Folders, comments with replies, menus, the DOM and JSON are all trees. This lesson shows how to go through them recursively and with a queue, how to build a tree from a flat list, and why a sorted tree makes searching fast.
objectives:
  - Describe trees with the terms root, child, leaf and height
  - Go through a tree in depth and in breadth
  - Build a tree out of a flat list from a database
  - Explain the order in a binary search tree and its weakness
---

## Why nearly everything is a tree {#why}

As soon as something **contains** something else of the same kind, a tree arises. A folder contains folders. A comment has replies, which have replies. A company has departments with teams. An HTML element contains elements. You have been working with trees since your first web page, perhaps without calling them that. With arrays and simple loops these structures can hardly be managed, because you do not know how deep they go. With one idea it becomes simple: **each part of a tree is itself a tree.**

:::beginner
Imagine a family tree that stands on its head. At the top is the great-grandmother, the **root**. Below her stand her children, below them theirs. Whoever has no children is a **leaf**.

| Term     | Family tree                        | Folders on the computer       |
| -------- | ---------------------------------- | ----------------------------- |
| Root     | The great-grandmother              | `C:\`                         |
| Child    | Daughter, son                      | Folder within a folder        |
| Parent   | Mother                             | The folder around it          |
| Leaf     | Person without children            | File or empty folder          |
| Depth    | How many generations down?         | How many folders above it?    |

How do you count all the descendants? You **do not** count them yourself. You ask each child: "How many are there with you, including yourself?" and add up the answers. Each child asks its own children in the same way. Somebody without children simply says "1".

This is recursion, and for trees it is the natural way of thinking: *solve the task for the children and combine the results.*
:::

:::deep

## Balanced trees {#balanced}

If you insert sorted data into a simple binary search tree, it degenerates into a linked list with O(n). **Balanced** trees rotate nodes when inserting and guarantee a height of O(log n). Best known are red-black trees (in Java's `TreeMap` and in the Linux kernel) and AVL trees. JavaScript has none built in.

## B-trees in databases {#b-trees}

A node of a **B-tree** contains hundreds of keys instead of one, so that it fills exactly one page on the disk. With four levels you reach thousands of millions of entries. If PostgreSQL finds a row by its index, it reads only a handful of pages. And because everything is sorted, `BETWEEN` and `ORDER BY` are fast too.

## Tries {#tries}

In a **trie** every edge is a letter, and every path from the root a word beginning. All words beginning with "tea" are found in 3 steps, regardless of how many words there are. Suggestions while typing work like this.

## Trees in tools {#tools}

Babel, ESLint and TypeScript turn your code into a syntax tree (*AST*) and walk through it. React compares two trees to find the smallest change to the DOM. If you can go through a tree, you can write an ESLint rule.
:::

## Going through a tree in depth {#depth-first}

A node here has the form `{ name, children }`. Each function follows the same pattern: deal with yourself, then call the function for each child.

```js title="depth.js" runnable
const tree = {
  name: "src",
  children: [
    { name: "app", children: [{ name: "page.js", children: [] }] },
    { name: "lib", children: [] },
  ],
};

function print(node, depth = 0) {
  const lines = [`${"-".repeat(depth)}${node.name}`];
  for (const child of node.children) lines.push(...print(child, depth + 1));
  return lines;
}

const count = (node) => 1 + node.children.reduce((sum, child) => sum + count(child), 0);
const height = (node) => 1 + Math.max(0, ...node.children.map(height));

console.log(print(tree).join(" ")); // src -app --page.js -lib
console.log(count(tree), height(tree)); // 4 3
```

Read `count` aloud: "The number is one, plus the number in each child." This is already the whole solution.

| Order       | When is the node dealt with? | Good for                                           |
| ----------- | ---------------------------- | -------------------------------------------------- |
| Pre-order   | **Before** its children      | Printing, copying, table of contents               |
| Post-order  | **After** its children       | Folder sizes, deleting, calculating                |
| In-order    | Between left and right       | Sorted output from a binary search tree            |

In a tree where every node has at most two children, the order looks like this:

::visualization{id="tree-traversal" scenario="preorder"}

## Going through a tree in breadth {#breadth-first}

Sometimes you want to go through it **level by level**: first the root, then all its children, then all the grandchildren. For this you do not use recursion but a queue:

```js title="breadth.js" runnable
function levels(root) {
  const result = [];
  let current = [root];
  while (current.length > 0) {
    result.push(current.map((node) => node.name));
    current = current.flatMap((node) => node.children);
  }
  return result;
}

const family = {
  name: "Nino",
  children: [
    { name: "Ana", children: [{ name: "Eva", children: [] }] },
    { name: "Ben", children: [] },
  ],
};
console.log(levels(family)); // [["Nino"],["Ana","Ben"],["Eva"]]
```

Breadth finds the **nearest** match first. Depth needs less memory with broad trees.

The same tree in breadth. Instead of open calls, a queue remembers what comes next:

::visualization{id="tree-traversal" scenario="level"}

## From the database to the tree {#flat-to-tree}

Databases store trees as flat rows, in which each knows its parent: `{ id, parentId }`. To display them you need the tree. The obvious way looks for the children of each node with `filter`, which is O(n²). With a `Map` one pass is enough:

```js title="flat-to-tree.js" runnable
const rows = [
  { id: 1, parentId: null, name: "Drinks" },
  { id: 2, parentId: 1, name: "Tea" },
  { id: 3, parentId: 1, name: "Coffee" },
];

const nodes = new Map(rows.map((row) => [row.id, { name: row.name, children: [] }]));
const roots = [];
for (const { id, parentId } of rows) {
  const siblings = parentId === null ? roots : nodes.get(parentId).children;
  siblings.push(nodes.get(id));
}

console.log(roots[0].children.map((node) => node.name)); // ["Tea","Coffee"]
```

You need this function in nearly every larger project: for categories, comments and menus.

## Binary search tree {#bst}

A **binary** tree has at most two children per node. In a **binary search tree** there is also a rule: everything in the **left** subtree is smaller, and everything in the right one is larger.

```text
        8
      /   \
     3     10
    / \      \
   1   6      14
```

Searching for 6: less than 8, so left. Greater than 3, so right. Found. This is binary search as a structure, with O(log n), and inserting does not move anything.

```js title="bst.js" runnable
function insert(node, value) {
  if (!node) return { value, left: null, right: null };
  if (value < node.value) node.left = insert(node.left, value);
  else if (value > node.value) node.right = insert(node.right, value);
  return node;
}

const inOrder = (node) => (node ? [...inOrder(node.left), node.value, ...inOrder(node.right)] : []);

let root = null;
for (const value of [8, 3, 10, 1, 6, 14]) root = insert(root, value);
console.log(inOrder(root)); // [1,3,6,8,10,14]
```

In-order returns everything **sorted**. But insert the numbers in ascending order, and every node has only a right child. The tree has become a list.

If you visit the left side first, then the node itself and then the right side, you get all values in sorted order:

::visualization{id="tree-traversal" scenario="inorder"}

## Common mistakes {#mistakes}

:::mistake[No base case]
Without a check for `null` or an empty `children` list the recursion crashes. Ask first: what is the result for an empty tree?
:::

:::mistake[Checking only direct children]
In a search tree it is not enough that the left child is smaller. **Everything** to the left must be smaller, also the grandchildren.
:::

:::mistake[A database query per node]
Loading the replies of each comment separately results in hundreds of queries. Load all the rows at once and build the tree in memory.
:::

:::mistake[Trusting foreign data not to contain a circle]
If a category is its own ancestor, the recursion never ends. Remember visited nodes, or check when saving.
:::

## Practice {#practice}

::exercise{slug="trees-build-comments"}

::exercise{slug="trees-predict-order"}

::exercise{slug="trees-fix-folder-size"}

::exercise{slug="trees-complete-terms"}

::exercise{slug="trees-which-traversal"}

::exercise{slug="trees-validate-bst"}

## Check your knowledge {#check}

::knowledge-check
