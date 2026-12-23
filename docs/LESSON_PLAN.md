# Lesson Plan

Working checklist of lesson slugs per direction. A box is ticked when the lesson is written in English and Georgian, verified and imported. TypeScript exercises use `runtime: typescript` with `types` tests (src/features/runner/type-check.ts). React exercises use `runtime: react` and Testing Library (src/features/runner/react-main.ts). Next.js exercises also use `runtime: react`: the code holds several files, each beginning with a line such as `// app/page.jsx`, and runs in a simulation of the App Router (src/features/runner/next-sim.ts). Tests use `app` (`visit`, `request`, `shell`, `action`, `cookies`, `advance`, `load`, `settle`).

Python exercises use `runtime: python` and run on real Python (src/features/runner/python-harness.py). Their tests are Python code with `expect_equal`, `expect_close`, `expect_raises`, `capture_output`, `printed`, `source` and `main`. A program may hold several files, each beginning with a line such as `# file: shapes.py`. Every lesson starts from zero and has a note "Coming from JavaScript". `tests/support/python-content.ts` runs every solution, snippet and predicted output.

### 1. Web Foundations

- [x] `how-the-web-works`
- [x] `html-structure`
- [x] `html-forms`
- [x] `css-basics`
- [x] `css-layout`
- [x] `responsive-and-accessible`
- [x] `developer-tools`

### 2. JavaScript Fundamentals

- [x] `variables`
- [x] `control-flow`
- [x] `strings-and-numbers`
- [x] `arrays`
- [x] `function-basics`
- [x] `errors`

### 3. Language Semantics and Runtime

- [x] `type-coercion`
- [x] `hoisting-and-strict-mode`
- [x] `values-and-references`
- [x] `memory-and-garbage-collection`
- [x] `javascript-engines`

### 4. Functions, Scope and Closures

- [x] `scope-and-execution-context`
- [x] `closures`
- [x] `this-binding`
- [x] `higher-order-functions`
- [x] `recursion`

### 5. Objects, Prototypes and OOP

- [x] `objects`
- [x] `destructuring-and-spread`
- [x] `prototypes`
- [x] `classes`
- [x] `composition-and-inheritance`
- [x] `iterators-and-generators`
- [x] `maps-and-sets`
- [x] `json-proxy-reflect`

### 6. Browser, DOM and Web APIs

- [x] `dom-basics`
- [x] `events`
- [x] `browser-forms`
- [x] `rendering-pipeline`
- [x] `web-storage`
- [x] `observers-and-history`
- [x] `canvas-basics`

### 7. Asynchronous JavaScript

- [x] `callbacks-and-timers`
- [x] `promises`
- [x] `async-await`
- [x] `event-loop`
- [x] `promise-combinators`
- [x] `abort-controller`
- [x] `web-workers`
- [x] `async-iteration`

### 8. Modules, npm and Tooling

- [x] `es-modules`
- [x] `commonjs-and-interop`
- [x] `npm-and-packages`
- [x] `bundlers-and-vite`
- [x] `linting-and-formatting`
- [x] `git-fundamentals`

### 9. Node.js

- [x] `node-runtime`
- [x] `files-and-paths`
- [x] `process-and-configuration`
- [x] `event-emitter`
- [x] `buffers-and-streams`
- [x] `http-server`

### 10. HTTP, Networking and APIs

- [x] `http-messages`
- [x] `caching-and-headers`
- [x] `cookies-and-sessions`
- [x] `cors`
- [x] `rest-api-design`
- [x] `authentication`
- [x] `realtime-communication`

### 11. Testing and Debugging

- [x] `debugging`
- [x] `unit-testing`
- [x] `test-doubles`
- [x] `integration-and-e2e`
- [x] `tdd-and-coverage`

### 12. Security, Performance and Architecture

- [x] `xss`
- [x] `csrf-and-injection`
- [x] `secrets-and-dependencies`
- [x] `web-performance`
- [x] `memory-leaks`
- [x] `design-patterns`
- [x] `solid-and-clean-code`

### 13. Algorithms and Data Structures

- [x] `big-o`
- [x] `array-and-string-techniques`
- [x] `linked-lists`
- [x] `stacks-and-queues`
- [x] `hash-tables`
- [x] `binary-search`
- [x] `elementary-sorting`
- [x] `efficient-sorting`
- [x] `trees`
- [x] `heaps`
- [x] `graphs`
- [x] `dynamic-programming`
- [x] `greedy-algorithms`

### 14. TypeScript

- [x] `ts-basics`
- [x] `types-and-interfaces`
- [x] `unions-and-narrowing`
- [x] `generics`
- [x] `utility-types`
- [x] `mapped-and-conditional-types`
- [x] `ts-modules-and-config`

### 15. React

- [x] `components-and-jsx`
- [x] `props-and-state`
- [x] `react-events-and-forms`
- [x] `use-effect`
- [x] `refs-and-memo`
- [x] `custom-hooks`
- [x] `context-and-state`
- [x] `react-performance`
- [x] `react-testing`

### 16. Next.js

- [x] `app-router`
- [x] `server-and-client-components`
- [x] `data-fetching`
- [x] `server-actions`
- [x] `route-handlers`
- [x] `rendering-and-caching`
- [x] `next-authentication`
- [x] `next-deployment`

### 17. Python Fundamentals

- [x] `python-variables`
- [x] `python-strings`
- [x] `python-control-flow`
- [ ] `python-lists-and-tuples`
- [ ] `python-dicts-and-sets`
- [ ] `python-functions`
- [ ] `python-comprehensions`
- [ ] `python-errors`
- [ ] `python-modules`
- [ ] `python-classes`

### 18. Advanced Python

- [ ] `python-iterators-and-generators`
- [ ] `python-decorators`
- [ ] `python-context-managers`
- [ ] `python-type-hints`
- [ ] `python-dataclasses`
- [ ] `python-async`
- [ ] `python-testing`
- [ ] `python-files-and-data-formats`

### 19. Python for Data

- [ ] `python-numpy-arrays`
- [ ] `python-numpy-calculations`
- [ ] `python-pandas-basics`
- [ ] `python-pandas-cleaning`
- [ ] `python-pandas-grouping`
- [ ] `python-data-project`
