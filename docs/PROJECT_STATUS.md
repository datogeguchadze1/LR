# CodeCraft Project Status

Last updated: 2026-12-23. This document reports what exists and what was actually verified. Nothing here is described as complete unless it was tested.

## Summary

| Area                               | Status                                                                                                               |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Platform features (phases 1 to 10) | Built and tested locally                                                                                             |
| Curriculum content                 | Directions 1 to 23 complete (172 lessons, English and Georgian), including 24 Python, 24 C# and 10 SQL lessons       |
| Automated tests                    | 2557 unit tests passing locally on 2026-12-23; 43 database integration and 27 end-to-end tests passing on 2026-12-18 |
| Production build                   | Succeeds; key flows re-tested against `next start`                                                                   |
| Deployment                         | Test deployment live at https://codecraft-kappa-ten.vercel.app (2026-12-18); admin account and email not set up      |
| Commercial use                     | Not planned: the site is for the owner's personal use                                                                |

## Completed and tested features

Each item below was exercised in Chromium against the local Supabase stack, and most are covered by the E2E suite (`tests/e2e`).

- Public Welcome page with roadmap from the database. Lessons are open to everyone without an account (since 2026-12-25): guests read every lesson and run code exercises, but answers are not graded and nothing is saved. Signed-out visitors are redirected away from every other page.
- Email and password sign-in; public signup is disabled (`enable_signup = false`, integration-tested).
- Exactly one admin: unique index, column-level grants, idempotent `npm run admin:bootstrap` (second run is a no-op).
- Admin creates students and resets passwords with a generated password shown once (no email), suspends (sign-in refused), reactivates and deletes accounts including Storage files.
- Learning engine: three-column documentation layout, course navigation, table of contents, beginner and deep layers, server-highlighted code, runnable snippets, references, compatibility notes, previous/next, completion rules.
- Exercises (all eight types), progressive hints, solution reveal disabling XP, knowledge checks and exams graded in Postgres, practical exams, attempt history and best score.
- XP: awarded only by database functions, once per source (tested by replay), configurable rules and levels, no balance editing. Dashboard keeps XP separate from learning progress.
- Guided projects (`/learn/projects`): programs built in 5 or 6 steps, each with its own tests, hints and solution. A step opens when the required tests of the steps before it pass, the code is saved automatically, and XP is awarded once unless a solution was revealed. Seven projects: todo API, route planner, typed cart (TypeScript), expense tracker (React), log analyser (Python), library (C#), shop dashboard (SQL).
- Playground: Monaco with ESLint and Prettier, browser preview with console, Node.js mode on WebContainers (server preview verified on dev and production builds in Chromium), capability detection and mobile fallback.
- Projects: create, rename, delete, manual save (button and Ctrl+S), unsaved warnings, 20-project and 50 MB limits (database-enforced), ZIP import/export with zip-slip, symlink and zip-bomb protection, single-file download, privacy (other students get 404).
- Notes with autosave, folders, tags and lesson grouping; bookmarks; Ctrl+K search over lessons, exercises and the user's own notes and projects (cross-user leakage tested).
- Admin CMS: curriculum tree, lesson block editor with Markdown source, preview, drafts, publish with version snapshots, history restore, exercise builder with solution verification, question banks, exam builder, XP settings, student statistics.
- Documentation index (by direction and A to Z), light and dark themes, English and Georgian UI, responsive layouts (no horizontal overflow at 360 px, tested on every main page in both languages), WCAG 2.2 AA axe checks on key pages in both themes.

## Curriculum content

| Direction          | Status                                                                                                                       |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| 1 to 13 (the core) | All 90 planned lessons written: en + ka, exercises, quiz and quick quiz                                                      |
| 14. TypeScript     | All 7 planned lessons written; exercises are type-checked in the browser with the compiler bundled in Monaco                 |
| 15. React          | All 9 planned lessons written; exercises run with real React and Testing Library in the sandboxed iframe, with a preview     |
| 16. Next.js        | All 8 planned lessons written; exercises run in a simulation of the App Router inside the sandbox, not in the real framework |
| 17 to 19. Python   | All 24 planned lessons written; exercises run on real Python (Pyodide) in the sandbox                                        |
| 20 to 22. C#       | All 24 planned lessons written; exercises run on real .NET with the real compiler in the sandbox                             |
| 23. SQL            | All 10 planned lessons written; exercises run on real PostgreSQL (PGlite) in the sandbox                                     |

Progress per lesson is tracked in `docs/LESSON_PLAN.md`. The full module plan is in `docs/CURRICULUM_MAP.md`. Content is authored in `src/content` and imported with `npm run content:import`. Every exercise's reference solution is run against its tests by `tests/unit/content-exercises.test.ts`.

Guided projects live in `src/content/directions/<direction>/projects/*.yaml`. `tests/unit/content-projects.test.ts` and `content-projects-react.test.ts` check that the solution of every step passes, and that the code before it does not. `node scripts/dev/guided.mjs` finishes every project in a real browser.

All 13 planned visualizations are implemented: event loop, call stack, closures, prototype chain, DOM tree, heap and stack, garbage collection, sorting (bubble, selection, insertion), binary search, recursion, tree traversal (preorder, inorder, postorder, level), graph traversal (BFS, DFS) and dynamic programming. `tests/unit/visualizations.test.ts` runs the code shown in the ten newer ones and compares it with their steps. `node scripts/dev/pages-360.mjs --steps <lesson>` clicks through them at 360px. The importer rejects lessons that reference a visualization that does not exist.

## Known limitations

- **Grading integrity for code**: code exercises and practical exams run their tests in the student's browser (no server-side execution, by design). The server checks that every mandatory test is reported as passed but cannot prove the tests ran. A student could fake their own XP for code exercises. Deterministic questions and exams are graded on the server and are not affected.
- **WebContainers**: full support targets desktop Chromium browsers. Firefox, Safari and mobile get a clear message and the browser workspace instead. Native Node.js add-ons and some system APIs are unavailable.
- **Browser workspace imports**: relative ES module imports between files are inlined as `data:` URLs; dynamic import specifiers built at runtime are not resolved.
- **Next.js exercises are simulated**: `src/features/runner/next-sim.ts` follows the documentation of Next.js 16.5 but leaves out prefetching, hydration, parallel and intercepting routes, and real networking.
- **Python runs without threads, subprocesses and keyboard input**: `input()` raises an error, `asyncio` uses a loop of its own (`src/features/runner/python-harness.py`), and NumPy and pandas are downloaded from the Pyodide CDN when a lesson imports them. The playground and projects do not run Python.
- **C# runs in one thread**: `Thread`, blocking waits such as `Task.Result` on unfinished tasks, network access and ASP.NET Core are unavailable in the sandbox. The first run downloads about 13 MB and takes several seconds. The runtime is built locally with the .NET SDK (`node scripts/build-csharp.mjs`) and committed in `runner/csharp/dist`, because Vercel and CI have no .NET.
- **SQL has one connection**: the database in the sandbox (PGlite, PostgreSQL 19) starts with a fresh sample shop on every run, so locks and waiting between sessions are explained in the lessons but cannot be run. The first run downloads the database (`public/vendor/pglite`).
- **Projects store text files only**; ZIP import skips binary files and reports them.
- **Search** uses PostgreSQL full-text search with English stemming and simple prefix matching for Georgian.
- **Suspension** takes effect immediately for new requests; an access token already issued stays valid until it expires (at most one hour) but every server action and learning function also checks the account status.

## Test deployment

Live since 2026-12-18 on Vercel (project `codecraft`, Dublin) and Supabase Free (project `codecraft`, eu-west-1). Migrations and curriculum are applied, and public signup is refused.

Checked on the live site in Chromium with a temporary student, since deleted: sign-in, redirects for signed-out visitors, students blocked from admin pages, exercise XP, a server-graded quiz, project save and reload, and the Node.js workspace (cross-origin isolated, server preview shown).

Fixed during this check: hosted Storage returned an older copy of a project file after a save. Loads now bypass every cache (`tests/unit/project-load.test.ts`).

## Pending external setup

1. Optional: custom SMTP and email templates. Only needed so that changing an email address in Settings works.
2. Connect the GitHub repository to Vercel if pushes should deploy automatically; deploys are currently made with `vercel deploy --prod`.
3. Preview deployments have no environment variables, so that they cannot touch production data.

## Required credentials

`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` (server only), `NEXT_PUBLIC_SITE_URL`, and for the one-time bootstrap `ADMIN_EMAIL` and `ADMIN_PASSWORD`. SMTP credentials are configured in the Supabase dashboard.

## Licensing and costs

- WebContainers require a commercial license from StackBlitz for for-profit production use (https://webcontainers.io/enterprise). CodeCraft is for the owner's personal use (decided 2026-12-20), so none is needed. This changes if the site ever becomes commercial.
- Supabase Free has no automatic daily backups; daily backups and point-in-time recovery need a paid plan. Database backups do not include Storage files. See `docs/DEPLOYMENT.md`.
- Vercel Hobby is for non-commercial use. Check current plans on the providers' pricing pages.

## Production readiness

Ready for personal use with the existing content. Still open: the remaining visualizations.
