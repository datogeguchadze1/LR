---
title: npm and Packages
summary: Almost every JavaScript project uses code by other people. npm fetches it, keeps track of the versions and starts your scripts. This lesson shows package.json, version ranges, the lock file, and how to choose packages with care.
objectives:
  - Read package.json and use its scripts
  - Interpret version numbers and ranges
  - Explain what the lock file is for
  - Judge whether a package is worth its risk
---

## Why a package manager {#why}

Formatting a date, testing a program, building a page: somebody has already solved it and published the solution. But a package needs other packages, which in turn need others, each in a certain version. Doing this by hand would be hopeless. npm does it for you. In return you should know what it does, because with each package you bring foreign code into your project.

:::beginner
Imagine cooking from a recipe.

- **`package.json`** is the shopping list: "flour, about this kind, and butter".
- **npm** goes shopping.
- **`node_modules`** is the pantry with everything that was bought.
- **`package-lock.json`** is the receipt, on which the exact brand and quantity are written. With it somebody else can buy exactly the same.

These are the commands you need every day:

```bash
npm init -y              # start a new project with a package.json
npm install date-fns     # add a package
npm install              # fetch everything on the list
npm run build            # start a script from package.json
```

The pantry does not belong in Git. It is huge and can be filled again at any time with `npm install`. The list and the receipt do belong there.
:::

:::deep

## How the tree is arranged {#hoisting}

If two packages need the same third one in compatible versions, npm puts it only once at the top of `node_modules`. If the versions do not fit together, the second copy goes into a subfolder. This is why your program can sometimes import a package that is not in your `package.json` at all. Do not rely on that. With the next update it may be gone.

## Peer dependencies {#peer}

A plugin for React does not bring React with it but expects that you have installed it: `"peerDependencies": { "react": ">=18" }`. Two copies of React in one page would cause strange errors. If npm reports `ERESOLVE`, such expectations contradict one another. `--legacy-peer-deps` only silences the message and does not solve the cause.

## Scripts of strangers {#install-scripts}

Packages can run code during installation, with `postinstall`. Attackers use this, as well as names that look like popular packages with a typing error. Protection: check the spelling, install with `npm ci` in automated processes, and, where possible, with `--ignore-scripts`. `npm audit` reports known gaps. Judge, however, whether they concern your use at all.

## What a package says about itself {#exports-field}

In its `exports` field a package determines which files may be imported, and delivers different ones for `import` and `require`. Deep imports past this field are refused with `ERR_PACKAGE_PATH_NOT_EXPORTED`.
:::

## The file package.json {#package-json}

```json title="package.json"
{
  "name": "tea-shop",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "test": "vitest run"
  },
  "dependencies": {
    "date-fns": "^4.1.0"
  },
  "devDependencies": {
    "vite": "^7.0.0",
    "vitest": "^3.2.0"
  }
}
```

| Field             | Meaning                                                                     |
| ----------------- | --------------------------------------------------------------------------- |
| `private`         | Prevents publishing by mistake                                              |
| `type`            | `module` makes `.js` files ES modules                                       |
| `scripts`         | Commands that everyone on the team starts in the same way                   |
| `dependencies`    | Needed when the program runs                                                |
| `devDependencies` | Needed only during development. Install with `npm install -D name`          |

Scripts find the programs in `node_modules/.bin`. That is why `vite` works in a script without being installed on the whole computer. `npx vite` does the same without a script.

## What version numbers say {#semver}

Versions have three parts, **major.minor.patch**:

| Change       | Example           | Promise                                       |
| ------------ | ----------------- | --------------------------------------------- |
| Patch        | `4.1.0` → `4.1.1` | Only errors corrected                         |
| Minor        | `4.1.0` → `4.2.0` | Something new, the old still works            |
| Major        | `4.1.0` → `5.0.0` | Something old no longer works in the same way |

`package.json` usually does not contain a fixed version but a range:

| Range      | Allows                             |
| ---------- | ---------------------------------- |
| `4.1.0`    | Exactly this version               |
| `~4.1.0`   | `4.1.0` up to below `4.2.0`        |
| `^4.1.0`   | `4.1.0` up to below `5.0.0`        |
| `^0.3.2`   | `0.3.2` up to below `0.4.0`        |

The last line surprises many. Before version 1.0 every minor step may break something, so `^` is stricter there.

Do not compare versions as text:

```js title="compare.js" runnable
console.log("10.0.0" > "9.0.0"); // false

const numbers = (version) => version.split(".").map(Number);
console.log(numbers("10.0.0")[0] > numbers("9.0.0")[0]); // true
```

## The lock file {#lockfile}

`^4.1.0` can mean a different version today than in a month. `package-lock.json` therefore records the exact version of **every** package, including the indirect ones, together with a checksum.

| Command       | Behaviour                                                                          |
| ------------- | ---------------------------------------------------------------------------------- |
| `npm install` | Follows the lock file and adapts it if `package.json` has changed                  |
| `npm ci`      | Deletes `node_modules` and installs exactly what the lock file says, or fails      |

On servers and in tests always use `npm ci`. Then everyone has the same versions, and "it works on my machine" becomes rarer.

## Choosing a package {#choosing}

Every package is a decision for years. Ask before installing:

1. Do I need it at all? A lot can be done with the language itself, such as `structuredClone`, `Intl` and `fetch`.
2. Is it maintained? When was the last version, and are questions answered?
3. How large is it, and how many packages does it bring with it?
4. Is the license suitable?

With `npm outdated` you see what has become old, and `npm update` moves within the allowed ranges. Take a major step deliberately, one package at a time, and read the list of changes.

## Common mistakes {#mistakes}

:::mistake[Deleting the lock file to solve a problem]
Afterwards dozens of packages may have new versions, and you have several problems instead of one.
:::

:::mistake[Putting node_modules in Git]
Add `node_modules/` to the file `.gitignore`.
:::

:::mistake[Running npm install with administrator rights]
Then scripts of strangers also run with these rights. If rights are missing, something is wrong with the installation.
:::

:::mistake[Writing secrets in package.json or in scripts]
Both are in Git and often end up in logs. Secrets belong in environment variables.
:::

## Practice {#practice}

::exercise{slug="npm-compare-versions"}

::exercise{slug="npm-predict-ranges"}

::exercise{slug="npm-fix-latest"}

::exercise{slug="npm-complete-commands"}

::exercise{slug="npm-good-habits"}

::exercise{slug="npm-satisfies-range"}

## Check your knowledge {#check}

::knowledge-check
