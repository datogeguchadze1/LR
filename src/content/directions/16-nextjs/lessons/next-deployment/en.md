---
title: Deployment
summary: Your app runs on your own computer. This lesson shows the way to everybody else, from building and choosing a host to environment variables, checks before every release, and what to do if something goes wrong after it.
objectives:
  - Distinguish development, building and production
  - Choose a suitable way of hosting
  - Use environment variables without betraying secrets
  - Release changes safely, watch them and take them back
---

## It works on my computer {#why}

`npm run dev` is made for you: every change is visible at once, and error messages are detailed. For visitors it is unsuitable, because it is slow and tells too much. And your computer is switched off at night. **Deployment** means: turning the code into a finished, fast version and running it on a computer that is always reachable.

:::beginner
Think of a theatre. The **rehearsal** is the development: the light stays on, and everybody may interrupt. For the **performance** everything is prepared: the scenery is built, the texts are learnt, and nobody discusses on the stage. Nobody would invite the audience to a rehearsal.

Three commands correspond to these phases:

```json title="package.json"
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start"
  }
}
```

1. `npm run dev`: rehearsal. Only for you.
2. `npm run build`: building the scenery. Next.js checks and compresses the code, makes the static pages, and puts the result into the folder `.next`.
3. `npm run start`: performance. The server delivers what has been built.

Before every release, run `build` and `start` on your own computer. Many errors only show themselves here.
:::

:::deep

## What happens when building? {#under-the-hood}

Next.js compiles and shrinks the JavaScript, divides it into parts for each page, and checks the types. Then it renders every page as far as possible without a visitor, and fills the cache on the way. If the database is asked for this, it must be reachable **when building**.

At the end a table shows how each address is delivered. Look at it: if a page that you consider static is made anew at every request, a `cookies()` has probably slipped into it.

## Several servers at the same time {#instances}

If many visitors come, several copies of your app often run side by side. Then each has its own memory. A `Map` in a variable, as in the exercises of this course, is no database: every copy knows something different, and after a restart all is gone. Sessions, carts and counters belong in a real database. Cached data of such copies can also differ, unless they use a shared store.

## Old pages, new server {#skew}

During a release, people have the old version open in the browser. If they click, the old page meets the new server. Next.js recognises this and loads the page completely if necessary. The same applies to the database: if you rename a column, the old code fails immediately. So proceed in steps: first add the new one, then change the code, and remove the old one later.
:::

## Where should it run? {#where}

| Way                        | Suitable if                                            | To consider                                  |
| -------------------------- | ------------------------------------------------------ | -------------------------------------------- |
| **Platform**, e.g. Vercel  | You want to write code and not look after servers      | Costs grow with use, you depend on one provider |
| **Node.js server**         | You have a server of your own                          | Updates, HTTPS and restarts are your task    |
| **Docker container**       | Your firm already works with containers                | You have to build and store an image         |
| **Static export**          | Pure content, without login and database               | No Server Actions, cookies or proxy          |

With a platform, you connect your repository on GitHub. From then on every `git push` to the main branch releases the app. Every other branch receives a **preview** at an address of its own, which you can show to others before it becomes serious.

On a server of your own you run the same commands as above. Put a program such as nginx or Caddy in front of it that takes care of HTTPS. For Docker, `output: "standalone"` in `next.config.js` packs only what is really needed:

```dockerfile title="Dockerfile"
FROM node:24-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:24-slim
WORKDIR /app
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
USER node
CMD ["node", "server.js"]
```

## Environment variables {#env}

The address of the database is different on your computer than in production. Such values do not belong in the code but in **environment variables**. On your computer they are in `.env.local`, and in production you enter them at your host.

```jsx title="env.jsx" runnable
// app/page.jsx
import Price from "./price";

export default function Page() {
  return (
    <main>
      <p>On the server: {process.env.DATABASE_URL}</p>
      <Price />
    </main>
  );
}

// app/price.jsx
"use client";

export default function Price() {
  return (
    <p>
      In the browser: {process.env.NEXT_PUBLIC_CURRENCY}, and the database:{" "}
      {process.env.DATABASE_URL ?? "unknown"}
    </p>
  );
}

// .env.local
DATABASE_URL=postgres://localhost/shop
NEXT_PUBLIC_CURRENCY=EUR
```

Please do not display the address of a database in reality. Two rules:

- **Without a prefix** a variable is only known to the server. This is right for everything secret.
- With `NEXT_PUBLIC_` it is **written into** the JavaScript files when building. Everybody can read it. And if you change it, you have to build again.

There is one more trap. A static page is made when building, and with it the values it reads are frozen. If a value should only be read when the app is running, the component needs something that depends on the request, such as `await connection()` from `next/server`.

`.env.local` must not get into Git. Check that it is in `.gitignore`. If a key does get there, deleting it is not enough, because it remains in the history. Replace it with a new one.

## Before the release {#before}

Let a computer check what can be checked. With GitHub Actions this happens at every push:

```yaml title=".github/workflows/ci.yml"
on: push
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v6
      - uses: actions/setup-node@v6
        with: { node-version: 24, cache: npm }
      - run: npm ci
      - run: npm run lint
      - run: npm test
      - run: npm run build
```

`npm ci` installs exactly the versions from `package-lock.json`. And this list is for you:

- Does every page have a title and a description?
- Are there `error.jsx` and `not-found.jsx`?
- Do all the images use `next/image` and have an `alt`?
- Does every action check who is calling it?
- Can everything be used with the keyboard and on a small phone?

## After the release {#after}

The work is not over when the app is online:

- **Watch**: a service that records errors, such as Sentry, tells you about them before visitors do. `console.log` from the server appears in the log of your host.
- **Health check**: an address such as `/api/health` answers whether the app and its database are alive. A monitoring service asks it every minute and wakes you up if necessary.
- **Take back**: if the new version is broken, go back to the previous one **first** and look for the cause afterwards. On platforms this is one click. So release small changes, and often.
- **Back up**: practise restoring the database once, before you need it.

## Common mistakes {#mistakes}

:::mistake[next dev in production]
The development server is slow and shows internal details. In production, always `next build` and then `next start`.
:::

:::mistake[A secret with NEXT_PUBLIC_]
The prefix publishes the value. If the browser seems to need a secret key, the work belongs in a Server Action.
:::

:::mistake[Storing files on the server]
On many platforms the disk is emptied at every release. Uploaded pictures belong in a storage service such as S3 or Supabase Storage.
:::

:::mistake[Forgotten variables]
The app works locally and fails in production, because a variable was only entered at home. Check all of them at the start and break off with a clear message. You will write this yourself in the last exercise.
:::

## The end of the road, and what comes next {#next}

This was the last lesson of the course. You began with the question of how a website gets into the browser, and now you can build one that has pages, data, users and a place on the internet. The best continuation is a project of your own, small enough to be finished in two weeks, and useful to at least one person whom you know.

## Practice {#practice}

::exercise{slug="next-health-check"}

::exercise{slug="next-predict-env"}

::exercise{slug="next-fix-leaked-key"}

::exercise{slug="next-complete-release"}

::exercise{slug="next-before-release"}

::exercise{slug="next-config-check"}

## Check your knowledge {#check}

::knowledge-check
