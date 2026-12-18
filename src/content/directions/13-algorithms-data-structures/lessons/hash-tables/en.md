---
title: Hash Tables
summary: A hash table calculates from the key where the value is located, so that it does not have to search. It is behind Map, Set and objects. This lesson shows how it works inside, what collisions are, and how to choose good keys.
objectives:
  - Explain how a hash function turns a key into a place
  - Resolve collisions with chains
  - Understand why the table has to grow
  - Find fitting keys for grouping and looking up
---

## Why a Map does not search {#why}

A `Map` with ten entries answers `get("tea")` about as fast as one with ten million. This sounds like magic, for something has to find the entry after all. The trick: it is not searched for but **calculated**. The key itself says where its value is. This idea, the hash table, is probably the most useful data structure of all. You use it every day with `Map`, `Set` and objects. Whoever knows how it works also knows when it becomes slow and which keys make no sense.

:::beginner
Imagine a cloakroom with 100 numbered hooks and a rule: "Add up the values of the letters of the name and take the last two digits." For "Ana" the result is perhaps 37. The jacket goes on hook 37.

When Ana comes back, nobody searches through all the jackets. The attendant calculates again, obtains **37 again**, and reaches for it.

Three things are important:

1. **The rule always gives the same result.** If it gave 37 in the evening and 52 at night, the jacket would be lost.
2. **The rule should distribute well.** If it took only the first letter, all the Anas, Alexes and Annas would hang on one hook.
3. **Two names may land on the same hook.** This is a **collision** and quite normal. Then several jackets hang on it, and the attendant looks at the name tags of these few.

And if the cloakroom becomes full, every hook holds many jackets, and the searching begins again. The remedy: a larger cloakroom, in which everything is hung up anew.

| Cloakroom       | Hash table          |
| --------------- | ------------------- |
| Rule            | Hash function       |
| Hook            | Place, *bucket*     |
| Name tag        | Stored key          |
| Two on one hook | Collision           |
| Larger cloakroom | *Rehashing*        |
:::

:::deep

## How does V8 do it? {#v8}

`Map` and `Set` in V8 use a deterministic hash table that also remembers the insertion order. This is why you can go through a `Map` in order. Texts store their hash after the first calculation, and objects receive a random number as their hash. With ordinary objects V8 uses **hidden classes** with fixed places as long as their shape is stable, and switches to a hash table (*dictionary mode*) if many keys are added and deleted.

## Open addressing {#probing}

Instead of a chain the next free place can be used (*linear probing*). This saves references and is friendlier to the processor cache, but deleting becomes more complicated: an emptied place would interrupt the search, so it has to be marked.

## Hash flooding {#flooding}

If an attacker knows the hash function, they can send thousands of keys that all collide. From O(1) comes O(n), and a small request keeps the server busy for minutes. Modern engines therefore mix in a random start value (*seed*) that is different for each process.

## Other hashes {#crypto}

A cryptographic hash such as SHA-256 has a different aim: nobody should be able to find two inputs with the same result. It is far too slow for a table. The other way round, a table hash is useless for security. For **passwords** neither is suitable, they need slow methods such as Argon2.
:::

## The hash function {#function}

It turns a key into a whole number, and the remainder `%` turns that into a place:

```js title="hash.js" runnable
function hash(key, size) {
  let value = 0;
  for (const char of key) {
    value = (value * 31 + char.codePointAt(0)) >>> 0;
  }
  return value % size;
}

console.log(hash("tea", 100)); // 4
console.log(hash("tea", 100)); // 4
console.log(hash("eat", 100)); // 84
```

The multiplication by 31 makes the order count, so that "eat" and "tea" normally land in different places. `>>> 0` keeps the number in the range of 32 bits.

## Collisions {#collisions}

With 8 places and 9 keys at least two **must** share a place. The simplest solution is a small list for each place, in which the key is stored as well:

```js title="table.js" runnable
class HashTable {
  #buckets = Array.from({ length: 8 }, () => []);

  #bucket(key) {
    let value = 0;
    for (const char of key) value = (value * 31 + char.codePointAt(0)) >>> 0;
    return this.#buckets[value % this.#buckets.length];
  }

  set(key, value) {
    const bucket = this.#bucket(key);
    const entry = bucket.find((e) => e.key === key);
    if (entry) entry.value = value;
    else bucket.push({ key, value });
  }

  get(key) {
    return this.#bucket(key).find((e) => e.key === key)?.value;
  }
}

const prices = new HashTable();
prices.set("tea", 3);
prices.set("coffee", 4);
prices.set("tea", 5);
console.log(prices.get("tea"), prices.get("coffee"), prices.get("milk")); // 5 4 undefined
```

The comparison `e.key === key` is indispensable. Without it you would receive the jacket of somebody else on the same hook.

## Growing {#growing}

The **load factor** is the number of entries divided by the number of places. If it is small, nearly every place holds at most one entry, and access remains O(1). If it rises above about 0.75, the table is doubled and everything is distributed anew. This single step is O(n), but happens so rarely that O(1) remains on average.

| Situation                               | Access  |
| --------------------------------------- | ------- |
| Good distribution, enough space         | O(1)    |
| All keys in one place                   | O(n)    |

## What makes a good key? {#keys}

```js title="keys.js" runnable
const byObject = new Map();
byObject.set({ x: 1, y: 2 }, "A");
console.log(byObject.get({ x: 1, y: 2 })); // undefined

const byText = new Map();
byText.set(`${1},${2}`, "A");
console.log(byText.get("1,2")); // A
```

A `Map` compares objects by **identity**. Two objects that look the same are different keys. For coordinates, dates or combinations form a text instead that describes the content unambiguously. Think about the separator: without it `1` + `23` and `12` + `3` result in the same key.

## Two patterns for everyday life {#patterns}

**Looking up** instead of searching, as in the lesson on Big-O, and **grouping**:

```js title="grouping.js" runnable
const words = ["tea", "milk", "eat", "coffee"];

const byLength = new Map();
for (const word of words) {
  if (!byLength.has(word.length)) byLength.set(word.length, []);
  byLength.get(word.length).push(word);
}

console.log(byLength.get(3)); // ["tea","eat"]
console.log(byLength.size); // 3
```

Newer engines have `Map.groupBy(words, (word) => word.length)` for this. The real art is choosing the key: **what do all the members of a group have in common?**

## Common mistakes {#mistakes}

:::mistake[Objects as keys, expecting equal content]
`map.get({ id: 1 })` always returns `undefined`. Use `1` or a text as the key.
:::

:::mistake[An ordinary object for foreign keys]
With keys such as `constructor` you find something inherited. Use `Map` or `Object.create(null)`.
:::

:::mistake[Changing a key object afterwards]
In other languages the entry is then lost, because the hash changes. In JavaScript identity counts, so it is still found, but nobody expects this.
:::

:::mistake[Expecting sorted order]
A `Map` keeps the order of insertion, not the order of the keys. For sorted access you need a different structure, for example a tree.
:::

## Practice {#practice}

::exercise{slug="hash-build-table"}

::exercise{slug="hash-predict-keys"}

::exercise{slug="hash-fix-visited"}

::exercise{slug="hash-complete-terms"}

::exercise{slug="hash-when-slow"}

::exercise{slug="hash-group-anagrams"}

## Check your knowledge {#check}

::knowledge-check
