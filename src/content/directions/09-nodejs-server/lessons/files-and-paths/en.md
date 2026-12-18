---
title: Files and Paths
summary: With Node.js your program reads and writes files. This lesson shows the most important functions, how to build paths that work on every computer, how to write safely, and how to prevent users from reaching files that are none of their business.
objectives:
  - Read, write and delete files with node:fs/promises
  - Build paths with node:path
  - Handle missing files and other errors
  - Protect a program against path traversal
---

## Why files need care {#why}

Reading a file takes one line. Nevertheless a lot goes wrong: the program works on Windows but not on the Linux server. It does not find its configuration because it was started from another folder. A crash while writing leaves half a file behind. Or somebody asks for the picture `../../.env` and receives all your passwords. Each of these has a simple remedy, if you know it.

:::beginner
Think of a large cabinet with drawers. The drawers are **folders**, and the sheets in them are **files**. The **path** describes the way: cabinet, third drawer, blue folder, sheet "notes".

```js title="notes.js"
import { readFile, writeFile } from "node:fs/promises";

await writeFile("notes.txt", "Buy tea");

const text = await readFile("notes.txt", "utf8");
console.log(text); // Buy tea
```

Both functions need time, because the disk is slow compared with the memory. That is why they return a promise, and you write `await`.

`"utf8"` says how the bytes become letters. If you leave it out, you receive the raw bytes instead of a text.
:::

:::deep

## Writing without half a file {#atomic}

`writeFile` first empties the file and then fills it. If the program crashes in between, the content is gone. Important data is therefore written to a second file, which is then renamed. Within one drive, renaming happens in a single step:

```js title="safe-write.js"
import { rename, writeFile } from "node:fs/promises";

async function writeSafely(path, content) {
  const temporary = `${path}.${process.pid}.tmp`;
  await writeFile(temporary, content);
  await rename(temporary, path);
}
```

## Do not ask first, just try {#race}

```js
if (existsSync(path)) {
  await readFile(path); // the file may have been deleted in the meantime
}
```

Between asking and acting another program can intervene. This is called a **race condition**, with the technical term TOCTOU (time of check to time of use). Try the action directly and deal with the error. If a file is to be created only if it does not exist yet, `writeFile(path, text, { flag: "wx" })` does both in one step.

## Links and the real path {#symlinks}

A symbolic link is a file that points to another. A path that looks harmless can therefore lead out of the permitted folder. `realpath` resolves all the links. Use it for strict checks, if users are able to create files themselves.
:::

## The most important functions {#functions}

All are in `node:fs/promises`:

| Function                               | Task                                                       |
| -------------------------------------- | ---------------------------------------------------------- |
| `readFile(path, "utf8")`               | Read everything into memory                                |
| `writeFile(path, text)`                | Create or overwrite a file                                 |
| `appendFile(path, text)`               | Add something to the end                                   |
| `mkdir(path, { recursive: true })`     | Create a folder, including the ones in between             |
| `readdir(path, { withFileTypes: true })` | List the contents of a folder                            |
| `stat(path)`                           | Size, dates, file or folder                                |
| `rename(from, to)`                     | Rename or move                                             |
| `copyFile(from, to)`                   | Copy                                                       |
| `rm(path, { recursive: true, force: true })` | Delete, without a wastebasket                        |

For very large files, `readFile` is unsuitable because everything has to fit into memory. For these there are streams, which you will meet in a later lesson.

## When something is missing {#errors}

Errors of the file system have a `code`:

| Code        | Meaning                                         |
| ----------- | ----------------------------------------------- |
| `ENOENT`    | The file or folder does not exist               |
| `EEXIST`    | It already exists                               |
| `EACCES`    | No permission                                   |
| `EISDIR`    | It is a folder, not a file                      |
| `ENOTEMPTY` | The folder is not empty                         |

```js title="config.js"
async function loadConfig(path) {
  try {
    return JSON.parse(await readFile(path, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return {}; // no file: use the defaults
    throw error; // anything else is a real problem
  }
}
```

Catch only the case you expect. A damaged configuration should not pass unnoticed as "does not exist".

## Building paths {#paths}

Windows separates with `\`, all the others with `/`. Do not put paths together with `+`:

```js title="paths.js"
import path from "node:path";

path.join("data", "users", "nino.json"); // data/users/nino.json, on Windows with \
path.resolve("data"); // complete path from the current folder
path.basename("/photos/tea.jpg"); // tea.jpg
path.extname("/photos/tea.jpg"); // .jpg
path.dirname("/photos/tea.jpg"); // /photos
```

`join` also tidies up: `join("data", "..", "logs")` gives `logs`. The principle is a stack:

```js title="normalise.js" runnable
function normalise(path) {
  const parts = [];
  for (const part of path.split("/")) {
    if (part === "" || part === ".") continue;
    if (part === "..") parts.pop();
    else parts.push(part);
  }
  return parts.join("/");
}

console.log(normalise("data/./users/../logs/app.txt")); // data/logs/app.txt
```

## Relative to what? {#relative}

`readFile("config.json")` does not search next to your program but in the folder from which it was **started** (`process.cwd()`). This is why a program works on your machine and not when started by a service. For files that belong to the program, start from the module itself:

```js title="beside.js"
import { join } from "node:path";

const template = join(import.meta.dirname, "templates", "mail.html");
```

## Paths from users {#traversal}

Suppose a server delivers files, and the name comes from the address:

```js
const file = join("/srv/uploads", request.params.name);
```

With the name `../../etc/passwd` this becomes `/etc/passwd`. This attack is called **path traversal**. First calculate the complete path and then check whether it lies in the permitted folder:

```js title="safe.js"
import { resolve, sep } from "node:path";

function insideFolder(folder, name) {
  const root = resolve(folder);
  const target = resolve(root, name);
  if (!target.startsWith(root + sep)) throw new Error("Not allowed");
  return target;
}
```

The separator at the end matters. Without it, `/srv/uploads-private` would also be accepted. Even better is not to use names from users at all but to assign files a random identifier yourself.

## Common mistakes {#mistakes}

:::mistake[Forgetting await when writing]
The program continues or even ends before the file is complete, and errors are lost.
:::

:::mistake[Catching every error as "file missing"]
Missing permissions or a full disk then remain undiscovered. Check `error.code`.
:::

:::mistake[Building a path with + and /]
On another system or with a superfluous slash it fails. `join` takes care of both.
:::

:::mistake[Calling rm recursively with an unchecked path]
If a variable is empty, you may delete far more than intended. Check the path first, and test with a harmless folder.
:::

## Practice {#practice}

::exercise{slug="files-normalise-path"}

::exercise{slug="files-predict-paths"}

::exercise{slug="files-fix-config"}

::exercise{slug="files-complete-read"}

::exercise{slug="files-true-statements"}

::exercise{slug="files-safe-path"}

## Check your knowledge {#check}

::knowledge-check
