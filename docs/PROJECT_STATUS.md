# CodeCraft Project Status

Last updated: 2026-12-18. This document reports what exists and what was actually verified. Nothing here is described as complete unless it was tested.

## Summary

| Area                               | Status                                                                                                                                                           |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Platform features (phases 1 to 10) | Built and tested locally                                                                                                                                         |
| Curriculum content                 | 3 full lessons in English and Georgian; 16 directions defined; most lessons not yet written                                                                      |
| Automated tests                    | 104 unit, 43 database integration, 24 end-to-end tests. Unit tests last run 2026-12-18 after the Storage cache fix; the end-to-end suite was not re-run after it |
| Production build                   | Succeeds; key flows re-tested against `next start`                                                                                                               |
| Deployment                         | Test deployment live at https://codecraft-kappa-ten.vercel.app (2026-12-18); admin account and email not set up                                                  |
| Commercial use                     | Blocked until a WebContainers commercial license is confirmed                                                                                                    |

## Completed and tested features

Each item below was exercised in Chromium against the local Supabase stack, and most are covered by the E2E suite (`tests/e2e`).

- Public Welcome page with roadmap from the database; signed-out visitors are redirected away from private pages.
- Email and password sign-in; public signup is disabled (`enable_signup = false`, integration-tested).
- Exactly one admin: unique index, column-level grants, idempotent `npm run admin:bootstrap` (second run is a no-op).
- Admin creates students (set-password email), invites students (invitation email, password setup, dashboard), suspends (sign-in refused), reactivates, sends password resets and deletes accounts including Storage files. Verified with real emails in Mailpit.
- Learning engine: three-column documentation layout, course navigation, table of contents, beginner and deep layers, server-highlighted code, runnable snippets, references, compatibility notes, previous/next, completion rules.
- Exercises (all eight types), progressive hints, solution reveal disabling XP, knowledge checks and exams graded in Postgres, practical exams, attempt history and best score.
- XP: awarded only by database functions, once per source (tested by replay), configurable rules and levels, no balance editing. Dashboard keeps XP separate from learning progress.
- Playground: Monaco with ESLint and Prettier, browser preview with console, Node.js mode on WebContainers (server preview verified on dev and production builds in Chromium), capability detection and mobile fallback.
- Projects: create, rename, delete, manual save (button and Ctrl+S), unsaved warnings, 20-project and 50 MB limits (database-enforced), ZIP import/export with zip-slip, symlink and zip-bomb protection, single-file download, privacy (other students get 404).
- Notes with autosave, folders, tags and lesson grouping; bookmarks; Ctrl+K search over lessons, exercises and the user's own notes and projects (cross-user leakage tested).
- Admin CMS: curriculum tree, lesson block editor with Markdown source, preview, drafts, publish with version snapshots, history restore, exercise builder with solution verification, question banks, exam builder, XP settings, student statistics.
- Documentation index (by direction and A to Z), light and dark themes, English and Georgian UI, responsive layouts (no horizontal overflow at 390 px), WCAG 2.2 AA axe checks on key pages in both themes.

## Curriculum content

| Direction                                        | Status                                                                                     |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------ |
| 4. Functions, Scope and Closures                 | Closures lesson: en + ka, visualization, 4 exercises, quiz, quick quiz and practical exam  |
| 7. Asynchronous JavaScript and the Event Loop    | Event Loop lesson: en + ka, visualization, 4 exercises, quiz                               |
| 13. Algorithms and Data Structures               | Elementary Sorting lesson: en + ka, 2 visualizations, 3 exercises, quiz                    |
| All other directions, TypeScript, React, Next.js | Defined (titles, summaries, prerequisites); lessons not written; shown as "in preparation" |

The full module plan is in `docs/CURRICULUM_MAP.md`. Content is authored in `src/content` and imported with `npm run content:import`. Every exercise's reference solution is run against its tests by `tests/unit/content-exercises.test.ts`.

Visualizations implemented: closures, event loop, sorting (bubble, selection, insertion). Not yet implemented: call stack, prototype chain, DOM tree, heap and stack, garbage collection, binary search, recursion, tree and graph traversal, dynamic programming. The importer rejects lessons that reference a visualization that does not exist.

## Known limitations

- **Grading integrity for code**: code exercises and practical exams run their tests in the student's browser (no server-side execution, by design). The server checks that every mandatory test is reported as passed but cannot prove the tests ran. A student could fake their own XP for code exercises. Deterministic questions and exams are graded on the server and are not affected.
- **WebContainers**: full support targets desktop Chromium browsers. Firefox, Safari and mobile get a clear message and the browser workspace instead. Native Node.js add-ons and some system APIs are unavailable.
- **Browser workspace imports**: relative ES module imports between files are inlined as `data:` URLs; dynamic import specifiers built at runtime are not resolved.
- **Projects store text files only**; ZIP import skips binary files and reports them.
- **Search** uses PostgreSQL full-text search with English stemming and simple prefix matching for Georgian.
- **Suspension** takes effect immediately for new requests; an access token already issued stays valid until it expires (at most one hour) but every server action and learning function also checks the account status.

## Test deployment

Live since 2026-12-18 on Vercel (project `codecraft`, Dublin) and Supabase Free (project `codecraft`, eu-west-1). Migrations and curriculum are applied, and public signup is refused.

Checked on the live site in Chromium with a temporary student, since deleted: sign-in, redirects for signed-out visitors, students blocked from admin pages, exercise XP, a server-graded quiz, project save and reload, and the Node.js workspace (cross-origin isolated, server preview shown).

Fixed during this check: hosted Storage returned an older copy of a project file after a save. Loads now bypass every cache (`tests/unit/project-load.test.ts`).

## Pending external setup

1. Admin account: run `npm run admin:bootstrap` with production values.
2. Custom SMTP, then push the email templates. Supabase Free refuses custom templates with the built-in sender, and the app's invitation and password-reset links depend on them, so treat both as not working until then.
3. Connect the GitHub repository to Vercel if pushes should deploy automatically; deploys are currently made with `vercel deploy --prod`.
4. Preview deployments have no environment variables, so that they cannot touch production data.

## Required credentials

`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` (server only), `NEXT_PUBLIC_SITE_URL`, and for the one-time bootstrap `ADMIN_EMAIL` and `ADMIN_PASSWORD`. SMTP credentials are configured in the Supabase dashboard.

## Licensing and costs

- WebContainers require a commercial license from StackBlitz for for-profit production use (https://webcontainers.io/enterprise). Nothing has been purchased. CodeCraft is not cleared for commercial production until the owner confirms the license.
- Supabase Free has no automatic daily backups; daily backups and point-in-time recovery need a paid plan. Database backups do not include Storage files. See `docs/DEPLOYMENT.md`.
- Vercel Hobby is for non-commercial use. Check current plans on the providers' pricing pages.

## Production readiness

Ready for a private pilot with the existing content once deployed and verified. Not ready for a full launch: most of the curriculum still has to be written in both languages, the remaining visualizations are missing, and the WebContainers license must be resolved for commercial use.
