---
title: Iterators and Generators
summary: The for...of loop, spread and destructuring work with arrays, strings, maps and sets, because all of them follow one small agreement. This lesson explains that agreement, shows how to make your own objects iterable, and introduces generators, which produce values only when they are needed.
objectives:
  - Explain what makes a value iterable
  - Use an iterator step by step with next
  - Write generator functions with yield
  - Process large or endless sequences lazily
---

## Why this matters {#why}

An array holds all its values at once. Sometimes that is impossible or wasteful: the lines of a huge file, the pages of a search, an endless sequence of numbers. You want to ask for one value after another, and stop when you have enough. JavaScript has a common agreement for this, and `for...of` is built on it.

:::beginner
Think of a ticket machine. It does not hold a stack of printed tickets. When you press the button, you get the next number. A **generator** is such a machine for values.

You write a generator with `function*`. Instead of `return` it uses `yield`, which hands out a value and then pauses:

```js runnable
function* countToThree() {
  yield 1;
  yield 2;
  yield 3;
}

for (const number of countToThree()) {
  console.log(number); // 1, then 2, then 3
}
```

The loop presses the button until there are no more values. After each `yield` the function stops and remembers where it was. At the next request it continues from there.

You can also collect all values in an array:

```js runnable
function* countToThree() {
  yield 1;
  yield 2;
  yield 3;
}

console.log([...countToThree()].length); // 3
```

Everything that works with `for...of` is called **iterable**: arrays, strings, `Map`, `Set` and generators.
:::

:::deep

## The two protocols {#protocols}

An **iterable** is an object with a method under the key `Symbol.iterator`. This method returns an **iterator**. An iterator is an object with a method `next()`, which returns an object with `value` and `done`.

```js runnable
const list = ["a", "b"];
const iterator = list[Symbol.iterator]();

console.log(JSON.stringify(iterator.next())); // {"value":"a","done":false}
console.log(JSON.stringify(iterator.next())); // {"value":"b","done":false}
console.log(JSON.stringify(iterator.next())); // {"done":true}
```

In the last result `value` is `undefined`, which JSON leaves out. The separation has a purpose. The iterable can be gone through any number of times, because each call of `[Symbol.iterator]()` creates a new iterator with its own position.

## Cleaning up {#cleanup}

If a loop is left early through `break`, `return` or an error, `for...of` calls the optional method `return()` of the iterator. In a generator this runs the `finally` blocks. That is the right place to release resources:

```js runnable
function* readLines() {
  try {
    yield "line 1";
    yield "line 2";
  } finally {
    console.log("file closed"); // file closed
  }
}

for (const line of readLines()) {
  break;
}
```

## Values in both directions {#two-way}

`next(value)` passes a value into the generator, where it becomes the result of the paused `yield` expression. The first call cannot pass anything in, because no `yield` is waiting yet. `throw(error)` raises an error at the paused position. The first implementations of `async`/`await` were built on this ability to pause and resume.

```js runnable
function* average() {
  let sum = 0;
  let count = 0;
  let result;
  while (true) {
    sum += yield result;
    count++;
    result = sum / count;
  }
}

const avg = average();
avg.next();
console.log(avg.next(10).value); // 10
console.log(avg.next(20).value); // 15
```
:::

## Making your own object iterable {#own-iterable}

A generator method with the name `[Symbol.iterator]` is the shortest way:

```js title="playlist.js" runnable
class Playlist {
  #songs = [];

  add(song) {
    this.#songs.push(song);
    return this;
  }

  *[Symbol.iterator]() {
    for (const song of this.#songs) {
      yield song;
    }
  }
}

const playlist = new Playlist().add("Intro").add("Finale");

console.log([...playlist].join(", ")); // Intro, Finale
const [first] = playlist;
console.log(first); // Intro
```

With this one method, `for...of`, spread, destructuring and `Array.from` all work, and the private array stays hidden.

## Lazy sequences {#lazy}

A generator calculates nothing in advance. It can therefore describe an endless sequence, as long as the consumer stops at some point:

```js runnable
function* naturals() {
  let n = 1;
  while (true) {
    yield n++;
  }
}

const found = [];
for (const n of naturals()) {
  if (n % 7 === 0) found.push(n);
  if (found.length === 3) break;
}

console.log(found.join(", ")); // 7, 14, 21
```

`[...naturals()]` would never finish, because spread wants all values.

Generators can be combined like the stations of an assembly line. Each value runs through the whole line before the next one is produced:

```js title="pipeline.js" runnable
function* filter(source, test) {
  for (const value of source) {
    if (test(value)) yield value;
  }
}

function* map(source, change) {
  for (const value of source) yield change(value);
}

const numbers = [1, 2, 3, 4];
const result = map(filter(numbers, (n) => n % 2 === 0), (n) => n * 10);

console.log([...result].join(", ")); // 20, 40
```

Newer environments offer these methods directly on iterators, for example `naturals().filter(...).take(3).toArray()`.

## Delegating with yield* {#delegation}

`yield*` passes on all values of another iterable. Together with recursion, this makes walking through a tree very short:

```js title="tree.js" runnable
function* walk(node) {
  yield node.name;
  for (const child of node.children ?? []) {
    yield* walk(child);
  }
}

const menu = {
  name: "Home",
  children: [{ name: "Shop", children: [{ name: "Tea" }] }, { name: "About" }],
};

console.log([...walk(menu)].join(" > ")); // Home > Shop > Tea > About
```

## When to use what {#choice}

| Situation                                             | Suitable                       |
| ----------------------------------------------------- | ------------------------------ |
| A manageable list that you need several times         | An array with `map` and `filter` |
| You may stop before the end                           | A generator                    |
| Values are expensive to calculate or endless          | A generator                    |
| Your own collection should work with `for...of`       | `*[Symbol.iterator]()`         |

For small lists arrays are simpler, and usually faster as well. Generators are worth it when you save work or memory.

## Common mistakes {#mistakes}

:::mistake[Using a generator object twice]
A generator can be gone through only once. After that it is exhausted and gives no more values. Call the generator function again for a new run.
:::

:::mistake[Expecting the body to run immediately]
Calling `countToThree()` executes nothing. The code begins with the first `next()`, so errors in the body also appear only then.
:::

:::mistake[Spreading an endless sequence]
`[...naturals()]` or `Array.from(naturals())` blocks the program until memory runs out. Limit the sequence first.
:::

:::mistake[Yielding inside a callback]
`list.forEach((x) => { yield x; })` is a `SyntaxError`, because `yield` belongs to the generator function itself. Use `for...of`.
:::

## Practice {#practice}

::exercise{slug="iterators-range"}

::exercise{slug="iterators-predict-pause"}

::exercise{slug="iterators-fix-reuse"}

::exercise{slug="iterators-complete-generator"}

::exercise{slug="iterators-which-iterable"}

::exercise{slug="iterators-take"}

## Check your knowledge {#check}

::knowledge-check
