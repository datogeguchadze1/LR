---
title: Secrets and Dependencies
summary: Two things in every project deserve mistrust, keys that could get into the wrong hands and code that you have not written yourself. This lesson shows where secrets belong, what to do when one has leaked, and how to handle packages so that they do not become a gateway.
objectives:
  - Keep secrets out of code, Git, logs and the browser
  - React correctly when a secret has become public
  - Evaluate reports about vulnerable packages
  - Reduce the risk of the supply chain
---

## Why this concerns everybody {#why}

Programs search GitHub continuously for keys that have just been uploaded. Between an accidental `git push` and the first misuse there are often only minutes, and afterwards somebody receives a bill for computing power that others have used. The second danger comes from inside: an average project consists to more than ninety percent of foreign packages. If one of them is taken over, its code runs with all the rights of your program. Both can happen to the best of teams. What matters is being prepared.

:::beginner
Think of the key to your home.

- You do not write the address on it. If you lose it, nobody should know where it fits.
- You do not photograph it and put the picture on the internet. Not even for a short time, because a photograph is enough to copy it.
- If it is stolen, you do not merely look for it. **You change the lock.**
- Your neighbour receives only the key to the letter box and not the one to the flat.

With software it is the same:

| At home                         | In the program                                        |
| ------------------------------- | ----------------------------------------------------- |
| Key                             | Password of the database, API key, token              |
| Photograph on the internet      | Key in Git, even if it is deleted in the next commit  |
| Changing the lock               | Create a new key and invalidate the old one           |
| Only the letter-box key         | A key that may do only what is necessary              |

And the packages from npm are tradespeople whom you let into your home. Most are honest. Nevertheless you look at who is ringing the bell.
:::

:::deep

## Where secrets live in large projects {#stores}

Files with `.env` are suitable for development. In production a **secret store** is better, such as that of the platform, AWS Secrets Manager or HashiCorp Vault. It records who accessed what, and exchanges keys automatically.

Best of all is having **no** lasting secret. With **OIDC** GitHub Actions proves its identity to the cloud and receives a key that is valid for only a few minutes. There is nothing left that could be stolen.

## What attackers do with packages {#attacks}

| Method             | What happens                                                                  |
| ------------------ | ----------------------------------------------------------------------------- |
| Typosquatting      | A package is called `expres` and waits for typing errors                      |
| Account takeover   | The login of a maintainer is stolen, and a new version contains foreign code  |
| Dependency confusion | A public package has the same name as an internal one                       |
| Install scripts    | Code runs during `npm install`, before you have imported anything             |
| Invented names     | An AI suggests a package that does not exist, and somebody registers the name |

## Verifying the origin {#provenance}

Packages can be published with **provenance**. npm then shows from which repository and which build a version came. `npm audit signatures` checks this. An **SBOM** (software bill of materials) lists everything that is in your program, so that after the next alarming headline you know within minutes whether you are affected.

## Scripts from foreign servers {#sri}

If you include a script from a CDN, Subresource Integrity makes sure that nobody has exchanged it:

```html
<script src="https://cdn.example/lib.js" integrity="sha384-..." crossorigin="anonymous"></script>
```

If the checksum does not match, the browser does not run the file. Even better is to deliver it yourself.
:::

## Where secrets do not belong {#where-not}

| Place                              | Why not                                                          |
| ---------------------------------- | ---------------------------------------------------------------- |
| In the code                        | Everybody with access to the repository sees it                  |
| In Git, "only for a short time"    | The history forgets nothing                                      |
| In the front end, also in `VITE_` or `NEXT_PUBLIC_` variables | Every visitor can read it              |
| In logs and error messages         | They are collected, forwarded and kept for a long time           |
| In chats, tickets and screenshots  | Nobody knows who will read them in a year                        |
| In arguments on the command line   | Visible in the list of processes and the history of the shell    |

They belong in environment variables or a secret store, separately for each environment. The key for development must not open production.

## If it has happened {#leaked}

The order is important:

1. **Invalidate** the key and create a new one. Immediately, before anything else.
2. **Check** the logs of the service for use by strangers.
3. Put the new key in the right place.
4. Only then tidy up the history, if at all. Others may long since have copied it.
5. Find the cause, so that it does not happen again.

Deleting the commit is **not** a solution. Regard everything that was public for even a second as known.

Prevention is easy: `.env` in `.gitignore` before the first commit, a search for secrets before every commit (for example `gitleaks`), and "Push protection" on GitHub.

## Keeping logs clean {#redaction}

Logs are the most frequently forgotten place. A single `console.log(request.headers)` contains the session of the user. Hide known fields before writing:

```js title="redact.js" runnable
const SENSITIVE = /password|token|secret|authorization|cookie/i;

function redact(data) {
  return Object.fromEntries(
    Object.entries(data).map(([key, value]) => [key, SENSITIVE.test(key) ? "[hidden]" : value]),
  );
}

const entry = redact({ user: "ana", password: "tea123", accessToken: "abc" });
console.log(entry.user, entry.password, entry.accessToken); // ana [hidden] [hidden]
```

## Evaluating vulnerabilities {#audit}

`npm audit` compares your packages with a database of known gaps. The number of reports is often frightening, but not each one concerns you. Ask:

1. **Does the package run in production**, or only during development? A gap in a testing tool usually weighs less.
2. **Do I use the affected part at all?**
3. **Can foreign input reach it?**
4. Is there a corrected version, and is it a small or a large step?

Never run `npm audit fix --force` unread. It also installs major versions and may break more than it repairs.

## Handling packages with care {#dependencies}

- **Fewer** packages mean fewer risks. Can the language do it by itself?
- Look before installing: spelling, number of downloads, last version, repository.
- Keep the lock file in Git and use `npm ci` in automated processes. Then nothing changes unnoticed.
- Let a tool such as **Dependabot** or **Renovate** suggest updates, and let your tests check them.
- Do not adopt brand-new versions at once. Many malicious ones are discovered within days. Renovate and newer package managers can be given a **minimum age**.
- Switch off install scripts where you do not need them (`ignore-scripts`).

## Common mistakes {#mistakes}

:::mistake[Deleting the key in the next commit and carrying on]
It is in the history and probably already copied. Only a new key helps.
:::

:::mistake[One key for everything]
If it leaks, everything is open. Use one per service and environment, each with as few rights as possible.
:::

:::mistake[Never updating, because it works]
Known gaps are exploited automatically. Regular small steps are easier than a large one after two years.
:::

:::mistake[Installing a package because an AI or a forum named it]
Check whether it exists, who maintains it and whether the name is spelled correctly.
:::

## Practice {#practice}

::exercise{slug="secrets-redact-logs"}

::exercise{slug="secrets-predict-history"}

::exercise{slug="secrets-fix-client-config"}

::exercise{slug="secrets-complete-files"}

::exercise{slug="secrets-leaked-key"}

::exercise{slug="dependencies-triage"}

## Check your knowledge {#check}

::knowledge-check
