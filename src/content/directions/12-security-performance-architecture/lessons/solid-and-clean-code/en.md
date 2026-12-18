---
title: SOLID and Clean Code
summary: Code is written once and read dozens of times. This lesson shows how good names, small functions and five well-known principles make changes easy, and why each of these rules also has a limit.
objectives:
  - Improve names and functions so that comments become unnecessary
  - Explain the five SOLID principles with JavaScript examples
  - Separate calculation from side effects
  - Weigh when an abstraction helps and when it harms
---

## Why readability is worth money {#why}

A program is never finished. Somebody wants a new kind of discount, a law changes, or an error turns up. Whoever makes the change spends most of the time not typing but **understanding**: where does it happen, and what else depends on it? Code that answers these questions quickly is cheap. Code in which every change breaks something elsewhere becomes more expensive every month, until nobody dares to touch it. "Clean" does not mean pretty. It means: easy to change.

:::beginner
Imagine two kitchens. In the first everything lies in one big drawer: knives, spices, batteries, the tax return. Whoever set it up finds everything. Everybody else searches. In the second every drawer has **one** task and a label.

Three habits bring you most of the way:

1. **Labels.** A good name tells you what is inside without your having to open it.
2. **One thing per drawer.** If you need an "and" for the description, it is probably two.
3. **Tidy up as you go.** Leave the place a little cleaner than you found it. A big cleaning once a year never takes place.

| Before                              | After                                     |
| ----------------------------------- | ----------------------------------------- |
| `const d = 7;`                      | `const trialDays = 7;`                    |
| `if (u.r === 2)`                    | `if (isAdmin(user))`                      |
| `function doStuff(x)`               | `function sendReminder(customer)`         |
| `// check whether the user is adult` | `const isAdult = user.age >= 18;`        |

In the last line the comment has become a name. That is better, because a name is checked along with every change and a comment is gladly forgotten.
:::

:::deep

## The wrong abstraction {#wrong-abstraction}

"Do not repeat yourself" (**DRY**) concerns **knowledge**, not similar-looking lines. Two functions may look the same by chance and change for different reasons. If you merge them, a parameter appears soon, then a second one, and finally a function with six switches that nobody understands.

Sandi Metz put it this way: duplication is far cheaper than the wrong abstraction. A useful rule of thumb is to wait for the **third** occurrence. If an abstraction turns out to be wrong, copy it back first and then look again.

## Functional core, imperative shell {#core-shell}

Put all the decisions into pure functions and all the side effects into a thin layer around them. The core can be tested in milliseconds without mocks, and the shell is so simple that a few integration tests are enough. This one idea covers a large part of what SOLID aims at.

## Which way do dependencies point? {#direction}

In larger projects: the details (database, framework, email) know the rules of the business, and never the other way round. You can enforce this with a linter rule that forbids certain imports. Whoever wants to change the database then does not have to touch a single rule.

## Coupling and cohesion {#coupling}

Both terms are older than SOLID and perhaps more useful. **Cohesion**: what changes together stands together. **Coupling**: how much does one part need to know about another? Good design has high cohesion and low coupling. This is why folders by subject (`orders/`, `payment/`) usually age better than folders by technical kind (`controllers/`, `helpers/`).
:::

## Functions that can be read {#functions}

- **One level.** A function either coordinates or does the detailed work, not both.
- **Return early.** Deal with special cases at the beginning. Then the main path is not nested.
- **No flags.** `save(user, true, false)` says nothing. Use an object with names, or two functions.
- **No surprises.** `getUser` must not change anything. A name is a promise.

```js title="early-return.js" runnable
function discount(customer) {
  if (!customer) return 0;
  if (customer.orders === 0) return 0;
  if (customer.isMember) return 15;
  return 5;
}

console.log(discount(null), discount({ orders: 3, isMember: true })); // 0 15
```

## SOLID {#solid}

Five principles that come from object-oriented programming but also apply to functions and modules.

### S: one responsibility {#single}

A module should have only **one reason to change**. A function that calculates an order, stores it and sends an email has three: the tax rate, the database and the wording.

### O: open for extension, closed for modification {#open}

You add something new without changing proven code. A table or a list of rules does this:

```js title="open.js" runnable
const checks = [
  (p) => (p.length >= 12 ? null : "too short"),
  (p) => (/\d/.test(p) ? null : "no digit"),
];

const problems = (password) => checks.map((check) => check(password)).filter(Boolean);

console.log(problems("tea")); // ["too short","no digit"]
console.log(problems("green tea in 2 cups")); // []
```

For a new rule you add one line to the list.

### L: subtypes keep the promise {#liskov}

Whoever uses a base type must be able to use every variant of it without knowing which one it is. If `ReadOnlyFile` inherits from `File` and `write` suddenly throws an error, the promise is broken. Often the solution is not to inherit.

### I: small interfaces {#interface}

Nobody should depend on something they do not use. A function that needs only a name should not demand the whole user with 40 fields:

```js title="narrow.js" runnable
const greet = ({ name }) => `Hello ${name}!`;

console.log(greet({ name: "Ana" })); // Hello Ana!
```

Its test needs one field instead of forty.

### D: depend on abstractions {#dependency}

Important rules should not be tied to details. Pass in what you need instead of importing it inside:

```js title="inject.js" runnable
function createWelcome({ send }) {
  return (user) => send(user.email, `Welcome, ${user.name}!`);
}

const sent = [];
const welcome = createWelcome({ send: (to, text) => sent.push(`${to}: ${text}`) });
welcome({ name: "Ana", email: "ana@example.com" });
console.log(sent[0]); // ana@example.com: Welcome, Ana!
```

Whether `send` uses a real mail service, a queue or an array in a test is of no interest to `createWelcome`.

## When is it enough? {#limits}

Every rule can be exaggerated. Ten functions of two lines each, spread over ten files, are harder to read than one of twenty. Ask these questions:

| Question                                                    | If the answer is no              |
| ----------------------------------------------------------- | -------------------------------- |
| Does the change make the **next** change easier?            | Leave it                         |
| Is there a second case today?                               | Do not build an abstraction yet  |
| Does a new colleague understand it faster afterwards?       | It was only different, not better |
| Are there tests that hold the behaviour?                    | Write them first                 |

Refactoring means changing the structure **without** changing the behaviour. Never mix it with a new feature in the same commit, otherwise nobody knows afterwards where an error comes from.

## Common mistakes {#mistakes}

:::mistake[Applying the principles as laws]
They are advice for problems. A small script needs no five layers.
:::

:::mistake[Merging everything that looks similar]
Ask whether both will change for the same reason. If not, the similarity is chance.
:::

:::mistake[Comments that repeat the code]
`i += 1; // add one` is noise. Explain the **why**: "The provider counts from 1."
:::

:::mistake[Rewriting everything]
Improve what you have to touch anyway, in small steps and with tests. Great rewrites rarely finish.
:::

## Practice {#practice}

::exercise{slug="clean-split-order"}

::exercise{slug="clean-predict-mutation"}

::exercise{slug="clean-fix-hidden-change"}

::exercise{slug="clean-complete-solid"}

::exercise{slug="clean-which-better"}

::exercise{slug="clean-price-rules"}

## Check your knowledge {#check}

::knowledge-check
