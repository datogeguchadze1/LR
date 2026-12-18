# CodeCraft Architecture

## Overview

CodeCraft is one Next.js 16 (App Router) application written in strict TypeScript, deployed on Vercel, backed by Supabase (Postgres, Auth, Storage). Code runs in the learner's browser: a sandboxed iframe or Web Worker for browser JavaScript, and StackBlitz WebContainers for Node.js.

```
Browser
  Next.js pages (RSC + client components)
  Monaco editor, xterm terminal, Tiptap editors
  Sandboxed iframe / Worker (browser JS, exercise tests)
  WebContainer (Node.js, desktop Chromium first)
        |
        | HTTPS (cookies carry the Supabase session)
        v
Vercel: Next.js server
  proxy.ts (session refresh, route gating, suspended-account check)
  Server Components (read via user-scoped Supabase client, RLS applies)
  Server Actions / Route Handlers (writes, grading, XP, admin)
  Admin-only module using the Supabase secret key (server-only)
        |
        v
Supabase
  Postgres + RLS (all tables), SQL functions for XP and grading
  Auth (email + password, admin-issued passwords, signup disabled)
  Storage (private bucket for project files, public bucket for avatars)
```

## Key versions (checked 2026-12-17)

| Package                              | Version    | Note                                                                           |
| ------------------------------------ | ---------- | ------------------------------------------------------------------------------ |
| next                                 | 16.5.3     | App Router, Turbopack, `proxy.ts` replaces `middleware.ts`, async request APIs |
| react / react-dom                    | 19.3.1     |                                                                                |
| @supabase/supabase-js                | 2.120.x    |                                                                                |
| @supabase/ssr                        | 0.12.x     | cookie-based sessions, `getAll`/`setAll`                                       |
| @webcontainer/api                    | 1.6.x      | one booted instance per page, `teardown()` before reboot                       |
| monaco-editor + @monaco-editor/react | 0.58 / 4.7 | served from our own origin (needed under COEP)                                 |
| @tiptap/*                            | 3.x        | notes and CMS rich text                                                        |
| tailwindcss                          | 4.x        | design tokens via CSS variables                                                |
| zod                                  | 4.x        | input validation at every server boundary                                      |
| vitest / @playwright/test            | 5.x / 1.66 | unit + integration / E2E                                                       |

## Source layout

```
src/
  app/
    (public)/            Welcome page, login, auth callbacks
    (app)/               Authenticated student area (dashboard, learn, ...)
    (workspace)/         Playground and projects (cross-origin isolated)
    admin/               Admin CMS (admin role only)
    api/                 Route handlers (project upload signing, search, ...)
  components/            Presentational, reusable UI (no data access)
  features/<domain>/     Domain modules: server queries, actions, client hooks
  lib/
    supabase/            browser, server, proxy and admin (secret key) clients
    i18n/                dictionaries and locale resolution
    auth/                session + role guards
  content/               Curriculum source (Markdown) and importer
supabase/
  migrations/            SQL migrations (the only way the schema changes)
  seed.sql               Non-content seed data (levels, XP rules)
tests/
  unit/ integration/ e2e/
```

Business logic (XP rules, scoring, completion, ZIP validation, progress) lives in plain TypeScript modules under `src/features/*/logic` with no React or Supabase imports, so it is unit-testable.

## Data access rules

1. Server Components read through the user-scoped client (publishable key + user cookies), so RLS decides what is visible.
2. All writes go through Server Actions or Route Handlers that validate input with zod and call `requireUser()` / `requireAdmin()`.
3. The secret-key client lives in `src/lib/supabase/admin.ts`, imports `server-only`, and is used only for: admin user management, the admin bootstrap, XP awards, and signing storage uploads after limit checks.
4. XP is granted only by the `award_xp` SQL function, which only `service_role` may execute.

## Rendering lesson content

Lessons are stored as a structured block document (JSON) per locale. Block types: heading, paragraph (inline marks), list, code (language, filename, runnable flag), callout (note/warning/version), layer (beginner | deep), visualization (id + params), knowledge check (question ids), exercise (id), references, table. The server renders blocks to React; code is highlighted on the server with Shiki. The CMS edits the same JSON through Tiptap with custom nodes. Curriculum source is authored as Markdown with small directives under `src/content/` and converted to blocks by an import script, so content can be reviewed in Git and imported in batches.

## Cross-origin isolation

WebContainers need `SharedArrayBuffer`, which requires `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp`. These headers are applied only to `/playground` and `/projects/*` so the rest of the app can load third-party resources normally. Because COOP is applied on document load, links into the workspace use full-page navigation, and the workspace checks `crossOriginIsolated` at runtime. Monaco, fonts and workers are served from our origin.

## Internationalisation

Locales: `en` (default) and `ka`. The locale is stored in a cookie and, for signed-in users, in `user_settings`. UI strings live in typed dictionaries; lesson content is stored per locale and authored independently. Code, identifiers and code comments are always English.

## Major decisions

- **No locale in URLs**: the platform is private; SEO for locales is not needed and URLs stay stable.
- **Client-side grading for code**: no external or server-side code execution (by spec). Deterministic question types (multiple choice, fill in the blanks, predict the output, quiz/exam questions) are graded on the server. See SECURITY.md for the integrity limits.
- **Signed uploads for projects**: Vercel function bodies are limited to a few MB, so the server checks limits and issues signed upload URLs; the browser uploads directly; the server verifies the stored sizes on commit.
- **Postgres full-text search** instead of an external search service: content is modest in size, and RLS keeps private notes private automatically.
