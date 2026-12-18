---
title: Linked Lists
summary: A linked list consists of nodes, each of which knows only the next one. It is rarely needed in everyday JavaScript, yet it is the best exercise for thinking in references, and the foundation for trees, graphs and caches.
objectives:
  - Build a linked list from nodes and go through it
  - Insert, remove and reverse without losing the chain
  - Compare costs with those of an array
  - Use a fast and a slow pointer
---

## Why lists if there are arrays? {#why}

To be honest: in JavaScript you will nearly always use an array. It is faster, shorter and has all the methods. Nevertheless every course teaches linked lists, and for good reason. Here you learn to **change connections** between objects without losing any. This is the same skill that you need for trees, graphs, the DOM and undo histories. And there are places at which a list is really better: wherever something is inserted and removed in the middle all the time.

:::beginner
Imagine a treasure hunt. In every hiding place there is a treasure and a slip with the next hiding place. You have only the **first** slip. To get to the fifth hiding place you have to go through four others.

An array is like a street with numbered houses: you go straight to number 5.

| Task                             | Treasure hunt (list)                   | Street (array)                          |
| -------------------------------- | -------------------------------------- | --------------------------------------- |
| To the 5th element               | Follow four slips                      | Go there directly                       |
| Insert something at the start    | One new slip                           | Everybody moves by one house            |
| Insert in the middle (you are there) | Rewrite two slips                  | Everybody behind it moves               |

When you insert a new hiding place between B and C, the order is important: **first** write on the new slip "go on to C", and only **then** change the slip in B to the new one. Whoever rewrites B first no longer knows where C is. The rest of the hunt is lost.

This is the most frequent mistake with lists, and the most important rule: *secure first, then rewrite.*
:::

:::deep

## Why arrays are so fast {#cache}

The elements of an array lie next to each other in memory. The processor loads whole blocks in advance, so the next element is usually already there. The nodes of a list are scattered, and each step may mean waiting for the memory. This is why an array often wins even at insertion in the middle, although O(n) stands against O(1), up to a few thousand elements.

## Doubly linked {#doubly}

If each node also knows its predecessor (`prev`), a node can be removed in O(1) **if you have it**, without searching for its predecessor. This is the basis of LRU caches: a `Map` finds the node, and the list moves it to the front. In JavaScript a `Map` can do this alone, because it keeps the insertion order.

## Lists in the language {#hidden}

The DOM is a linked structure: `nextSibling`, `previousSibling`, `firstChild`, `parentNode`. The prototype chain is a simply linked list. React Hooks are stored as a linked list for each component, which is why their order must never change.

## Immutable lists {#immutable}

`{ value, next: oldList }` creates a new list without changing the old one, and both share the rest. This works because nobody changes the nodes. Functional languages are built on it.
:::

## Building a list {#building}

A node is an ordinary object with a value and a reference. The last one points to `null`:

```js title="nodes.js" runnable
const list = { value: "a", next: { value: "b", next: { value: "c", next: null } } };

const seen = [];
for (let node = list; node !== null; node = node.next) {
  seen.push(node.value);
}
console.log(seen.join(" -> ")); // a -> b -> c
```

Remember this loop. It is the counterpart to `for (let i = 0; ...)`.

## A class with a comfortable interface {#class}

```js title="linked-list.js" runnable
class LinkedList {
  #head = null;
  #tail = null;
  size = 0;

  prepend(value) {
    this.#head = { value, next: this.#head };
    this.#tail ??= this.#head;
    this.size += 1;
    return this;
  }

  append(value) {
    const node = { value, next: null };
    if (this.#tail) this.#tail.next = node;
    else this.#head = node;
    this.#tail = node;
    this.size += 1;
    return this;
  }

  *[Symbol.iterator]() {
    for (let node = this.#head; node; node = node.next) yield node.value;
  }
}

const tasks = new LinkedList().append("cook").append("eat").prepend("shop");
console.log([...tasks].join(", ")); // shop, cook, eat
console.log(tasks.size); // 3
```

With `tail` appending is O(1) too. The iterator makes the list usable with `for...of` and spread.

## Inserting and removing {#changing}

```js title="changing.js" runnable
const toArray = (head) => {
  const result = [];
  for (let node = head; node; node = node.next) result.push(node.value);
  return result;
};

function insertAfter(node, value) {
  node.next = { value, next: node.next };
}

function remove(head, value) {
  const before = { next: head };
  for (let node = before; node.next; node = node.next) {
    if (node.next.value === value) {
      node.next = node.next.next;
      break;
    }
  }
  return before.next;
}

let head = { value: 1, next: { value: 3, next: null } };
insertAfter(head, 2);
console.log(toArray(head)); // [1,2,3]
head = remove(head, 1);
console.log(toArray(head)); // [2,3]
```

Note the node `before`. This **dummy node** stands before the first one, so that removing the first one is not a special case. This trick makes nearly all list functions shorter.

## Reversing {#reversing}

The best-known list task. You need three references, because you would otherwise lose the rest:

| Step | `previous` | `node` | `next` (secured) |
| ---- | ---------- | ------ | ---------------- |
| Start | `null`    | 1      |                  |
| 1    | 1          | 2      | 2                |
| 2    | 2 → 1      | 3      | 3                |
| 3    | 3 → 2 → 1  | `null` | `null`           |

In the exercise you write it yourself.

## Fast and slow pointer {#fast-slow}

Two pointers start together, but one takes two steps at a time. When the fast one reaches the end, the slow one is exactly in the **middle**. And if the list contains a **cycle**, the fast one catches up with the slow one, like a runner on a circular track:

```js title="middle.js" runnable
function middle(head) {
  let slow = head;
  let fast = head;
  while (fast?.next) {
    slow = slow.next;
    fast = fast.next.next;
  }
  return slow?.value;
}

const five = { value: 1, next: { value: 2, next: { value: 3, next: { value: 4, next: { value: 5, next: null } } } } };
console.log(middle(five)); // 3
```

## Costs compared {#costs}

| Operation                         | Array             | Simple list       |
| --------------------------------- | ----------------- | ----------------- |
| Access by position                | O(1)              | O(n)              |
| Insert or remove at the start     | O(n)              | O(1)              |
| Insert at the end                 | O(1) amortised    | O(1) with `tail`  |
| Remove at the end                 | O(1)              | O(n)              |
| Insert behind a known node        | O(n)              | O(1)              |
| Search for a value                | O(n)              | O(n)              |

## Common mistakes {#mistakes}

:::mistake[Overwriting next before the rest is secured]
Everything behind it is unreachable and is deleted by the garbage collector. Save `node.next` in a variable first.
:::

:::mistake[Forgetting the empty list]
`head.next` throws an error with `null`. Test with no, one and two nodes.
:::

:::mistake[Moving the head while going through]
`head = head.next` loses the beginning of the list. Use a variable of its own, for example `node`.
:::

:::mistake[Using a list instead of an array in everyday life]
Measure first. With ordinary amounts of data the array nearly always wins.
:::

## Practice {#practice}

::exercise{slug="list-reverse"}

::exercise{slug="list-predict-links"}

::exercise{slug="list-fix-remove"}

::exercise{slug="list-complete-insert"}

::exercise{slug="list-vs-array"}

::exercise{slug="list-find-cycle"}

## Check your knowledge {#check}

::knowledge-check
