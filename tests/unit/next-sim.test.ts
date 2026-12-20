// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { isNextApp, splitFiles } from "@/features/runner/next-app";
import { matcherToRegExp } from "@/features/runner/next-sim";
import { runReact } from "../support/react";

/** Runs one test in the simulated app and returns why it failed, if it did. */
async function inApp(code: string, test: string): Promise<string | undefined> {
  const result = await runReact(code, [{ id: "t", name: "t", kind: "unit", code: test }]);
  return result.error?.message ?? result.tests?.[0].message;
}

const LAYOUT = `// app/layout.jsx
import Link from "next/link";
export const metadata = { title: { default: "Shop", template: "%s | Shop" } };
export default function Layout({ children }) {
  return <html lang="en"><body><nav><Link href="/">Home</Link> <Link href="/tea">Tea</Link></nav>{children}</body></html>;
}
`;

describe("splitting files", () => {
  it("finds paths, contents and lines", () => {
    const code = "// app/page.jsx\nexport default 1;\n// .env\nKEY=1\n// app/[id]/(x)/route.js\n";
    expect(isNextApp(code)).toBe(true);
    expect(splitFiles(code).map((f) => [f.path, f.line])).toEqual([
      ["app/page.jsx", 1],
      [".env", 3],
      ["app/[id]/(x)/route.js", 5],
    ]);
    expect(isNextApp("// a comment\nfunction App() {}")).toBe(false);
  });
});

describe("matcherToRegExp", () => {
  it.each([
    ["/about/:path*", "/about", true],
    ["/about/:path*", "/about/a/b", true],
    ["/about/:path", "/about/a/b", false],
    ["/((?!api|login).*)", "/login", false],
    ["/((?!api|login).*)", "/account", true],
  ])("%s and %s: %s", (source, path, expected) => {
    expect(matcherToRegExp(source).test(path)).toBe(expected);
  });
});

describe("simulated Next.js", () => {
  it("renders nested routes, dynamic segments, metadata and links", async () => {
    const code = `${LAYOUT}
// app/page.jsx
export default function Home() { return <h1>Home</h1>; }
// app/(shop)/[product]/page.jsx
import { notFound } from "next/navigation";
import { find } from "@/lib/products";
export async function generateMetadata({ params }) { return { title: (await params).product }; }
export default async function Product({ params, searchParams }) {
  const { product } = await params;
  const { size = "small" } = await searchParams;
  if (!find(product)) notFound();
  return <h1>{product} {size}</h1>;
}
// app/help/page.jsx
export default function Help() { return <h1>Help</h1>; }
// app/not-found.jsx
export default function NotFound() { return <h1>Nothing here</h1>; }
// lib/products.js
const all = ["tea", "cake"];
export function find(name) { return all.includes(name); }`;
    expect(
      await inApp(
        code,
        `expect(await app.visit("/")).toBe(200);
         expect(screen.getByRole("heading").textContent).toBe("Home");
         expect(document.title).toBe("Shop");
         await userEvent.click(screen.getByRole("link", { name: "Tea" }));
         expect(await screen.findByRole("heading", { name: "tea small" })).toBeTruthy();
         await waitFor(() => expect(document.title).toBe("tea | Shop"));
         expect(app.path).toBe("/tea");
         await app.visit("/cake?size=big");
         expect(screen.getByRole("heading").textContent).toBe("cake big");
         await app.visit("/help");
         expect(screen.getByRole("heading").textContent).toBe("Help");
         expect(await app.visit("/lemon")).toBe(404);
         expect(screen.getByRole("heading").textContent).toBe("Nothing here");
         expect(await app.visit("/a/b")).toBe(404);
         expect(logs.filter((l) => l.level === "error").map((l) => l.text)).toEqual([]);`,
      ),
    ).toBeUndefined();
  });

  it("keeps the state of a layout when a link is followed, but not on a full load", async () => {
    const code = `// app/layout.jsx
import Counter from "./counter";
import Link from "next/link";
export default function Layout({ children }) { return <html><body><Counter /><Link href="/a">a</Link><a href="/b">b</a>{children}</body></html>; }
// app/counter.jsx
"use client";
import { useState } from "react";
import { usePathname } from "next/navigation";
export default function Counter() { const [n, setN] = useState(0); return <button onClick={() => setN(n + 1)}>{n} {usePathname()}</button>; }
// app/page.jsx
export default function Page() { return <p>home</p>; }
// app/a/page.jsx
export default function Page() { return <p>page a</p>; }
// app/b/page.jsx
export default function Page() { return <p>page b</p>; }`;
    expect(
      await inApp(
        code,
        `await app.visit("/");
         await userEvent.click(screen.getByRole("button"));
         await userEvent.click(screen.getByText("a"));
         await screen.findByText("page a");
         expect(screen.getByRole("button").textContent).toBe("1 /a");
         await userEvent.click(screen.getByText("b"));
         await screen.findByText("page b");
         expect(screen.getByRole("button").textContent).toBe("0 /b");`,
      ),
    ).toBeUndefined();
  });

  it.each([
    [
      "hooks in Server Components",
      `// app/page.jsx\nimport { useState } from "react";\nexport default function Page() { const [n] = useState(0); return <p>{n}</p>; }`,
      "use client",
    ],
    [
      "event handlers in Server Components",
      `// app/page.jsx\nexport default function Page() { return <button onClick={() => {}}>x</button>; }`,
      "Event handlers cannot be passed",
    ],
    [
      "functions as props",
      `// app/page.jsx\nimport B from "./b";\nexport default function Page() { return <B format={(x) => x} />; }\n// app/b.jsx\n"use client";\nexport default function B() { return null; }`,
      "Functions cannot be passed directly",
    ],
    [
      "class instances as props",
      `// app/page.jsx\nimport B from "./b";\nclass Money {}\nexport default function Page() { return <B price={new Money()} />; }\n// app/b.jsx\n"use client";\nexport default function B() { return null; }`,
      "Only plain objects",
    ],
    [
      "server-only code in the client",
      `// app/page.jsx\nimport B from "./b";\nexport default function Page() { return <B />; }\n// app/b.jsx\n"use client";\nimport { key } from "@/lib/secret";\nexport default function B() { return key; }\n// lib/secret.js\nimport "server-only";\nexport const key = 1;`,
      "cannot be imported from a Client Component",
    ],
    [
      "setting cookies while rendering",
      `// app/page.jsx\nimport { cookies } from "next/headers";\nexport default async function Page() { (await cookies()).set("a", "1"); return null; }`,
      "only be modified in a Server Action",
    ],
    [
      "unknown files",
      `// app/page.jsx\nimport x from "./x";\nexport default function Page() { return x; }`,
      "Can't resolve './x'",
    ],
    [
      "a late directive",
      `// app/page.jsx\nimport { useState } from "react";\n"use client";\nexport default function Page() { useState(); return null; }`,
      "must be the first line",
    ],
    [
      "a root layout without html",
      `// app/layout.jsx\nexport default function L({ children }) { return <div>{children}</div>; }\n// app/page.jsx\nexport default function Page() { return null; }`,
      "Missing <html>",
    ],
  ])("explains %s", async (_name, code, message) => {
    const failure = await inApp(code, `await app.visit("/");`).catch((error: Error) => error.message);
    expect(failure).toContain(message);
  });

  it("passes on elements and actions that lie deeper in the props", async () => {
    const code = `// app/page.jsx
import Tabs from "./tabs";
async function Content() { return <p>from the server</p>; }
export default function Page() {
  async function save() { "use server"; console.log("saved"); }
  return <Tabs tabs={[{ title: "a", content: <Content />, save }]} at={new Date(0)} />;
}
// app/tabs.jsx
"use client";
export default function Tabs({ tabs, at }) { return tabs.map((t) => <div key={t.title}>{t.content}<button onClick={() => t.save()}>{at.getTime()}</button></div>); }`;
    expect(
      await inApp(
        code,
        `await app.visit("/");
         expect(screen.getByText("from the server")).toBeTruthy();
         await userEvent.click(screen.getByRole("button", { name: "0" }));
         await waitFor(() => expect(logs.some((l) => l.text === "[server] saved")).toBe(true));`,
      ),
    ).toBeUndefined();
  });

  it("streams Suspense boundaries and loading files, and shows errors with retry", async () => {
    const code = `${LAYOUT}
// app/page.jsx
import { Suspense } from "react";
async function Slow() { await new Promise((r) => setTimeout(r, 50)); return <p>slow part</p>; }
export default function Page() { return <><h1>Fast</h1><Suspense fallback={<p>wait</p>}><Slow /></Suspense></>; }
// app/tea/loading.jsx
export default function Loading() { return <p>brewing</p>; }
// app/tea/page.jsx
let tries = 0;
export default async function Tea() {
  await new Promise((r) => setTimeout(r, 50));
  if (++tries === 1) throw new Error("spilled");
  return <p>tea is ready</p>;
}
// app/tea/error.jsx
"use client";
export default function ErrorPage({ error, retry }) { return <><p role="alert">{error.message}</p><button onClick={() => retry()}>again</button></>; }`;
    expect(
      await inApp(
        code,
        `await app.visit("/");
         expect(screen.getByText("wait")).toBeTruthy();
         expect(await screen.findByText("slow part")).toBeTruthy();
         expect(screen.queryByText("wait")).toBe(null);
         await userEvent.click(screen.getByRole("link", { name: "Tea" }));
         expect(await screen.findByText("brewing")).toBeTruthy();
         expect((await screen.findByRole("alert")).textContent).toBe("spilled");
         await userEvent.click(screen.getByRole("button", { name: "again" }));
         expect(await screen.findByText("tea is ready")).toBeTruthy();`,
      ),
    ).toBeUndefined();
  });

  it("runs Server Actions: forms, bind, state, redirect, cookies and refresh", async () => {
    const code = `// app/page.jsx
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { notes } from "@/lib/db";
import { remove, login } from "./actions";
import Form from "./form";
export default async function Page() {
  async function add(formData) { "use server"; notes.push(formData.get("text")); refresh(); }
  const user = (await cookies()).get("user")?.value ?? "nobody";
  return <main><h1>{user}</h1>
    <form action={add}><input name="text" aria-label="Text" /><button>Add</button></form>
    <ul>{notes.map((n, i) => <li key={n}>{n}<form action={remove.bind(null, i)}><button>Remove {n}</button></form></li>)}</ul>
    <Form login={login} /></main>;
}
// app/actions.js
"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { notes } from "@/lib/db";
export async function remove(index) { notes.splice(index, 1); revalidatePath("/"); }
export async function login(previous, formData) {
  const name = formData.get("name");
  if (!name) return { error: "Name missing", tries: previous.tries + 1 };
  (await cookies()).set("user", name, { httpOnly: true });
  redirect("/done");
}
// app/form.jsx
"use client";
import { useActionState } from "react";
export default function Form({ login }) {
  const [state, action, pending] = useActionState(login, { tries: 0 });
  return <form action={action}><input name="name" aria-label="Name" /><button disabled={pending}>Log in</button>{state.error && <p role="alert">{state.error} {state.tries}</p>}</form>;
}
// app/done/page.jsx
import { cookies } from "next/headers";
export default async function Done() { return <h1>Hi {(await cookies()).get("user").value}</h1>; }
// lib/db.js
export const notes = ["one"];`;
    expect(
      await inApp(
        code,
        `const user = userEvent.setup();
         await app.visit("/");
         await user.type(screen.getByLabelText("Text"), "two");
         await user.click(screen.getByRole("button", { name: "Add" }));
         expect(await screen.findByText("two")).toBeTruthy();
         await user.click(screen.getByRole("button", { name: "Remove one" }));
         await waitFor(() => expect(screen.queryByText("one")).toBe(null));
         await user.click(screen.getByRole("button", { name: "Log in" }));
         expect((await screen.findByRole("alert")).textContent).toBe("Name missing 1");
         await user.type(screen.getByLabelText("Name"), "Ana");
         await user.click(screen.getByRole("button", { name: "Log in" }));
         expect(await screen.findByRole("heading", { name: "Hi Ana" })).toBeTruthy();
         expect(app.path).toBe("/done");
         expect(await app.action("app/actions.js", "login", { tries: 4 }, new FormData())).toEqual({ error: "Name missing", tries: 5 });
         expect(() => app.action("lib/db.js", "notes")).toThrow("no Server Action");
         expect(app.cookies.get("user").httpOnly).toBe(true);`,
      ),
    ).toBeUndefined();
  });

  it("answers requests with Route Handlers", async () => {
    const code = `// app/api/notes/[id]/route.js
import { NextResponse } from "next/server";
export async function GET(request, { params }) {
  const { id } = await params;
  return Response.json({ id, q: request.nextUrl.searchParams.get("q"), token: request.headers.get("authorization") });
}
export async function POST(request) {
  const body = await request.json();
  const response = NextResponse.json(body, { status: 201 });
  response.cookies.set("last", body.text);
  return response;
}
export async function DELETE() { throw new Error("broken"); }`;
    expect(
      await inApp(
        code,
        `const found = await app.request("/api/notes/7?q=a", { headers: { authorization: "x" } });
         expect(await found.json()).toEqual({ id: "7", q: "a", token: "x" });
         const created = await app.request("/api/notes/7", { method: "POST", body: { text: "hi" } });
         expect(created.status).toBe(201);
         expect(await created.json()).toEqual({ text: "hi" });
         expect(app.cookies.get("last").value).toBe("hi");
         const put = await app.request("/api/notes/7", { method: "PUT" });
         expect([put.status, put.headers.get("allow")]).toEqual([405, "GET, POST, DELETE"]);
         expect((await app.request("/api/notes/7", { method: "DELETE" })).status).toBe(500);
         expect((await app.request("/api/other")).status).toBe(404);`,
      ),
    ).toBeUndefined();
  });

  it("caches with use cache, lifetimes and tags", async () => {
    const code = `// app/page.jsx
import { cacheLife, cacheTag, updateTag, revalidateTag } from "next/cache";
const db = { calls: 0 };
async function getPrice(id) { "use cache"; cacheLife("hours"); cacheTag("prices", "price-" + id); db.calls++; return db.calls; }
export default async function Page({ searchParams }) {
  const { id = "a" } = await searchParams;
  async function now() { "use server"; updateTag("price-a"); }
  async function later() { "use server"; revalidateTag("prices", "max"); }
  return <><p>{await getPrice(id)}</p><form action={now}><button>now</button></form><form action={later}><button>later</button></form></>;
}`;
    expect(
      await inApp(
        code,
        `const price = async (path = "/") => { await app.visit(path); return screen.getByRole("paragraph").textContent; };
         expect(await price()).toBe("1");
         expect(await price()).toBe("1");
         expect(await price("/?id=b")).toBe("2");
         app.advance(3601);
         expect(await price()).toBe("1");
         expect(await price()).toBe("3");
         app.advance(90000);
         expect(await price()).toBe("4");
         await userEvent.click(screen.getByRole("button", { name: "now" }));
         await waitFor(() => expect(screen.getByRole("paragraph").textContent).toBe("5"));
         await userEvent.click(screen.getByRole("button", { name: "later" }));
         expect(await price()).toBe("5");
         expect(await price()).toBe("6");`,
      ),
    ).toBeUndefined();
  });

  it("renders the static shell and names what blocks it", async () => {
    const page = (inside: string) => `// app/page.jsx
import { Suspense } from "react";
import { cookies } from "next/headers";
async function User() { return <p>{(await cookies()).get("user")?.value ?? "guest"}</p>; }
async function Posts() { "use cache"; await new Promise((r) => setTimeout(r, 20)); return <p>posts</p>; }
export default function Page() { return <><h1>Title</h1><Posts />${inside}</>; }`;
    expect(
      await inApp(
        page("<Suspense fallback={<i>loading</i>}><User /></Suspense>"),
        `await app.shell("/");
         expect(screen.getByRole("heading").textContent).toBe("Title");
         expect(screen.getByText("posts")).toBeTruthy();
         expect(screen.getByText("loading")).toBeTruthy();
         await app.visit("/");
         expect(await screen.findByText("guest")).toBeTruthy();`,
      ),
    ).toBeUndefined();
    expect(await inApp(page("<User />"), `await app.shell("/");`)).toContain(
      "outside of <Suspense> (cookies())",
    );
  });

  it("runs the proxy before pages and requests", async () => {
    const code = `// proxy.js
import { NextResponse } from "next/server";
export function proxy(request) {
  if (!request.cookies.has("session")) return NextResponse.redirect(new URL("/login?from=" + request.nextUrl.pathname, request.url));
  const headers = new Headers(request.headers);
  headers.set("x-user", request.cookies.get("session").value);
  return NextResponse.next({ request: { headers } });
}
export const config = { matcher: ["/account/:path*"] };
// app/account/page.jsx
import { headers } from "next/headers";
export default async function Account() { return <h1>{(await headers()).get("x-user")}</h1>; }
// app/login/page.jsx
export default async function Login({ searchParams }) { return <h1>Login {(await searchParams).from}</h1>; }`;
    expect(
      await inApp(
        code,
        `await app.visit("/account");
         expect(app.path).toBe("/login?from=/account");
         app.cookies.set("session", "ana");
         await app.visit("/account");
         expect(screen.getByRole("heading").textContent).toBe("ana");`,
      ),
    ).toBeUndefined();
  });

  it("separates the two environments", async () => {
    const code = `// app/page.jsx
import { where } from "@/lib/where";
import Client from "./client";
export default function Page() { console.log("page"); return <><p>{where()}</p><Client /></>; }
// app/client.jsx
"use client";
import { where } from "@/lib/where";
export default function Client() { return <b>{where()}</b>; }
// lib/where.js
export function where() { return typeof window + " " + String(process.env.SECRET) + " " + process.env.NEXT_PUBLIC_NAME; }
// .env
SECRET=abc
NEXT_PUBLIC_NAME="shop"`;
    expect(
      await inApp(
        code,
        `await app.visit("/");
         expect(screen.getByRole("paragraph").textContent).toBe("undefined abc shop");
         expect(document.querySelector("b").textContent).toBe("object undefined shop");
         expect(logs[0].text).toBe("[server] page");`,
      ),
    ).toBeUndefined();
  });

  it("shows the app with an address bar in the preview", async () => {
    const result = await runReact(
      `// app/page.jsx\nexport default function Page() { return <h1>Hello</h1>; }`,
      [],
      "preview",
    );
    expect(result.hasApp).toBe(true);
    await vi.waitFor(() => expect(document.querySelector("h1")?.textContent).toBe("Hello"));
    expect(document.querySelector("input")?.value).toBe("/");
  });

  it("explains a missing file line", async () => {
    expect(await inApp(`function Page() {}`, `await app.visit("/");`)).toContain("// app/page.jsx");
  });
});
