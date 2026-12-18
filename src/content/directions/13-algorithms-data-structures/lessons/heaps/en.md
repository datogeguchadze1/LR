---
title: Heaps and Priority Queues
summary: A heap always knows the smallest or most important element and keeps this knowledge cheaply when something is added. This lesson shows how a tree fits into an array, how elements rise and sink, and how to find the best ten out of millions.
objectives:
  - Explain what a priority queue does and where it is needed
  - Calculate parents and children in the array
  - Let elements rise and sink to keep the order
  - Find the k largest values without sorting everything
---

## Why not simply sort? {#why}

Patients arrive in the emergency department all the time. The next one treated is not whoever came first but whoever is in the greatest danger. You could sort the list after every arrival. But do you need the whole order? No. You need only **the first one**, again and again, while new ones keep arriving. A heap does exactly this much work and no more. It is behind route planners, timers in Node.js, the scheduling of processes, and every "top 10" from large amounts of data.

:::beginner
Imagine a company with a simple rule: **every boss is older than the people directly below them.** Nothing more is prescribed. Whether the left team is older than the right one does not matter.

Who is the oldest in the company? The person at the top, you see it at once. Who is the second oldest? One of the two directly below. The rest is only **roughly** sorted.

**Somebody new arrives.** They begin at the bottom in the next free place. If they are older than their boss, the two swap places. And again with the next boss, until it fits. They **rise**.

**The oldest retires.** The person in the very last place temporarily sits at the top. They are too young, of course, so they swap with the older of the two below them, and again, until it fits. They **sink**.

In both cases only **one** way through the company is affected, from top to bottom. With a million people this is just 20 levels.

| Operation                 | Unsorted list | Sorted list | Heap      |
| ------------------------- | ------------- | ----------- | --------- |
| Add                       | O(1)          | O(n)        | O(log n)  |
| Look at the first         | O(n)          | O(1)        | O(1)      |
| Remove the first          | O(n)          | O(1)        | O(log n)  |

The heap is nowhere the worst. That is its strength.
:::

:::deep

## Building in O(n) {#heapify}

Anybody who inserts n elements one after the other needs O(n log n). It is faster the other way round: put everything into the array unsorted, and let all the inner nodes sink, from the last one to the first. Half of the nodes are leaves and need nothing, a quarter sinks by at most one level, and so on. The sum is O(n).

## Heapsort {#heapsort}

Build a heap, and always remove the greatest one and put it at the end. This sorts within the array in O(n log n), guaranteed, without additional memory. In practice quicksort is usually faster, because it reads neighbouring places, whereas a heap jumps about in memory.

## Stability {#stability}

Two patients with the same urgency: who gets their turn first? A heap does not promise the order of arrival. If you need it, store a sequential number and use it as the second criterion.

## Changing a priority {#decrease-key}

A heap finds only the first element quickly. Changing the priority of one in the middle requires searching for it first, O(n). Either you also keep a `Map` from the element to its position, or you insert it again with the new priority and skip the outdated entry later when it comes up. The second way is simpler and is used in most implementations of Dijkstra's algorithm.
:::

## A tree in an array {#array}

A heap is a tree that is filled level by level without gaps. Therefore it needs no nodes with references. The positions can be **calculated**:

```text
            1                 index:  0  1  2  3  4  5
          /   \               value:  1  3  2  7  4  9
         3     2
        / \   /               parent of i:      Math.floor((i - 1) / 2)
       7   4 9                children of i:    2 * i + 1  and  2 * i + 2
```

```js title="positions.js" runnable
const heap = [1, 3, 2, 7, 4, 9];
const parent = (i) => Math.floor((i - 1) / 2);

console.log(heap[2 * 0 + 1], heap[2 * 0 + 2]); // 3 2
console.log(heap[parent(5)]); // 2
console.log(heap.every((v, i) => i === 0 || heap[parent(i)] <= v)); // true
```

The last line checks the **heap property**: no parent is greater than its child. This is a **min-heap**, with the smallest one at the top. If you turn the comparison round, you have a **max-heap**.

## Rising and sinking {#sift}

```js title="min-heap.js" runnable
class MinHeap {
  #items = [];

  push(value) {
    const a = this.#items;
    a.push(value);
    let i = a.length - 1;
    while (i > 0) {
      const parent = Math.floor((i - 1) / 2);
      if (a[parent] <= a[i]) break;
      [a[parent], a[i]] = [a[i], a[parent]];
      i = parent;
    }
  }

  pop() {
    const a = this.#items;
    const first = a[0];
    const last = a.pop();
    if (a.length > 0) {
      a[0] = last;
      let i = 0;
      while (true) {
        const left = 2 * i + 1;
        const right = left + 1;
        let smallest = i;
        if (left < a.length && a[left] < a[smallest]) smallest = left;
        if (right < a.length && a[right] < a[smallest]) smallest = right;
        if (smallest === i) break;
        [a[i], a[smallest]] = [a[smallest], a[i]];
        i = smallest;
      }
    }
    return first;
  }

  get size() {
    return this.#items.length;
  }
}

const heap = new MinHeap();
for (const value of [5, 1, 8, 3]) heap.push(value);
const order = [];
while (heap.size > 0) order.push(heap.pop());
console.log(order); // [1,3,5,8]
```

When sinking, always swap with the **smaller** child. If you swapped with the larger one, it would become the parent of its smaller sibling, and the rule would be broken.

## The top k {#top-k}

You want the 10 best results out of ten million. Sorting everything means O(n log n), and everything must fit into memory. Instead:

- Keep a **min**-heap with only 10 elements, the best ones so far.
- At the top stands the **weakest** of them.
- If a new one is better, the weakest has to go.

It sounds the wrong way round, but it is the point: for the **largest** you need a **min**-heap, because you always want to know who is the next to be thrown out. The effort is O(n log k), and the memory O(k). The data may also come from an endless stream.

## Where heaps are used {#uses}

| Application                        | What stands at the top?                          |
| ---------------------------------- | ------------------------------------------------ |
| Dijkstra (route planner)           | The nearest place not yet visited                |
| Timers in Node.js                  | The timer that expires next                      |
| Merging many sorted files          | The smallest first element of all the files      |
| Top 10, trends                     | The weakest of the best                          |
| Running median                     | Two heaps, one for each half                     |

## Common mistakes {#mistakes}

:::mistake[Regarding the array as sorted]
Only the first element is certain. `heap[1]` need not be the second smallest.
:::

:::mistake[Removing the first one with shift]
Everything moves up, and the calculated positions are no longer right. Move the last one to the top and let it sink.
:::

:::mistake[A max-heap for the top k]
With it you find the best one but not the weakest of the chosen ones, so you would have to store everything.
:::

:::mistake[A heap for twenty elements]
Sorting an array is shorter and fast enough. A heap pays off with large amounts or with constant additions and removals.
:::

## Practice {#practice}

::exercise{slug="heap-build-queue"}

::exercise{slug="heap-predict-positions"}

::exercise{slug="heap-fix-sink"}

::exercise{slug="heap-complete-index"}

::exercise{slug="heap-when-useful"}

::exercise{slug="heap-top-k"}

## Check your knowledge {#check}

::knowledge-check
