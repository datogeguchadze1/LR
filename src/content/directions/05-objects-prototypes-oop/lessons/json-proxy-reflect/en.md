---
title: JSON, Proxy and Reflect
summary: JSON turns data into text so that it can be stored or sent. A Proxy stands in front of an object and can observe or change every access to it. This lesson covers both, including the data that JSON silently loses and the uses for which a Proxy is worth its cost.
objectives:
  - Convert data to JSON and back, and name what is lost
  - Control the conversion with toJSON, a replacer and a reviver
  - Intercept access to an object with Proxy
  - Use Reflect to carry out the original operation
---

## Why this matters {#why}

Objects live only in the memory of one program. As soon as data has to travel to a server, into a file or into browser storage, it must become text. JSON is the common format for that, and its gaps cause bugs that are hard to find. Proxies solve a different task: they let a library notice when you read or change a property. Vue and MobX build their reactivity on this.

:::beginner
**JSON** is text that looks almost like a JavaScript object. Two functions are enough:

```js runnable
const user = { name: "Ana", age: 24 };

const text = JSON.stringify(user);
console.log(text); // {"name":"Ana","age":24}
console.log(typeof text); // string

const copy = JSON.parse(text);
console.log(copy.name); // Ana
```

`stringify` packs the object into text, and `parse` unpacks it again. The copy is a new object.

In JSON, all keys and texts are in double quotes, and there are no comments. Allowed are texts, numbers, `true`, `false`, `null`, arrays and objects. Nothing else.

A **Proxy** is like a receptionist. Whoever wants something from the object speaks to the receptionist first, who can pass on the request, note it down or refuse it:

```js runnable
const settings = { theme: "dark" };

const watched = new Proxy(settings, {
  get(target, key) {
    console.log(`reading ${key}`); // reading theme
    return target[key];
  },
});

console.log(watched.theme); // dark
```
:::

:::deep

## What stringify leaves out {#losses}

`JSON.stringify` follows fixed rules for everything that JSON does not know:

| Value                              | In an object     | In an array |
| ---------------------------------- | ---------------- | ----------- |
| `undefined`, functions, symbols    | Left out         | `null`      |
| `NaN`, `Infinity`                  | `null`           | `null`      |
| `Date`                             | Text in ISO format | Text in ISO format |
| `Map`, `Set`                       | `{}`             | `{}`        |
| `BigInt`                           | `TypeError`      | `TypeError` |
| Circular reference                 | `TypeError`      | `TypeError` |

```js runnable
const data = { a: undefined, b: NaN, c: new Set([1]), d: [undefined] };
console.log(JSON.stringify(data)); // {"b":null,"c":{},"d":[null]}
```

Large whole numbers are another trap. JSON does not limit their size, but `JSON.parse` creates ordinary numbers. An `id` above `Number.MAX_SAFE_INTEGER` changes without any warning. Servers should send such values as text.

## Invariants {#invariants}

A Proxy may not lie without limits. If a property of the target is read-only and not configurable, the `get` trap must return its real value. `ownKeys` must contain all non-configurable keys. The engine checks such **invariants** and throws a `TypeError` if they are violated.

## Why Reflect and the receiver {#receiver}

`Reflect` contains a function for every operation that a Proxy can intercept, with the same parameters. The third parameter of `get`, the `receiver`, is needed for getters. It makes `this` inside a getter refer to the proxy and not to the target:

```js runnable
const person = {
  first: "Ana",
  get greeting() {
    return `Hello ${this.first}`;
  },
};

const keys = [];
const proxy = new Proxy(person, {
  get(target, key, receiver) {
    keys.push(key);
    return Reflect.get(target, key, receiver);
  },
});

console.log(proxy.greeting); // Hello Ana
console.log(keys.join(", ")); // greeting, first
```

With `target[key]` instead of `Reflect.get`, the access to `first` would not be noticed.

Objects with internal slots or private fields, such as `Map`, `Date` or classes with `#name`, do not work directly through a Proxy. Their methods expect the real object as `this`.
:::

## Controlling the conversion {#control}

`JSON.stringify` has two further parameters. The second selects or changes values, and the third indents the text:

```js runnable
const user = { name: "Ana", password: "secret", tags: ["a", "b"] };

console.log(JSON.stringify(user, ["name", "tags"])); // {"name":"Ana","tags":["a","b"]}

const safe = JSON.stringify(user, (key, value) => (key === "password" ? undefined : value));
console.log(safe.includes("secret")); // false
```

`JSON.stringify(user, null, 2)` produces readable text with line breaks, which is useful for files and for debugging.

If an object has a method `toJSON`, its result is converted instead of the object. `Date` uses this:

```js runnable
const money = {
  amount: 5,
  currency: "GEL",
  toJSON() {
    return `${this.amount} ${this.currency}`;
  },
};

console.log(JSON.stringify({ price: money })); // {"price":"5 GEL"}
```

For the way back, `JSON.parse` takes a **reviver**, a function that can change every value:

```js runnable
const text = '{"title":"Meeting","date":"2026-05-01T10:00:00.000Z"}';

const event = JSON.parse(text, (key, value) => (key === "date" ? new Date(value) : value));

console.log(event.date instanceof Date); // true
console.log(event.date.getUTCFullYear()); // 2026
```

## Parsing safely {#safe-parsing}

`JSON.parse` throws a `SyntaxError` for invalid text. And even valid JSON only guarantees the notation, not the contents. Check data from outside before you use it:

```js title="load.js" runnable
function loadSettings(text) {
  try {
    const data = JSON.parse(text);
    return { size: Number.isInteger(data?.size) ? data.size : 14 };
  } catch {
    return { size: 14 };
  }
}

console.log(loadSettings('{"size":20}').size); // 20
console.log(loadSettings('{"size":"big"}').size); // 14
console.log(loadSettings("{oops").size); // 14
```

## Traps of a Proxy {#traps}

The second argument of `new Proxy` is the **handler**. Its methods are called **traps**. The most important ones are:

| Trap             | Called for                          |
| ---------------- | ----------------------------------- |
| `get`            | `proxy.name`                        |
| `set`            | `proxy.name = value`                |
| `has`            | `"name" in proxy`                   |
| `deleteProperty` | `delete proxy.name`                 |
| `ownKeys`        | `Object.keys(proxy)`                |
| `apply`          | `proxy()`, if the target is a function |

A trap that is missing passes the operation on unchanged. The `set` trap must return `true` if the assignment worked. In strict mode, `false` leads to a `TypeError`.

## Real-world use {#uses}

A validating object that rejects wrong values immediately:

```js title="validated.js" runnable
function validated(target, rules) {
  return new Proxy(target, {
    set(object, key, value, receiver) {
      if (rules[key] && !rules[key](value)) {
        throw new TypeError(`Invalid value for ${key}`);
      }
      return Reflect.set(object, key, value, receiver);
    },
  });
}

const product = validated({ price: 10 }, { price: (value) => value >= 0 });

product.price = 20;
console.log(product.price); // 20

try {
  product.price = -5;
} catch (error) {
  console.log(error.message); // Invalid value for price
}
```

Use a Proxy when you do not know the property names in advance or want to add behaviour to objects from outside. If you are writing a class with known fields anyway, getters and setters are simpler, faster and easier to debug.

## Common mistakes {#mistakes}

:::mistake[Expecting dates to come back]
After `JSON.parse` a date is a text, and `event.date.getFullYear()` fails. Use a reviver, or convert the field afterwards.
:::

:::mistake[Copying with JSON]
`JSON.parse(JSON.stringify(object))` loses `undefined`, dates, maps and sets. `structuredClone(object)` copies them correctly.
:::

:::mistake[Writing to the proxy inside the set trap]
`proxy[key] = value` in the trap calls the trap again, without end. Write to the target, or use `Reflect.set`.
:::

:::mistake[Continuing to use the target]
Changes made directly to the target bypass the Proxy. Hand out only the proxy and keep the target inside a function.
:::

## Practice {#practice}

::exercise{slug="json-restore-dates"}

::exercise{slug="json-predict-losses"}

::exercise{slug="proxy-fix-set"}

::exercise{slug="json-complete-indent"}

::exercise{slug="proxy-when-useful"}

::exercise{slug="proxy-track-changes"}

## Check your knowledge {#check}

::knowledge-check
