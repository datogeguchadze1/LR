import * as React from "react";
import * as ReactDOM from "react-dom";
import * as jsxRuntime from "react/jsx-runtime";

/**
 * A small simulation of the Next.js App Router for exercises. It is bundled into
 * the sandbox kit (scripts/react-kit.mjs) and runs entirely in one browser frame:
 * there is no Node.js and no real network between "server" and "client".
 *
 * What it keeps apart, because the lessons depend on it:
 * - every file has one instance in the server's module graph and one in the client's;
 * - Server Components are rendered first; Client Components receive only props that
 *   could be sent over a network;
 * - cookies, cache and time belong to the simulated server.
 *
 * The behaviour follows node_modules/next/dist/docs. Not covered: parallel and
 * intercepting routes, prefetching, HTML streaming and hydration.
 */

type Props = Record<string, unknown>;
type Exports = Record<string, unknown>;
type AnyFunction = (...args: unknown[]) => unknown;
type Env = "server" | "client";
type Log = Record<"log" | "info" | "warn" | "error" | "debug", (...args: unknown[]) => void>;

export type AppDefinition = {
  env: Record<string, string>;
  modules: Record<string, { directive: string; run: (scope: Props) => Exports }>;
};

type Testing = {
  render: (node: React.ReactNode) => unknown;
  act: (callback: () => Promise<void>) => Promise<void>;
};

type CookieOptions = { maxAge?: number; expires?: Date | number; [option: string]: unknown };
type Cookie = { name: string; value: string } & CookieOptions;

type Context = {
  phase: "render" | "action" | "route" | "proxy";
  url: URL;
  headers: Headers;
  status: number;
  /** Set while only the static shell is rendered. */
  prerender: boolean;
  blockedBy: Set<string>;
  refresh: boolean;
};

type Route = {
  dir: string;
  params: Record<string, string | string[]>;
  chain: string[];
  kind: "page" | "route";
};

type CacheEntry = {
  value: Promise<unknown>;
  tags: Set<string>;
  paths: Set<string>;
  time: number;
  life: { stale: number; revalidate: number; expire: number };
  expired: boolean;
  stale: boolean;
};

const ORIGIN = "http://localhost:3000";
const MAX_REDIRECTS = 10;
const METHODS = ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"];

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const PROFILES: Record<string, CacheEntry["life"]> = {
  default: { stale: 5 * MINUTE, revalidate: 15 * MINUTE, expire: Infinity },
  seconds: { stale: 30, revalidate: 1, expire: MINUTE },
  minutes: { stale: 5 * MINUTE, revalidate: MINUTE, expire: HOUR },
  hours: { stale: 5 * MINUTE, revalidate: HOUR, expire: DAY },
  days: { stale: 5 * MINUTE, revalidate: DAY, expire: 7 * DAY },
  weeks: { stale: 5 * MINUTE, revalidate: 7 * DAY, expire: 30 * DAY },
  max: { stale: 5 * MINUTE, revalidate: 30 * DAY, expire: 365 * DAY },
};

const CLIENT_ONLY = [
  "useState",
  "useReducer",
  "useEffect",
  "useLayoutEffect",
  "useInsertionEffect",
  "useEffectEvent",
  "useRef",
  "useContext",
  "createContext",
  "useTransition",
  "useDeferredValue",
  "useOptimistic",
  "useActionState",
  "useSyncExternalStore",
  "useImperativeHandle",
  "Component",
  "PureComponent",
];

class NavigationSignal extends Error {
  constructor(
    readonly kind: "redirect" | "not-found",
    readonly path = "",
    readonly status = 404,
  ) {
    super(kind === "redirect" ? `NEXT_REDIRECT;${path}` : "NEXT_HTTP_ERROR_FALLBACK;404");
  }
}

const { createElement: h, Fragment, Suspense } = React;
const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const never = new Promise<never>(() => {});

const omit = <T extends object>(value: T, ...keys: string[]): T =>
  Object.fromEntries(Object.entries(value).filter(([key]) => !keys.includes(key))) as T;

type Tracked<T> = Promise<T> & { status?: string; value?: T; reason?: unknown };

/** React reads these fields, so a finished promise does not suspend once more. */
function track<T>(promise: Promise<T>): Tracked<T> {
  const tracked = promise as Tracked<T>;
  if (tracked.status) return tracked;
  tracked.status = "pending";
  tracked.then(
    (value) => {
      tracked.status = "fulfilled";
      tracked.value = value;
    },
    (reason: unknown) => {
      tracked.status = "rejected";
      tracked.reason = reason;
    },
  );
  return tracked;
}

function Stream({ promise }: { promise: Promise<React.ReactNode> }) {
  return React.use(promise);
}

function Throw({ error }: { error: unknown }): React.ReactNode {
  throw error;
}

type BoundaryProps = {
  error?: React.ComponentType<{ error: unknown; retry: () => void }>;
  notFound?: React.ReactNode;
  retry: () => void;
  children?: React.ReactNode;
};

class Boundary extends React.Component<BoundaryProps, { error: unknown; failed: boolean }> {
  state = { error: null as unknown, failed: false };
  static getDerivedStateFromError(error: unknown) {
    return { error, failed: true };
  }
  componentDidUpdate(previous: BoundaryProps) {
    // New content has arrived from the server, for example after retry().
    if (this.state.failed && previous.children !== this.props.children)
      this.setState({ error: null, failed: false });
  }
  render() {
    if (!this.state.failed) return this.props.children;
    const { error } = this.state;
    const missing = error instanceof NavigationSignal && error.kind === "not-found";
    if (missing && this.props.notFound !== undefined) return this.props.notFound;
    if (missing || !this.props.error) throw error;
    return h(this.props.error, { error, retry: this.props.retry });
  }
}

// ---- Requests and responses --------------------------------------------------

function parseCookies(header: string | null): Map<string, string> {
  const pairs = (header ?? "").split(/;\s*/).filter(Boolean);
  return new Map(
    pairs.map((pair) => {
      const at = pair.indexOf("=");
      return [pair.slice(0, at), decodeURIComponent(pair.slice(at + 1))];
    }),
  );
}

class NextURL extends URL {
  clone() {
    return new NextURL(this.href);
  }
}

export class NextRequest extends Request {
  readonly nextUrl: NextURL;
  readonly cookies: {
    get: (name: string) => { name: string; value: string } | undefined;
    getAll: () => { name: string; value: string }[];
    has: (name: string) => boolean;
  };
  constructor(input: string | URL, init: RequestInit = {}) {
    super(input, init);
    this.nextUrl = new NextURL(String(input));
    // Browsers drop the Cookie header of a Request, so the headers are kept separately.
    const headers = new Headers(init.headers);
    this.headers.forEach((value, name) => headers.set(name, value));
    Object.defineProperty(this, "headers", { value: headers });
    const all = parseCookies(headers.get("cookie"));
    this.cookies = {
      get: (name) => (all.has(name) ? { name, value: all.get(name)! } : undefined),
      getAll: () => [...all].map(([name, value]) => ({ name, value })),
      has: (name) => all.has(name),
    };
  }
}

type CookieSetter = (cookie: string | Cookie, value?: string, options?: CookieOptions) => void;

const toCookie = (cookie: string | Cookie, value = "", options: CookieOptions = {}): Cookie =>
  typeof cookie === "string" ? { ...options, name: cookie, value: String(value) } : cookie;

export class NextResponse extends Response {
  readonly outgoing: Cookie[] = [];
  next?: { headers?: Headers };
  rewrite?: string;

  get cookies(): {
    set: CookieSetter;
    get: (name: string) => Cookie | undefined;
    delete: (name: string) => void;
  } {
    return {
      set: (cookie, value, options) => void this.outgoing.push(toCookie(cookie, value, options)),
      get: (name) => this.outgoing.findLast((c) => c.name === name),
      delete: (name) => void this.outgoing.push({ name, value: "", maxAge: 0 }),
    };
  }
  static override json(body: unknown, init: ResponseInit = {}): NextResponse {
    const headers = new Headers(init.headers);
    if (!headers.has("content-type")) headers.set("content-type", "application/json");
    return new NextResponse(JSON.stringify(body), { ...init, headers });
  }
  static override redirect(url: string | URL, init: number | ResponseInit = 307): NextResponse {
    const status = typeof init === "number" ? init : (init.status ?? 307);
    return new NextResponse(null, { status, headers: { location: String(new URL(url)) } });
  }
  static next(init: { request?: { headers?: Headers } } = {}): NextResponse {
    const response = new NextResponse(null);
    response.next = { headers: init.request?.headers };
    return response;
  }
  static rewriteTo(url: string | URL): NextResponse {
    const response = new NextResponse(null);
    response.rewrite = String(new URL(url));
    return response;
  }
}
// `rewrite` is also the name of the field above, so the static method is attached here.
(NextResponse as unknown as Props).rewrite = (url: string | URL) => NextResponse.rewriteTo(url);

/** The part of path-to-regexp that matchers commonly use. */
export function matcherToRegExp(source: string): RegExp {
  let pattern = "";
  for (let i = 0; i < source.length;) {
    const param = /^\/:\w+([*+?]?)/.exec(source.slice(i));
    if (param) {
      pattern += { "": "/[^/]+", "?": "(?:/[^/]+)?", "*": "(?:/.+)?", "+": "/.+" }[param[1]];
      i += param[0].length;
    } else if (source[i] === "(") {
      let depth = 0;
      let end = i;
      do {
        if (source[end] === "(") depth++;
        if (source[end] === ")") depth--;
        end++;
      } while (depth > 0 && end < source.length);
      pattern += source.slice(i, end);
      i = end;
    } else pattern += source[i++].replace(/[.*+?^${}|[\]\\]/g, "\\$&");
  }
  return new RegExp(`^${pattern}/?$`);
}

// ---- The application ----------------------------------------------------------

const withoutExtension = (path: string) => path.replace(/\.jsx?$/, "");

type Snapshot = {
  tree: React.ReactNode;
  url: URL;
  params: Route["params"];
  /** Changes with every full page load: the old page, with its state, is thrown away. */
  load: number;
  status: number;
  error?: unknown;
};

const RouterContext = React.createContext<{ snapshot: Snapshot; router: Props } | null>(null);

function useRouterContext(hook: string) {
  const context = React.useContext(RouterContext);
  if (!context) throw new Error(`${hook} can only be used inside a page.`);
  return context;
}

export function createApp(definition: AppDefinition, log: Log, testing?: Testing) {
  const files = new Map(Object.keys(definition.modules).map((path) => [withoutExtension(path), path]));
  const instances = new Map<string, Exports>();
  const clientValues = new WeakSet<object>();
  const actions = new WeakSet<object>();
  const callers = new WeakMap<object, AnyFunction>();
  const jar = new Map<string, Cookie & { until: number }>();
  const cache = new Map<string, CacheEntry>();
  const pendingCache = new Set<Promise<unknown>>();
  const streams = new Set<Promise<unknown>>();
  /** Elements that are ready for the client, such as a page on its way through a layout. */
  const finished = new WeakSet<object>();
  const history: string[] = [];
  let requestMemo = new Map<unknown, Map<string, unknown>>();
  let clock = 0; // simulated seconds
  let current: Context | null = null;
  let queue: Promise<unknown> = Promise.resolve();

  const storage = () => {
    const values = new Map<string, string>();
    return {
      getItem: (key: string) => values.get(String(key)) ?? null,
      setItem: (key: string, value: unknown) => void values.set(String(key), String(value)),
      removeItem: (key: string) => void values.delete(String(key)),
      clear: () => values.clear(),
      get length() {
        return values.size;
      },
    };
  };
  const localStorage = storage();

  const serverLog = Object.fromEntries(
    (["log", "info", "warn", "error", "debug"] as const).map((level) => [
      level,
      (...args: unknown[]) => log[level]("[server]", ...args),
    ]),
  );

  // ---- Cookies, headers and the cache ------------------------------------------
  const setCookie = (cookie: Cookie) => {
    const until =
      cookie.maxAge !== undefined
        ? clock + Number(cookie.maxAge)
        : cookie.expires !== undefined
          ? clock + (Number(cookie.expires) - Date.now()) / 1000
          : Infinity;
    if (until <= clock) jar.delete(cookie.name);
    else jar.set(cookie.name, { ...cookie, until });
  };
  const liveCookies = () => {
    for (const [name, cookie] of jar) if (cookie.until <= clock) jar.delete(name);
    return [...jar.values()].map((cookie): Cookie => omit(cookie, "until"));
  };
  const cookieHeader = () =>
    liveCookies()
      .map((c) => `${c.name}=${encodeURIComponent(c.value)}`)
      .join("; ");

  const requestContext = (name: string): Context => {
    if (!current) throw new Error(`\`${name}\` was called outside a request scope.`);
    return current;
  };
  /** Request data never arrive while the static shell is rendered. */
  const requestData = <T>(name: string, read: (context: Context) => T): Promise<T> => {
    const context = requestContext(name);
    if (!context.prerender) return Promise.resolve(read(context));
    context.blockedBy.add(`${name}()`);
    return never;
  };

  const cookies = () =>
    requestData("cookies", (context) => {
      const change = (cookie: Cookie) => {
        if (context.phase !== "action" && context.phase !== "route")
          throw new Error("Cookies can only be modified in a Server Action or Route Handler.");
        setCookie(cookie);
        context.refresh = true;
      };
      return {
        get: (name: string) => {
          const found = liveCookies().find((c) => c.name === name);
          return found && { name, value: found.value };
        },
        getAll: () => liveCookies().map(({ name, value }) => ({ name, value })),
        has: (name: string) => liveCookies().some((c) => c.name === name),
        set: ((cookie, value, options) => change(toCookie(cookie, value, options))) as CookieSetter,
        delete: (name: string) => change({ name, value: "", maxAge: 0 }),
        toString: cookieHeader,
      };
    });

  const keyPart = (value: unknown, seen: unknown[] = []): unknown => {
    if (typeof value === "function") return "function";
    if (typeof value !== "object" || value === null) return value === undefined ? "undefined" : value;
    if (React.isValidElement(value) || seen.includes(value)) return "element";
    if (value instanceof Date) return value.toISOString();
    if (Array.isArray(value)) return value.map((v) => keyPart(v, [...seen, value]));
    return Object.entries(value)
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([k, v]) => [k, keyPart(v, [...seen, value])]);
  };

  const cached = (id: string, args: unknown[], run: (entry: CacheEntry) => Promise<unknown>) => {
    if (args.some((arg) => arg instanceof Promise))
      throw new Error(
        'A promise was passed to a function with "use cache". Await it outside and pass on the value.',
      );
    const key = `${id}:${JSON.stringify(args.map((a) => keyPart(a)))}`;
    const path = current?.url.pathname ?? "";
    const fill = () => {
      const entry: CacheEntry = {
        value: never,
        tags: new Set(),
        paths: new Set([path]),
        time: clock,
        life: PROFILES.default,
        expired: false,
        stale: false,
      };
      entry.value = run(entry).then((value) => resolveNode(value));
      const settled: Promise<unknown> = entry.value.then(
        () => pendingCache.delete(settled),
        () => {
          pendingCache.delete(settled);
          if (cache.get(key) === entry) cache.delete(key); // Errors are not cached.
        },
      );
      pendingCache.add(settled);
      return entry;
    };
    const found = cache.get(key);
    const age = found ? clock - found.time : 0;
    let entry: CacheEntry;
    if (!found || found.expired || age >= found.life.expire) {
      entry = fill();
      cache.set(key, entry);
    } else {
      entry = found;
      found.paths.add(path);
      if (found.stale || age >= found.life.revalidate) {
        // Stale-while-revalidate: the old value now, the new one for the next request.
        const fresh = fill();
        void fresh.value.then(
          () => cache.set(key, fresh),
          () => {},
        );
      }
    }
    const context = current;
    if (!context?.prerender) return entry.value;
    return entry.value.then((value) => {
      if (entry.life.revalidate > 0 && entry.life.expire >= 5 * MINUTE) return value;
      context.blockedBy.add("a short-lived cache");
      return never;
    });
  };

  const inEntry = (entry: unknown, name: string): CacheEntry => {
    if (!entry || typeof entry !== "object" || !("tags" in entry))
      throw new Error(`\`${name}()\` can only be called inside a "use cache" function.`);
    return entry as CacheEntry;
  };
  const onlyIn = (phases: Context["phase"][], name: string, where: string) => {
    const context = requestContext(name);
    if (!phases.includes(context.phase)) throw new Error(`\`${name}\` can only be called ${where}.`);
    return context;
  };
  const invalidate = (matches: (entry: CacheEntry) => boolean, field: "expired" | "stale") => {
    for (const entry of cache.values()) if (matches(entry)) entry[field] = true;
  };

  const nextCache = {
    cacheLife: function (this: unknown, profile: string | Partial<CacheEntry["life"]>) {
      const entry = inEntry(this, "cacheLife");
      const life = typeof profile === "string" ? PROFILES[profile] : { ...PROFILES.default, ...profile };
      if (!life) throw new Error(`Unknown cacheLife profile "${String(profile)}".`);
      entry.life = life;
    },
    cacheTag: function (this: unknown, ...tags: string[]) {
      const entry = inEntry(this, "cacheTag");
      for (const tag of tags) entry.tags.add(tag);
    },
    updateTag: (tag: string) => {
      onlyIn(["action"], "updateTag", "from within a Server Action").refresh = true;
      invalidate((entry) => entry.tags.has(tag), "expired");
    },
    revalidateTag: (tag: string, profile?: string | { expire?: number }) => {
      const context = onlyIn(["action", "route"], "revalidateTag", "in a Server Action or Route Handler");
      const now = profile === undefined || (typeof profile === "object" && profile.expire === 0);
      if (profile === undefined)
        serverLog.warn(
          '"revalidateTag" without the second argument is now deprecated, add second argument of "max".',
        );
      invalidate((entry) => entry.tags.has(tag), now ? "expired" : "stale");
      if (now) context.refresh = true;
    },
    revalidatePath: (path: string, type?: string) => {
      const context = onlyIn(["action", "route"], "revalidatePath", "in a Server Action or Route Handler");
      const matches = (visited: string) =>
        visited === path || (type === "layout" && (path === "/" || visited.startsWith(`${path}/`)));
      invalidate((entry) => [...entry.paths].some(matches), "expired");
      context.refresh = true;
    },
    refresh: () => {
      onlyIn(["action"], "refresh", "from within a Server Action").refresh = true;
    },
    io: () => requestData("io", () => undefined),
  };

  // ---- Modules -----------------------------------------------------------------
  const redirect = (path: string, status = 307): never => {
    throw new NavigationSignal("redirect", String(path), status);
  };
  const notFound = (): never => {
    throw new NavigationSignal("not-found");
  };

  const Link = React.forwardRef(function Link(props: Props, ref) {
    const { href, replace, onNavigate } = props;
    const rest = omit(props, "href", "replace", "onNavigate", "prefetch", "scroll");
    if (href === undefined) throw new Error("Failed prop type: The prop `href` expects a value in `<Link>`.");
    const target = String(href);
    return h("a", {
      ...rest,
      ref,
      href: target,
      onClick: (event: React.MouseEvent) => {
        (props.onClick as ((e: React.MouseEvent) => void) | undefined)?.(event);
        if (event.defaultPrevented || event.metaKey || event.ctrlKey || /^[a-z]+:/i.test(target)) return;
        event.preventDefault();
        (onNavigate as (() => void) | undefined)?.();
        void navigate(target, replace ? "replace" : "push");
      },
    } as Props);
  });

  const Image = (props: Props) => {
    if (props.alt === undefined) log.error('Image is missing required "alt" property.');
    return h("img", omit(props, "fill", "priority", "preload"));
  };

  const router = {
    push: (href: string) => void navigate(href, "push"),
    replace: (href: string) => void navigate(href, "replace"),
    refresh: () => void navigate(snapshot.url.href, "refresh"),
    back: () => {
      history.pop();
      const previous = history.at(-1);
      if (previous) void navigate(previous, "refresh");
    },
    prefetch: () => {},
  };

  const perRequest = (fn: AnyFunction) => {
    const key = {};
    return (...args: unknown[]) => {
      if (!requestMemo.has(key)) requestMemo.set(key, new Map());
      const results = requestMemo.get(key)!;
      const id = JSON.stringify(args.map((a) => keyPart(a)));
      if (!results.has(id)) results.set(id, fn(...args));
      return results.get(id);
    };
  };

  const serverReact = { ...React, cache: perRequest } as Exports;
  for (const name of CLIENT_ONLY) delete serverReact[name];

  const packages: Record<string, { server?: Exports; client?: Exports }> = {
    react: { server: serverReact, client: { ...React } },
    "react-dom": {
      server: { preload: ReactDOM.preload },
      client: { ...ReactDOM },
    },
    "react/jsx-runtime": { server: jsxRuntime, client: jsxRuntime },
    "next/link": { server: { default: Link }, client: { default: Link } },
    "next/image": { server: { default: Image }, client: { default: Image } },
    "next/navigation": {
      server: { redirect, permanentRedirect: (path: string) => redirect(path, 308), notFound },
      client: {
        redirect,
        notFound,
        useRouter: () => useRouterContext("useRouter").router,
        usePathname: () => useRouterContext("usePathname").snapshot.url.pathname,
        useSearchParams: () => {
          const { search } = useRouterContext("useSearchParams").snapshot.url;
          return React.useMemo(() => new URLSearchParams(search), [search]);
        },
        useParams: () => useRouterContext("useParams").snapshot.params,
      },
    },
    "next/headers": {
      server: { cookies, headers: () => requestData("headers", (context) => new Headers(context.headers)) },
    },
    "next/cache": { server: nextCache },
    "next/server": {
      server: {
        NextRequest,
        NextResponse,
        connection: () => requestData("connection", () => undefined),
        after: (task: AnyFunction | Promise<unknown>) => {
          setTimeout(() => {
            Promise.resolve(typeof task === "function" ? task() : task).catch((e) => serverLog.error(e));
          }, 0);
        },
      },
      client: { NextRequest, NextResponse },
    },
    "server-only": { server: {} },
    "client-only": { client: {} },
  };
  for (const component of [Link, Image, Stream, Throw, Boundary]) clientValues.add(component);

  const fail = (path: string, message: string): never => {
    throw new Error(`${path}: ${message}`);
  };

  function importPackage(name: string, names: string[], importer: string, env: Env): Exports {
    const found = packages[name];
    if (!found) return fail(importer, `The package "${name}" is not available here.`);
    const exports = found[env];
    if (!exports) {
      return fail(
        importer,
        name === "server-only"
          ? `"server-only" cannot be imported from a Client Component module. This file is used by a Client Component.`
          : env === "client"
            ? `You're importing a module that depends on "${name}". This API is only available in Server Components, and this file is used by a Client Component.`
            : `"${name}" cannot be imported from a Server Component.`,
      );
    }
    const withDefault: Exports = "default" in exports ? exports : { ...exports, default: exports };
    for (const wanted of names) {
      if (wanted in withDefault) continue;
      const clientHook =
        env === "server" &&
        (found.client?.[wanted] !== undefined || (name === "react" && CLIENT_ONLY.includes(wanted)));
      if (clientHook)
        fail(
          importer,
          `You're importing a module that depends on \`${wanted}\` into a React Server Component module. This API is only available in Client Components. To fix, mark the file (or its parent) with the "use client" directive.`,
        );
      fail(importer, `"${name}" has no export called "${wanted}".`);
    }
    if (env !== "server" || name !== "react") return withDefault;
    // `React.useState` is looked up only while a component runs.
    const guarded = new Proxy(serverReact, {
      get(target, key) {
        if (CLIENT_ONLY.includes(String(key)))
          fail(
            importer,
            `\`${String(key)}\` only works in a Client Component. Add the "use client" directive at the top of the file.`,
          );
        return target[String(key)];
      },
    });
    return { ...withDefault, default: guarded };
  }

  function resolvePath(source: string, importer: string): string | undefined {
    const base = source.startsWith("@/")
      ? source.slice(2)
      : [...importer.split("/").slice(0, -1), ...source.split("/")]
          .reduce<string[]>((parts, part) => {
            if (part === "..") parts.pop();
            else if (part !== ".") parts.push(part);
            return parts;
          }, [])
          .join("/");
    const key = withoutExtension(base);
    return files.get(key) ?? files.get(`${key}/index`);
  }

  function importModule(source: string, names: string[], importer: string, env: Env): Exports {
    if (!/^(\.|@\/)/.test(source)) return importPackage(source, names, importer, env);
    const path = resolvePath(source, importer);
    if (!path) return fail(importer, `Module not found: Can't resolve '${source}'.`);
    const exports = load(path, env);
    for (const name of names) {
      if (!(name in exports)) fail(importer, `"${source}" has no export called "${name}".`);
    }
    return exports;
  }

  /** What a file exports in one of the two module graphs. */
  function load(path: string, from: Env): Exports {
    const { directive, run } = definition.modules[path];
    const env: Env = directive === "use client" ? "client" : directive === "use server" ? "server" : from;
    const key = `${env}:${path}`;
    let exports = instances.get(key);
    if (!exports) {
      instances.set(key, {}); // Circular imports see an empty module instead of recursing for ever.
      const server = env === "server";
      exports = run({
        __import: (source: string, names: string[]) => importModule(source, names, path, env),
        __action: registerAction,
        __cached: cached,
        __requestInCache: (name: string) =>
          fail(
            path,
            `\`${name}()\` cannot be used inside "use cache". Read the value outside and pass it as an argument.`,
          ),
        console: server ? serverLog : log,
        process: {
          env: Object.fromEntries(
            Object.entries({ NODE_ENV: "development", ...definition.env }).filter(
              ([name]) => server || name === "NODE_ENV" || name.startsWith("NEXT_PUBLIC_"),
            ),
          ),
        },
        fetch: (input: unknown, init?: RequestInit) => simulatedFetch(String(input), init, env),
        window: server ? undefined : window,
        document: server ? undefined : document,
        navigator: server ? undefined : navigator,
        localStorage: server ? undefined : localStorage,
      });
      if (directive === "use server") {
        for (const [name, value] of Object.entries(exports)) {
          if (typeof value !== "function" || value.constructor.name !== "AsyncFunction")
            fail(path, `A "use server" file can only export async functions, but "${name}" is not one.`);
          registerAction(value as AnyFunction);
        }
      }
      if (directive === "use client") {
        for (const value of Object.values(exports)) {
          if ((typeof value === "object" && value) || typeof value === "function") clientValues.add(value);
        }
        for (const name of ["metadata", "generateMetadata"]) {
          if (name in exports)
            fail(
              path,
              `You are attempting to export "${name}" from a component marked with "use client", which is disallowed.`,
            );
        }
      }
      instances.set(key, exports);
    }
    if (directive === "use server" && from === "client") {
      return Object.fromEntries(
        Object.entries(exports).map(([name, value]) => [name, callerOf(value as AnyFunction)]),
      );
    }
    return exports;
  }

  async function simulatedFetch(input: string, init: RequestInit | undefined, env: Env): Promise<Response> {
    const relative = input.startsWith("/");
    if (relative && env === "server") throw new TypeError(`Failed to parse URL from ${input}`);
    if (relative || input.startsWith(ORIGIN)) return request(input, init);
    throw new TypeError(`fetch failed: the exercises have no network, so ${input} cannot be reached.`);
  }

  // ---- Server Actions ----------------------------------------------------------
  function registerAction(fn: AnyFunction) {
    actions.add(fn);
    const bind = Function.prototype.bind;
    Object.defineProperty(fn, "bind", {
      configurable: true,
      value: (self: unknown, ...args: unknown[]) =>
        registerAction(bind.call(fn, self, ...args) as AnyFunction),
    });
    return fn;
  }

  /** What the client holds instead of the function: a reference that sends a request. */
  function callerOf(fn: AnyFunction): AnyFunction {
    let caller = callers.get(fn);
    if (!caller) {
      caller = (...args: unknown[]) => {
        for (const arg of args) checkSerializable(arg, "an argument of a Server Action");
        const result = queue.then(() => runAction(fn, args));
        queue = result.catch(() => {});
        return result;
      };
      Object.defineProperty(caller, "bind", {
        value: (self: unknown, ...args: unknown[]) => callerOf(fn.bind(self, ...args) as AnyFunction),
      });
      callers.set(fn, caller);
      clientValues.add(caller);
    }
    return caller;
  }

  async function runAction(fn: AnyFunction, args: unknown[]) {
    const context = newContext("action", snapshot.url);
    requestMemo = new Map();
    current = context;
    let result: unknown;
    try {
      result = await fn(...args);
      checkSerializable(result, "the return value of a Server Action");
    } catch (error) {
      if (error instanceof NavigationSignal && error.kind === "redirect") {
        await navigate(error.path, "push");
        return undefined;
      }
      if (context.refresh) await navigate(snapshot.url.href, "refresh");
      throw error;
    }
    if (context.refresh) await navigate(snapshot.url.href, "refresh");
    return result;
  }

  // ---- Rendering Server Components -----------------------------------------------
  function checkSerializable(value: unknown, what: string, depth = 0): void {
    if (typeof value === "function") {
      if (clientValues.has(value) || actions.has(value)) return;
      throw new Error(
        `Functions cannot be ${what}. Only plain values can be sent between server and client.`,
      );
    }
    if (typeof value === "symbol") throw new Error(`Symbols cannot be ${what}.`);
    if (typeof value !== "object" || value === null || React.isValidElement(value) || depth > 20) return;
    if (
      value instanceof Promise ||
      value instanceof Date ||
      value instanceof FormData ||
      value instanceof Error
    )
      return;
    if (value instanceof Map || value instanceof Set) {
      for (const entry of value) checkSerializable(entry, what, depth + 1);
      return;
    }
    const prototype: unknown = Object.getPrototypeOf(value);
    if (!Array.isArray(value) && prototype !== Object.prototype)
      throw new Error(
        `Only plain objects can be ${what}. Classes and objects without a prototype are not supported.`,
      );
    for (const entry of Object.values(value)) checkSerializable(entry, what, depth + 1);
  }

  /** Props of HTML elements and Client Components: the border between server and client. */
  async function resolveProps(props: Props, type: unknown): Promise<Props> {
    const resolved: Props = {};
    for (const [name, value] of Object.entries(props)) {
      if (name === "children") continue;
      if (typeof value === "function") {
        if (actions.has(value)) resolved[name] = callerOf(value as AnyFunction);
        else if (clientValues.has(value)) resolved[name] = value;
        else if (/^on[A-Z]/.test(name))
          throw new Error(
            `Event handlers cannot be passed to Client Component props. <${typeof type === "string" ? type : "..."} ${name}={function}>. If you need interactivity, consider converting part of this to a Client Component.`,
          );
        else
          throw new Error(
            `Functions cannot be passed directly to Client Components unless you explicitly expose it by marking it with "use server". Prop: ${name}`,
          );
      } else if (value instanceof Promise) {
        resolved[name] = track(value);
      } else {
        checkSerializable(value, "passed to Client Components from Server Components");
        resolved[name] = await resolveValue(value);
      }
    }
    return resolved;
  }

  /** Elements and actions may also lie deeper, for example in an array of tabs. */
  async function resolveValue(value: unknown): Promise<unknown> {
    if (typeof value === "function" && actions.has(value)) return callerOf(value as AnyFunction);
    if (typeof value !== "object" || value === null || React.isValidElement(value)) return resolveNode(value);
    if (Array.isArray(value)) return Promise.all(value.map(resolveValue));
    if (Object.getPrototypeOf(value) !== Object.prototype) return value;
    const entries = Object.entries(value).map(async ([key, v]) => [key, await resolveValue(v)] as const);
    return Object.fromEntries(await Promise.all(entries));
  }

  async function resolveElement(element: React.ReactElement<Props>): Promise<React.ReactNode> {
    const { type, props, key } = element;
    const keyProps = key === null ? {} : { key };
    const children = props.children;
    // JSX freezes children that were written out. Only created lists need keys.
    const build = (elementType: React.ElementType, elementProps: Props, content: unknown) => {
      if (content === undefined) return h(elementType, { ...elementProps, ...keyProps });
      const written = Array.isArray(children) && Object.isFrozen(children);
      return h(
        elementType,
        { ...elementProps, ...keyProps },
        ...((written ? content : [content]) as React.ReactNode[]),
      );
    };
    if (type === Suspense) {
      const fallback = await resolveNode(props.fallback);
      return h(
        Suspense,
        { ...keyProps, fallback: fallback as React.ReactNode },
        h(Stream, { promise: stream(resolveNode(children)) }),
      );
    }
    if (typeof type === "string" || (type as unknown) === Fragment) {
      const tag = type === "html" || type === "body" ? Fragment : (type as React.ElementType);
      const own = tag === Fragment ? {} : await resolveProps(props, type);
      return build(tag, own, await resolveNode(children));
    }
    if (clientValues.has(type as object)) {
      if (typeof children === "function")
        checkSerializable(children, "passed to Client Components as children");
      const own = await resolveProps(props, type);
      return build(type as React.ElementType, own, await resolveNode(children));
    }
    if (typeof type === "function") {
      const component = type as unknown as AnyFunction;
      const result = await resolveNode(await component(props));
      return key === null ? (result as React.ReactNode) : h(Fragment, { key }, result as React.ReactNode);
    }
    throw new Error(
      `Element type is invalid: expected a component, but got ${type === undefined ? "undefined. Is an export or import wrong?" : typeof type}.`,
    );
  }

  async function resolveNode(node: unknown): Promise<unknown> {
    if (node instanceof Promise) return resolveNode(await node);
    if (Array.isArray(node)) {
      const result = await Promise.all(node.map(resolveNode));
      return Object.isFrozen(node) ? Object.freeze(result) : result;
    }
    if (React.isValidElement(node)) {
      if (finished.has(node)) return node;
      const result = await resolveElement(node as React.ReactElement<Props>);
      if (React.isValidElement(result)) finished.add(result);
      return result;
    }
    return node;
  }

  /** Content that may arrive later than the rest of the page. */
  function stream(content: Promise<unknown>): Promise<React.ReactNode> {
    const result = content.catch((error: unknown) => {
      if (error instanceof NavigationSignal && error.kind === "redirect") {
        void navigate(error.path, "replace");
        return null;
      }
      throw error;
    }) as Promise<React.ReactNode>;
    track(result);
    streams.add(result);
    return result;
  }

  // ---- Routes --------------------------------------------------------------------
  const inDir = (dir: string, name: string) => files.get(`${dir}/${name}`);
  const component = (path: string): React.ComponentType<Props> => {
    const exported = load(path, "server").default;
    if (typeof exported !== "function" && !(exported && typeof exported === "object"))
      fail(path, "The default export is not a React Component.");
    return exported as React.ComponentType<Props>;
  };

  const routes = [...files.keys()]
    .filter((key) => /^app\/(.+\/)?(page|route)$/.test(key) && !/\/_/.test(key))
    .map((key) => {
      const segments = key.split("/").slice(0, -1);
      return {
        dir: segments.join("/"),
        kind: key.split("/").at(-1) as Route["kind"],
        url: segments.slice(1).filter((s) => !/^\(.*\)$/.test(s)),
        chain: segments.map((_, i) => segments.slice(0, i + 1).join("/")),
      };
    });
  for (const { dir, url, kind } of routes) {
    const twin = routes.find((r) => r.dir !== dir && r.kind === kind && r.url.join("/") === url.join("/"));
    if (twin) fail(dir, `You cannot have two parallel pages that resolve to the same path (${twin.dir}).`);
    if (kind === "page" && routes.some((r) => r.kind === "route" && r.url.join("/") === url.join("/")))
      fail(dir, "There cannot be a route.js file at the same route segment level as page.js.");
  }

  function matchRoute(pathname: string, kind?: Route["kind"]): Route | null {
    const parts = pathname.split("/").filter(Boolean).map(decodeURIComponent);
    const rank = (segment = "") =>
      /^\[\[/.test(segment) ? 3 : /^\[\.\.\./.test(segment) ? 2 : /^\[/.test(segment) ? 1 : 0;
    const candidates = routes
      .filter((route) => !kind || route.kind === kind)
      .sort((a, b) => {
        for (let i = 0; i < Math.max(a.url.length, b.url.length); i++) {
          const difference = rank(a.url[i]) - rank(b.url[i]);
          if (difference) return difference;
        }
        return 0;
      });
    for (const route of candidates) {
      const params: Route["params"] = {};
      let matched = true;
      let at = 0;
      for (const segment of route.url) {
        const rest = /^\[?\[\.\.\.(\w+)\]\]?$/.exec(segment);
        const single = /^\[(\w+)\]$/.exec(segment);
        if (rest) {
          const values = parts.slice(at);
          if (!values.length && !segment.startsWith("[[")) matched = false;
          if (values.length) params[rest[1]] = values;
          at = parts.length;
        } else if (at >= parts.length) matched = false;
        else if (single) params[single[1]] = parts[at++];
        else if (segment !== parts[at++]) matched = false;
        if (!matched) break;
      }
      if (matched && at === parts.length) return { ...route, params };
    }
    return null;
  }

  function newContext(
    phase: Context["phase"],
    url: URL,
    headers = new Headers(),
    prerender = false,
  ): Context {
    if (jar.size) headers.set("cookie", cookieHeader());
    if (!headers.has("user-agent")) headers.set("user-agent", "CodeCraft");
    return { phase, url, headers, status: 200, prerender, blockedBy: new Set(), refresh: false };
  }

  const queryOf = (url: URL) => {
    const query: Record<string, string | string[]> = {};
    for (const key of new Set(url.searchParams.keys())) {
      const values = url.searchParams.getAll(key);
      query[key] = values.length > 1 ? values : values[0];
    }
    return query;
  };

  async function metadataOf(route: Route, pageProps: Props) {
    let title: string | undefined;
    let template: string | undefined;
    let description: string | undefined;
    const sources = [...route.chain.map((dir) => inDir(dir, "layout")), inDir(route.dir, "page")];
    for (const path of sources) {
      if (!path) continue;
      const exports = load(path, "server");
      const metadata = (
        typeof exports.generateMetadata === "function"
          ? await (exports.generateMetadata as AnyFunction)(
              pageProps,
              Promise.resolve({ title, description }),
            )
          : exports.metadata
      ) as { title?: string | Record<string, string>; description?: string } | undefined;
      if (!metadata) continue;
      if (metadata.description !== undefined) description = metadata.description;
      const next = metadata.title;
      if (typeof next === "string") title = template ? template.replace("%s", next) : next;
      else if (next) {
        if (next.absolute !== undefined) title = next.absolute;
        else if (next.default !== undefined) title = next.default;
        template = next.template ?? template;
      }
    }
    return [
      title !== undefined ? h("title", { key: "title" }, title) : null,
      description !== undefined
        ? h("meta", { key: "description", name: "description", content: description })
        : null,
    ];
  }

  /** The element tree of a route, from the page outwards: not-found, loading, error, layout. */
  async function renderRoute(route: Route | null, url: URL, context: Context): Promise<React.ReactNode> {
    const searchKey = url.pathname + url.search;
    const retry = () => router.refresh();
    const dynamic = <T>(value: T, name: string, known = false): Promise<T> => {
      if (!context.prerender || known) return track(Promise.resolve(value));
      const hanging = new Promise<T>(() => {});
      const then = hanging.then.bind(hanging);
      hanging.then = ((...args: Parameters<typeof then>) => {
        context.blockedBy.add(name);
        return then(...args);
      }) as typeof hanging.then;
      return hanging;
    };
    const chain = route?.chain ?? ["app"];
    let params: Promise<Route["params"]> = track(Promise.resolve({}));
    if (route && Object.keys(route.params).length) {
      const listed = (
        await Promise.all(
          [...chain.map((dir) => inDir(dir, "layout")), inDir(route.dir, "page")].map((path) => {
            const generate = path && load(path, "server").generateStaticParams;
            return typeof generate === "function" ? (generate as AnyFunction)({ params: {} }) : [];
          }),
        )
      ).flat() as Props[];
      const known = listed.some((entry) =>
        Object.entries(route.params).every(
          ([key, value]) => JSON.stringify(entry[key]) === JSON.stringify(value),
        ),
      );
      params = dynamic(route.params, "params", known);
    }
    const pageProps = { params, searchParams: dynamic(queryOf(url), "searchParams") };

    const rootLayout = inDir("app", "layout");
    let node: Promise<unknown>;
    if (route) {
      const page = inDir(route.dir, "page")!;
      node = resolveNode(h(component(page), pageProps));
    } else {
      node = Promise.reject(new NavigationSignal("not-found"));
    }

    for (const [index, dir] of [...chain.entries()].reverse()) {
      const [notFoundFile, loadingFile, errorFile, layoutFile] = [
        "not-found",
        "loading",
        "error",
        "layout",
      ].map((name) => inDir(dir, name));
      const key = `${dir}:${
        index === chain.length - 1
          ? searchKey
          : url.pathname
              .split("/")
              .slice(0, index + 2)
              .join("/")
      }`;
      const inner = node;

      const notFoundPage =
        notFoundFile || dir === "app"
          ? notFoundFile
            ? ((await resolveNode(h(component(notFoundFile)))) as React.ReactNode)
            : h("h1", null, "404: This page could not be found.")
          : undefined;

      const ErrorPage = errorFile ? component(errorFile) : undefined;
      if (errorFile && definition.modules[errorFile].directive !== "use client")
        fail(errorFile, 'Error boundaries must be Client Components. Add the "use client" directive.');

      // An error becomes part of the tree if a boundary of this segment can show it.
      const contained = inner.catch((error: unknown) => {
        const signal = error instanceof NavigationSignal ? error.kind : null;
        if (signal === "not-found" && notFoundPage !== undefined) {
          context.status = 404;
          return notFoundPage;
        }
        if (signal || !ErrorPage || loadingFile) throw error;
        context.status = 500;
        return h(Throw, { error });
      });

      node = (async () => {
        let content: React.ReactNode;
        if (loadingFile) {
          const fallback = (await resolveNode(h(component(loadingFile)))) as React.ReactNode;
          content = h(Suspense, { key, fallback }, h(Stream, { promise: stream(contained) }));
        } else content = (await contained) as React.ReactNode;

        content = h(
          Boundary,
          {
            key,
            retry,
            ...(ErrorPage ? { error: ErrorPage as unknown as BoundaryProps["error"] } : {}),
            ...(notFoundPage !== undefined ? { notFound: notFoundPage } : {}),
          },
          content,
        );
        finished.add(content as object);
        if (!layoutFile) return content;
        const Layout = component(layoutFile);
        if (layoutFile === rootLayout)
          checkRootLayout(await (Layout as AnyFunction)({ children: null, params }));
        return h(
          Fragment,
          { key: dir },
          (await resolveNode(h(Layout, { params }, content))) as React.ReactNode,
        );
      })();
      node.catch(() => {}); // Reported by whoever awaits the whole tree.
    }

    const [tree, head] = await Promise.all([
      node,
      route && !context.prerender ? metadataOf(route, pageProps) : null,
    ]);
    return h(Fragment, null, head, tree as React.ReactNode);
  }

  function checkRootLayout(result: unknown) {
    if (!React.isValidElement(result) || result.type !== "html")
      throw new Error("Missing <html> and <body> tags in the root layout.");
  }

  // ---- Proxy -----------------------------------------------------------------------
  async function runProxy(
    url: URL,
    init: RequestInit,
  ): Promise<{ response?: Response; url: URL; headers: Headers }> {
    const headers = new Headers(init.headers);
    if (jar.size) headers.set("cookie", cookieHeader());
    const path = files.get("proxy");
    if (!path) return { url, headers };
    const exports = load(path, "server");
    const proxy = (exports.proxy ?? exports.default) as AnyFunction | undefined;
    if (typeof proxy !== "function") return fail(path, 'The file must export a function called "proxy".');
    const matcher = (exports.config as { matcher?: unknown } | undefined)?.matcher;
    const sources = matcher === undefined ? null : [matcher].flat();
    if (
      sources &&
      !sources.some((m) =>
        matcherToRegExp(typeof m === "string" ? m : String((m as { source: string }).source)).test(
          url.pathname,
        ),
      )
    )
      return { url, headers };
    current = newContext("proxy", url, new Headers(headers));
    const result = (await proxy(new NextRequest(url, { ...omit(init, "body"), headers }), {
      waitUntil: () => {},
    })) as Response | undefined;
    if (!result) return { url, headers };
    if (result instanceof NextResponse) {
      result.outgoing.forEach(setCookie);
      if (result.rewrite) return { url: new URL(result.rewrite), headers };
      if (result.next) return { url, headers: result.next.headers ?? headers };
    }
    return { response: result, url, headers };
  }

  // ---- The browser -------------------------------------------------------------------
  let snapshot: Snapshot = { tree: null, url: new URL(ORIGIN), params: {}, load: 0, status: 0 };
  let mounted = false;
  let navigation = 0;
  const listeners = new Set<() => void>();

  const acting = () =>
    Boolean((globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT) && testing;

  async function commit(next: Snapshot, soft: boolean) {
    const update = () => {
      snapshot = next;
      if (testing && !mounted) {
        mounted = true;
        testing.render(h(View));
      } else if (soft) React.startTransition(() => listeners.forEach((listener) => listener()));
      else listeners.forEach((listener) => listener());
    };
    if (acting()) await testing!.act(async () => update());
    else update();
  }

  type Mode = "load" | "push" | "replace" | "refresh";

  async function navigate(href: string, mode: Mode): Promise<Snapshot> {
    const id = ++navigation;
    const soft = mode !== "load";
    let url = new URL(href, snapshot.url);
    try {
      for (let hop = 0; ; hop++) {
        if (hop > MAX_REDIRECTS) throw new Error(`Too many redirects. The last one led to ${url.pathname}.`);
        const proxied = await runProxy(url, { method: "GET" });
        const location = proxied.response?.headers.get("location");
        if (location) {
          url = new URL(location, url);
          continue;
        }
        if (proxied.response) {
          const text = await proxied.response.text();
          const { status } = proxied.response;
          const next = { tree: h("pre", null, text), url, params: {}, load: snapshot.load + 1, status };
          await commit(next, false);
          return next;
        }
        const route = matchRoute(proxied.url.pathname);
        if (route?.kind === "route") {
          const response = await request(url.href);
          const next = {
            tree: h("pre", null, await response.text()),
            url,
            params: route.params,
            load: snapshot.load + 1,
            status: response.status,
          };
          await commit(next, false);
          return next;
        }
        const context = newContext("render", proxied.url, proxied.headers);
        if (!route) context.status = 404;
        current = context;
        requestMemo = new Map();
        try {
          const tree = await renderRoute(route, proxied.url, context);
          if (id !== navigation && soft) return snapshot; // A later click has overtaken this one.
          if (mode === "push" || mode === "load") history.push(url.href);
          if (mode === "replace") history[Math.max(history.length - 1, 0)] = url.href;
          const load = soft ? snapshot.load : snapshot.load + 1;
          await commit({ tree, url, params: route?.params ?? {}, load, status: context.status }, soft);
          return snapshot;
        } catch (error) {
          if (!(error instanceof NavigationSignal) || error.kind !== "redirect") throw error;
          url = new URL(error.path, url);
        }
      }
    } catch (error) {
      if (!soft && testing) throw error;
      log.error(error);
      await commit({ ...snapshot, url, tree: null, load: snapshot.load + 1, status: 500, error }, false);
      return snapshot;
    }
  }

  function View() {
    const [shown, setShown] = React.useState(snapshot);
    React.useEffect(() => {
      const listener = () => setShown(snapshot);
      listeners.add(listener);
      listener();
      return () => void listeners.delete(listener);
    }, []);
    const context = React.useMemo(() => ({ snapshot: shown, router }), [shown]);
    if (shown.error) {
      const message = shown.error instanceof Error ? shown.error.message : String(shown.error);
      return h("p", { role: "alert", style: { color: "#c00" } }, message);
    }
    // An ordinary <a> loads the whole page again.
    const onClick = (event: React.MouseEvent) => {
      const href = (event.target as Element).closest?.("a")?.getAttribute("href");
      if (event.defaultPrevented || !href?.startsWith("/")) return;
      event.preventDefault();
      void navigate(href, "load");
    };
    return h(RouterContext.Provider, { value: context }, h("div", { key: shown.load, onClick }, shown.tree));
  }

  // ---- What tests and the preview use --------------------------------------------------
  async function request(
    path: string,
    init: Omit<RequestInit, "body"> & { body?: unknown } = {},
  ): Promise<Response> {
    const { body, ...rest } = init;
    const headers = new Headers(init.headers);
    let payload = body as BodyInit | null | undefined;
    if (body instanceof FormData) payload = new URLSearchParams([...body].map(([k, v]) => [k, String(v)]));
    else if (body && typeof body === "object" && !(body instanceof URLSearchParams)) {
      payload = JSON.stringify(body);
      if (!headers.has("content-type")) headers.set("content-type", "application/json");
    }
    const method = (init.method ?? "GET").toUpperCase();
    const proxied = await runProxy(new URL(path, ORIGIN), { method, headers });
    if (proxied.response) return proxied.response;
    const route = matchRoute(proxied.url.pathname, "route");
    if (!route) return new Response("Not Found", { status: 404 });
    const context = newContext("route", proxied.url, new Headers(proxied.headers));
    current = context;
    requestMemo = new Map();
    try {
      const handlers = load(inDir(route.dir, "route")!, "server");
      const allowed = METHODS.filter((m) => typeof handlers[m] === "function");
      const handler = (handlers[method] ?? (method === "HEAD" ? handlers.GET : undefined)) as
        AnyFunction | undefined;
      if (!handler) {
        const status = method === "OPTIONS" ? 204 : 405;
        return new Response(null, { status, headers: { allow: allowed.join(", ") } });
      }
      const incoming = new NextRequest(proxied.url, {
        ...rest,
        method,
        headers: context.headers,
        body: payload,
      });
      const response = await handler(incoming, { params: Promise.resolve(route.params) });
      if (!(response instanceof Response))
        throw new Error(
          `No response is returned from route handler '${route.dir}/route.js'. Ensure you return a \`Response\` or a \`NextResponse\` in all branches of your handler.`,
        );
      if (response instanceof NextResponse) response.outgoing.forEach(setCookie);
      return response;
    } catch (error) {
      if (error instanceof NavigationSignal) {
        if (error.kind === "not-found") return new Response(null, { status: 404 });
        return new Response(null, { status: error.status, headers: { location: error.path } });
      }
      serverLog.error(error);
      return new Response("Internal Server Error", { status: 500 });
    }
  }

  /** Renders only what could be prepared at build time (Cache Components). */
  async function shell(path: string): Promise<void> {
    const url = new URL(path, ORIGIN);
    const route = matchRoute(url.pathname, "page");
    if (!route) throw new Error(`There is no page for ${path}.`);
    const context = newContext("render", url, new Headers(), true);
    current = context;
    requestMemo = new Map();
    let tree: React.ReactNode;
    let done = false;
    let failure: unknown;
    renderRoute(route, url, context).then(
      (result) => {
        tree = result;
        done = true;
      },
      (error: unknown) => {
        failure = error;
      },
    );
    // Whatever needs longer than the current task is not static, except filling the cache.
    do {
      await Promise.all([...pendingCache]);
      await delay(0);
    } while (pendingCache.size);
    if (failure) throw failure;
    if (!done) {
      const reason = context.blockedBy.size ? [...context.blockedBy].join(", ") : "uncached data";
      throw new Error(
        `Route "${route.dir.slice(3) || "/"}": Uncached data was accessed outside of <Suspense> (${reason}). This delays the entire page from rendering. Wrap the component in <Suspense> or cache the data with "use cache".`,
      );
    }
    await commit({ tree, url, params: route.params, load: snapshot.load + 1, status: 200 }, false);
  }

  return {
    View,
    /** Loads a page like a browser in which somebody enters an address. */
    visit: (path: string) => navigate(new URL(path, ORIGIN).href, "load").then((shown) => shown.status),
    request,
    shell,
    /** Waits for everything that is still being streamed. */
    settle: async () => {
      const wait = async () => {
        while (streams.size) {
          const open = [...streams];
          await Promise.allSettled(open);
          open.forEach((promise) => streams.delete(promise));
          await delay(0);
        }
      };
      if (acting()) await testing!.act(wait);
      else await wait();
    },
    /** Lets time pass on the server, in seconds. */
    advance: (seconds: number) => void (clock += seconds),
    /** Exports of a file in the server's module graph. */
    load: (path: string) =>
      load(files.get(withoutExtension(path)) ?? fail(path, "There is no such file."), "server"),
    /** Calls a Server Action without the page, as anybody could with a POST request. */
    action: (path: string, name: string, ...args: unknown[]) => {
      const file = files.get(withoutExtension(path)) ?? fail(path, "There is no such file.");
      const action = load(file, "client")[name];
      if (typeof action !== "function" || definition.modules[file].directive !== "use server")
        return fail(path, `There is no Server Action called "${name}".`);
      return (action as AnyFunction)(...args) as Promise<unknown>;
    },
    cookies: {
      get: (name: string) => liveCookies().find((c) => c.name === name),
      set: (name: string, value: string, options: CookieOptions = {}) =>
        setCookie({ ...options, name, value }),
      delete: (name: string) => void jar.delete(name),
    },
    get path() {
      return snapshot.url.pathname + snapshot.url.search;
    },
    get status() {
      return snapshot.status;
    },
    /** Where the preview begins: a page if there is one, otherwise an address with data. */
    start: ["page", "route"]
      .flatMap((kind) => routes.filter((route) => route.kind === kind))
      .map((route) => `/${route.url.join("/")}`)
      .toSorted((a, b) => Number(b === "/") - Number(a === "/"))
      .find((path) => !path.includes("[")),
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}

/** The preview: an address bar with the page below it. */
export function createBrowser(definition: AppDefinition, log: Log) {
  return function Browser() {
    const [app] = React.useState(() => {
      try {
        return createApp(definition, log);
      } catch (error) {
        return error as Error;
      }
    });
    const [address, setAddress] = React.useState("/");
    React.useEffect(() => {
      if (app instanceof Error) return;
      const unsubscribe = app.subscribe(() => setAddress(app.path));
      void app.visit(app.start ?? "/");
      return unsubscribe;
    }, [app]);
    if (app instanceof Error) return h("p", { role: "alert", style: { color: "#c00" } }, app.message);
    return h(
      Fragment,
      null,
      h(
        "form",
        {
          onSubmit: (event: React.FormEvent) => {
            event.preventDefault();
            void app.visit(address.startsWith("/") ? address : `/${address}`);
          },
          style: { display: "flex", gap: 8, marginBottom: 16 },
        },
        h("input", {
          "aria-label": "Address",
          value: address,
          onChange: (event: React.ChangeEvent<HTMLInputElement>) => setAddress(event.target.value),
          style: { flex: 1, minWidth: 0, fontFamily: "monospace", padding: "4px 10px", borderRadius: 999 },
        }),
        h("button", null, "Go"),
      ),
      h(app.View),
    );
  };
}
