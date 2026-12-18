---
title: Linting and Formatting
summary: A linter finds suspicious code before it runs, and a formatter ends every discussion about spaces. This lesson shows how to set up ESLint and Prettier, how to read their messages, and how to make sure nobody forgets them.
objectives:
  - Distinguish the tasks of a linter and a formatter
  - Set up ESLint and Prettier in a project
  - Read a rule message and react sensibly
  - Run checks automatically
---

## Why machines should check this {#why}

A variable that nobody uses, a forgotten `await`, `=` instead of `===`: such mistakes are easy to overlook, and they are expensive if users find them. At the same time teams lose hours in reviews on questions such as "single or double quotation marks?". Both can be handed over to programs. They never get tired and never take anything personally.

:::beginner
Imagine you have written a letter.

- The **formatter** is the typist. They copy it neatly, with the same margins and paragraphs. The content stays the same.
- The **linter** is the proofreader. They read it and say: "Here you mention a Mr Beridze who never appears again. Is that intended?"

In JavaScript, **Prettier** usually formats and **ESLint** checks:

```js
// written in a hurry
const   total=items.reduce( (a,b)=>a+b,0 )
const unused = 5

// after Prettier
const total = items.reduce((a, b) => a + b, 0);
const unused = 5;
```

Prettier has tidied up the spaces. The linter reports in addition: `'unused' is assigned a value but never used`.

Set your editor to format every time you save. After two days you will not want to do without it.
:::

:::deep

## How a linter reads code {#ast}

ESLint does not search the text but turns it into a tree first, the **abstract syntax tree** (AST). `a = 1` becomes an `AssignmentExpression` with a left and a right side. A rule registers for certain kinds of nodes and is called for each one. That is why it does not confuse a `var` in a comment with a real one. On astexplorer.net you can see the tree of any piece of code.

## Writing your own rules {#own-rules}

If your team keeps making the same mistake, a rule can prevent it:

```js title="no-alert-rule.js"
export default {
  meta: { type: "suggestion", messages: { noAlert: "Use the dialog component instead of alert." } },
  create(context) {
    return {
      CallExpression(node) {
        if (node.callee.name === "alert") {
          context.report({ node, messageId: "noAlert" });
        }
      },
    };
  },
};
```

Often you do not even need this, because `no-restricted-syntax` and `no-restricted-imports` can forbid something with a few lines of configuration.

## Rules that know types {#typed-rules}

With `typescript-eslint` rules can also use the types. Only then can a missing `await` be found reliably (`no-floating-promises`). Such rules are considerably slower, because the whole project has to be type-checked.
:::

## Setting it up {#setup}

```bash
npm install -D eslint @eslint/js prettier eslint-config-prettier
```

```js title="eslint.config.js"
import js from "@eslint/js";
import prettier from "eslint-config-prettier";

export default [
  { ignores: ["dist/"] },
  js.configs.recommended,
  {
    rules: {
      "no-var": "error",
      eqeqeq: "error",
      "no-console": "warn",
    },
  },
  prettier, // turns off rules that would contradict Prettier
];
```

```json title="package.json"
{
  "scripts": {
    "lint": "eslint .",
    "format": "prettier --write .",
    "format:check": "prettier --check ."
  }
}
```

Each rule has a level: `"off"`, `"warn"` or `"error"`. With an error, the command ends with a failure, which stops automated processes. Begin with the recommended rules and add others only when you have a reason for them.

## Useful rules {#rules}

| Rule                     | Prevents                                                     |
| ------------------------ | ------------------------------------------------------------ |
| `no-unused-vars`         | Remains of old code and typing errors in names               |
| `no-undef`               | Using a name that does not exist                             |
| `eqeqeq`                 | `==` with its surprising conversions                         |
| `no-var`, `prefer-const` | Old declarations and unintended reassignments                |
| `no-fallthrough`         | A forgotten `break` in a `switch`                            |
| `no-await-in-loop`       | Requests that unnecessarily wait for each other              |

## Reading a message {#reading}

```text
/src/cart.js
  12:7   error    'total' is assigned a value but never used  no-unused-vars
  18:15  error    Expected '===' and instead saw '=='         eqeqeq
  25:3   warning  Unexpected console statement                no-console

3 problems (2 errors, 1 warning)
```

From left to right: line and column, level, what is wrong, and the name of the rule. You can look the name up on the ESLint website, where the reason is explained. `eslint --fix` corrects many things automatically.

If a rule is really wrong in a single place, turn it off only there, and say why:

```js
// eslint-disable-next-line no-await-in-loop -- the server allows only one request at a time
await sendBatch(batch);
```

## Nobody has to think of it {#automation}

A check that can be forgotten will be forgotten. Three places, from fast to reliable:

1. **In the editor**: errors appear while typing, and formatting happens on saving.
2. **Before the commit**: tools such as `husky` with `lint-staged` check only the files that have changed.
3. **On the server (CI)**: `npm run lint` and `npm run format:check` run for every change. This step is the decisive one, because nobody can bypass it.

In the third step use `--check` and not `--write`. The server should report a problem, not change files unnoticed.

## Common mistakes {#mistakes}

:::mistake[Turning off the rule instead of reading the message]
In most cases the message is right. Ask first which mistake it wants to spare you.
:::

:::mistake[Letting the linter format]
Two tools that both move spaces work against each other. Formatting is Prettier's job alone.
:::

:::mistake[Hundreds of warnings]
Nobody reads them any more, and the important one drowns. Either a rule matters, and then it is an error, or turn it off.
:::

:::mistake[Reformatting everything within another change]
Nobody then finds the actual change. Format the whole project once in a commit of its own.
:::

## Practice {#practice}

::exercise{slug="linting-find-var"}

::exercise{slug="linting-predict-report"}

::exercise{slug="linting-fix-warnings"}

::exercise{slug="linting-complete-config"}

::exercise{slug="linting-who-does-what"}

::exercise{slug="linting-run-rules"}

## Check your knowledge {#check}

::knowledge-check
