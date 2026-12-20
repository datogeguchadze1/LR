# CodeCraft Implementation Plan

See ARCHITECTURE.md, DATABASE_SCHEMA.md, CURRICULUM_MAP.md, SECURITY.md, TESTING_STRATEGY.md and DEPLOYMENT.md for detail. Work is committed and pushed after every step.

## Environment (2026-12-17)

Windows 11, Node 24.21, npm 11.19, Supabase CLI via npx. Docker is not installed yet; it is needed for the local Supabase stack used by integration and E2E tests. Vercel CLI is not installed.

## Phases

1. **Foundation**: design tokens for Graphite + Electric Blue (light and dark, designed separately), SVG logo, icon and favicon, fonts (Inter + Noto Sans Georgian for text, JetBrains Mono for code), theme switching with system detection and persistence, i18n dictionaries, app shell, base components (button, input, dialog, tabs, toast, skeleton, empty state).
2. **Supabase infrastructure**: migrations for every table, RLS, storage buckets and policies, SQL functions (`is_admin`, `award_xp`, limit triggers), Supabase clients, `proxy.ts`, guards, admin bootstrap script.
3. **Public site and auth**: Welcome page with roadmap preview from the `public_roadmap` view, login, logout. (Invitation and password-reset emails were removed on 2026-12-18; the admin issues passwords.)
4. **Learning engine**: curriculum queries, three-column documentation layout, block renderer with Shiki, prerequisites, progress tracking, previous/next navigation, version info and last-updated display.
5. **Exercises and exams**: the 8 exercise types, browser test runner, progressive hints and solution reveal, quizzes and exams with server grading, attempt history and best scores.
6. **XP and dashboard**: XP rules and levels, award flow, learning progress (separate from XP), dashboard.
7. **Editor and playground**: Monaco served locally with ESLint and Prettier, browser HTML/CSS/JS mode with sandboxed preview and console, Node mode on WebContainers with file tree, terminal (xterm) and preview, capability detection and mobile fallback.
8. **Projects**: temporary workspace, permanent projects, manual save with Ctrl+S and unsaved-changes guard, signed uploads, ZIP import/export, limits.
9. **Notes, bookmarks, search**: Tiptap notes with autosave, folders, tags, notes library, bookmarks page, Ctrl+K search over content and the user's own notes and projects.
10. **Admin CMS**: content tree management, block editor, exercise and exam builders, references, preview, draft/publish, version history and restore, XP and level config, user management (create, suspend, reactivate, delete, reset password), statistics.
11. **Curriculum population**: batches as described in CURRICULUM_MAP.md, English and Georgian.
12. **Quality assurance**: test suites in TESTING_STRATEGY.md.
13. **Deployment**: Supabase and Vercel setup, production verification, PROJECT_STATUS.md.

## Needs from the owner

- Docker Desktop installed (local Supabase), or a Supabase test project.
- A Supabase production project and its keys.
- Vercel access for deployment.
- The admin email and password for the bootstrap.
- A decision on the WebContainers commercial license before commercial launch.

## Decision log

| Date       | Decision                                                          | Reason                                                                                   |
| ---------- | ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| 2026-12-17 | Next.js 16.5 with `proxy.ts`                                      | Current stable; middleware is deprecated in 16                                           |
| 2026-12-17 | Cookie-based locale, no locale segment in URLs                    | Private app, stable URLs                                                                 |
| 2026-12-17 | Lesson body as JSON block documents; Markdown as authoring source | One renderer for CMS and imported content, reviewable source in Git                      |
| 2026-12-17 | Server grading for deterministic types, browser grading for code  | No server-side code execution allowed; honest integrity limits                           |
| 2026-12-17 | Signed upload URLs for project files                              | Vercel request body limits; limits still checked on the server                           |
| 2026-12-17 | Postgres full-text search                                         | Modest corpus, RLS protects private results                                              |
| 2026-12-17 | COOP/COEP only on workspace routes                                | Keeps the rest of the app free of isolation restrictions                                 |
| 2026-12-17 | Cache Components disabled                                         | Nearly every page is per-user; cookies in the root layout would need Suspense everywhere |
| 2026-12-17 | Grading and XP in security-definer SQL functions                  | Students never write grades or XP rows; answer keys never leave the database             |
| 2026-12-17 | Code runs in a Worker inside an opaque-origin sandboxed iframe    | No access to cookies or the app; timeouts remove the iframe and stop infinite loops      |
| 2026-12-17 | Monaco served from `public/vendor`                                | Cross-origin isolated pages cannot load it from a CDN                                    |
| 2026-12-17 | Completion rules list required exercises by slug                  | Stable across environments and readable in content files                                 |
| 2026-12-18 | High-contrast syntax themes                                       | The default GitHub light theme failed WCAG 4.5:1 on code                                 |
| 2026-12-18 | Directions without lessons are shown as "in preparation"          | Full roadmap visible without presenting unwritten content as complete                    |
