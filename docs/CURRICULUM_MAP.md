# CodeCraft Curriculum Map

Hierarchy: Direction > Module > Topic > Lesson. Every direction is open to every student (Structured Freedom); prerequisites are shown as recommendations. Every lesson has objectives, prerequisites, a beginner layer, a deep technical layer, code examples, real-world use, common mistakes, a knowledge check where relevant, official references and related lessons. Both English and Georgian are written independently with the same coverage; Georgian keeps programming terms in English and explains them.

## Stage 1: Core (13 directions)

1. **Web Foundations**: how the web works (clients, servers, DNS, URLs), HTML document structure and semantics, forms, CSS selectors, cascade and specificity, box model, Flexbox and Grid, responsive design, accessibility basics, developer tools.
2. **JavaScript Fundamentals**: running JavaScript, values and types, variables (`let`, `const`, `var`), operators, control flow, loops, strings, numbers and `Math`, arrays and array methods, basic functions, errors and `try/catch`.
3. **Language Semantics and Runtime**: type coercion and equality, `typeof` and type checks, hoisting and the temporal dead zone, strict mode, primitives vs references, copying, garbage collection and memory, the engine pipeline (parsing, JIT, V8 overview), specification basics (ECMA-262 terms).
4. **Functions, Scope and Closures**: declarations vs expressions, arrow functions, parameters, rest/spread, execution contexts, lexical environments and the scope chain, closures and retained references, `this` binding rules, `call`/`apply`/`bind`, higher-order functions, currying, recursion.
5. **Objects, Prototypes and OOP**: object literals, property descriptors, destructuring, prototypes and the prototype chain, constructor functions, classes (fields, private `#`, static, inheritance), composition vs inheritance, `Symbol`, iterators and generators, `Map`/`Set`/`WeakMap`/`WeakRef`, JSON, `Proxy` and `Reflect`.
6. **Browser, DOM and Web APIs**: the DOM tree, selecting and changing elements, events (propagation, delegation), forms and validation, rendering pipeline (layout, paint), Web Storage, `fetch` in the browser, timers, `IntersectionObserver`/`ResizeObserver`, Canvas basics, History API.
7. **Asynchronous JavaScript and the Event Loop**: synchronous vs asynchronous code, callbacks, Promises, chaining and combinators, `async`/`await`, error handling, the call stack, task and microtask queues, rendering steps, `AbortController`, Web Workers, async iteration.
8. **Modules, npm and Build Tooling**: script loading, ES modules (static and dynamic import), CommonJS and interop, npm and `package.json`, semver and lockfiles, scripts, bundlers and Vite, transpiling, linting and formatting, Git fundamentals for developers.
9. **Node.js and Server-side JavaScript**: the Node.js runtime and its event loop, modules in Node, `fs` and `path`, `process` and environment, `EventEmitter`, Buffers and streams, the `http` module, building a small server, error handling, configuration.
10. **HTTP, Networking and REST APIs**: HTTP messages, methods and status codes, headers and caching, cookies and sessions, CORS, REST design, JSON APIs, authentication (sessions, tokens), input validation, WebSockets and server-sent events, building and consuming an API.
11. **Testing and Debugging**: debugging with DevTools and Node inspector, reading stack traces, unit tests, assertions, test doubles, integration and end-to-end tests, test-driven development, coverage and its limits.
12. **Security, Performance and Software Architecture**: OWASP Top 10 for JavaScript apps, XSS, CSRF, injection, secrets handling, dependency risk, performance measurement (Web Vitals, profiling), memory leaks, caching, code organisation, design patterns, SOLID in JavaScript, clean code and refactoring.
13. **Algorithms and Data Structures**: complexity (Big O), arrays and strings techniques, linked lists, stacks and queues, hash tables, recursion, sorting, searching, trees and BSTs, heaps, graphs (BFS, DFS, shortest paths), dynamic programming, greedy algorithms.

Recommended order: 1 > 2 > 3 > 4 > 5 > 6 > 7 > 8 > 9 > 10 > 11 > 12, with 13 alongside from direction 4 onward.

## Stage 2: Specializations

- **TypeScript**: type system basics, types vs interfaces, unions and narrowing, generics, utility types, mapped and conditional types, modules and declaration files, `tsconfig`, typing real projects.
- **React**: components and JSX, props and state, events, hooks (`useState`, `useEffect`, `useRef`, `useMemo`, custom hooks), lifecycle concepts, forms, Context, state management, performance, component architecture, testing, a real application.
- **Next.js**: App Router, Server and Client Components, routing and layouts, data fetching, Server Actions, Route Handlers, rendering strategies, caching, authentication, deployment, full-stack architecture.
- **Python** (three directions: Fundamentals, Advanced Python, Python for Data): starts from zero without prerequisites, with notes for readers who know JavaScript; real Python in the browser, NumPy and pandas.
- **C#** (three directions: C# Fundamentals, Advanced C#, Building with .NET): starts from zero without prerequisites, with notes for readers who know JavaScript; the real compiler and .NET in the browser.
- **SQL and Databases**: starts from zero; queries, joins, subqueries, window functions, table design, changes, indexes and transactions on real PostgreSQL in the browser.
- **Ecosystem (added after the three above)**: Vite and modern tooling in depth, Express-style APIs, databases from JavaScript, Web performance deep dive.

## Interactive visualizations

Event loop (call stack, task queue, microtask queue), closures and lexical environments, prototype chain, DOM tree, heap and stack, garbage collection, sorting, searching, recursion, trees, graphs (BFS/DFS), dynamic programming. Each supports play, pause, restart, step forward/back and a description of every step.

## Projects

Every module ends with at least one guided or independent project with automated checks. The Core ends with a Capstone: a full-stack task manager (browser client, Node.js API, tests) evaluated by automated tests.

## Population plan and tracking

Content is authored in `src/content/<locale>/<direction>/...` and imported in batches. Each lesson tracks completeness per locale (`draft`/`published`). Batch order: directions 2, 4, 7 first (they are the heart of the platform and host the key visualizations), then the rest of the core, then specializations. `docs/PROJECT_STATUS.md` reports which directions are fully populated in each language. Directions that are not yet populated are shown as "in preparation", never as complete.
