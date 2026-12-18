---
title: Process and Configuration
summary: The same program should run on your laptop, in a test and on the server, with different addresses and secrets. This lesson shows environment variables, arguments and exit codes, and how a server ends without leaving anyone in the middle of a request.
objectives:
  - Read settings from environment variables and check them
  - Process arguments on the command line
  - Use exit codes and the output channels correctly
  - End a program cleanly
---

## Why configuration does not belong in the code {#why}

On your computer the database is called `localhost`, and on the server it is something else. If the address is in the code, you have to change the program for each place, and sooner or later the test database is in production. Even worse, if the password is in the code, everybody who can see the repository knows it. The solution is simple: the program stays the same everywhere, and the differences come from outside.

:::beginner
Imagine a cook who works in different restaurants. Their skill stays the same. But in each kitchen there is a note on the door: "Oven 2 is broken, today 40 guests." The cook reads the note and adapts.

This note is the **environment**. It consists of names and texts, and Node.js shows it in `process.env`:

```js title="server.js"
const port = Number(process.env.PORT ?? 3000);
console.log(`Listening on port ${port}`);
```

You write the note when starting the program, or put it in a file:

```text title=".env"
PORT=8080
DATABASE_URL=postgres://localhost/tea
```

```bash
node --env-file=.env server.js
```

The file `.env` usually contains secrets. It therefore belongs in `.gitignore`, never in Git. So that others know what is needed, put a `.env.example` with invented values in Git.
:::

:::deep

## What happens with errors that nobody catches {#uncaught}

An exception that nobody catches, or a rejected promise without `catch`, ends the process with code 1. That is right. Afterwards the state of the program is unknown. `process.on("uncaughtException", ...)` is there to write a last message, **not** to carry on. Let a supervisor such as Docker, systemd or Kubernetes restart the program.

## exit or exitCode {#exit}

`process.exit()` ends immediately. Output that has not yet been written may be lost. It is better to set `process.exitCode = 1` and let the program come to an end by itself. Node.js ends as soon as there are no more open connections, timers or tasks. If it does not end, something is still open.

## Child processes {#child}

With `node:child_process` you start other programs. Use `execFile` or `spawn` with a list of arguments. `exec` passes a text to the shell, and if it contains input from a user such as `; rm -rf /`, that is executed as well:

```js
execFile("convert", [userFile, "out.png"]); // safe: one argument remains one argument
exec(`convert ${userFile} out.png`); // dangerous
```
:::

## Environment variables {#env}

Three properties are often forgotten:

1. **Everything is text.** `PORT=3000` arrives as `"3000"` and `DEBUG=false` as `"false"`, which counts as true in a condition.
2. **What is missing is `undefined`**, and nobody reports it.
3. **Typing errors go unnoticed.** `process.env.DATABSE_URL` is simply `undefined`.

Therefore read all the settings **once**, at the beginning, and check them:

```js title="config.js" runnable
function readConfig(env) {
  const errors = [];

  const port = Number(env.PORT ?? 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) errors.push("PORT is not a valid port");
  if (!env.DATABASE_URL) errors.push("DATABASE_URL is missing");

  if (errors.length > 0) throw new Error(errors.join("; "));
  return { port, databaseUrl: env.DATABASE_URL, debug: env.DEBUG === "true" };
}

console.log(readConfig({ DATABASE_URL: "postgres://db" }).port); // 3000

try {
  readConfig({ PORT: "abc" });
} catch (error) {
  console.log(error.message); // PORT is not a valid port; DATABASE_URL is missing
}
```

If something is missing, the program does not start at all, with a clear message. That is far better than a mysterious error at three in the morning. The rest of the program uses only the checked object and never `process.env`.

## Arguments {#arguments}

What stands after the file name ends up in `process.argv`, beginning with the third entry:

```bash
node import.js data.csv --limit 10 --dry-run
```

```js title="import.js"
import { parseArgs } from "node:util";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    limit: { type: "string", default: "100" },
    "dry-run": { type: "boolean", default: false },
  },
});

console.log(positionals[0], Number(values.limit), values["dry-run"]); // data.csv 10 true
```

| Suitable for            | Environment variables                | Arguments                        |
| ----------------------- | ------------------------------------ | -------------------------------- |
| Secrets                 | Yes                                  | No, other users can see them     |
| Depends on the place    | Yes                                  |                                  |
| Differs for each call   |                                      | Yes                              |

## Exit codes and output {#exit-codes}

When a program ends, it leaves behind a number. **0** means success, and everything else an error. Scripts and automated tests rely on this number only, and not on your message.

```js
if (failed > 0) {
  console.error(`${failed} rows could not be imported`);
  process.exitCode = 1;
}
```

There are two output channels. `console.log` writes to **stdout**, for results. `console.error` writes to **stderr**, for messages. So somebody can save the results with `node import.js > result.txt` and still see the errors.

## Ending cleanly {#shutdown}

When a server is updated, the system sends a signal: `SIGTERM` (please stop) or `SIGINT` when you press `Ctrl` + `C`. After some seconds `SIGKILL` follows, which cannot be handled. In between you have time to tidy up:

```js title="shutdown.js"
async function shutdown(signal) {
  console.error(`${signal} received, shutting down`);
  server.close(); // accept no new requests, finish the current ones
  await database.end();
}

process.once("SIGTERM", shutdown);
process.once("SIGINT", shutdown);
```

Without this code, everyone who was in the middle of a request at the moment of the update receives an error.

## Common mistakes {#mistakes}

:::mistake[if (process.env.DEBUG)]
With `DEBUG=false` this is true, because `"false"` is a text that is not empty. Compare with `=== "true"`.
:::

:::mistake[Reading process.env everywhere]
Then nobody knows which variables there are, and errors appear only late. Read them in one place.
:::

:::mistake[Writing all of process.env to the log]
Every secret is then in the log as well. Log only individual, harmless values.
:::

:::mistake[process.exit() directly after an output]
The last lines may be missing. Set `process.exitCode` and let the program end.
:::

## Practice {#practice}

::exercise{slug="process-read-config"}

::exercise{slug="process-predict-env"}

::exercise{slug="process-fix-debug"}

::exercise{slug="process-complete-start"}

::exercise{slug="process-what-goes-where"}

::exercise{slug="process-graceful-stop"}

## Check your knowledge {#check}

::knowledge-check
