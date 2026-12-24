# CodeCraft Database Schema

All tables live in the `public` schema unless noted, have RLS enabled, and are created only by files in `supabase/migrations/`.

## Enums

- `app_role`: `admin`, `student`
- `account_status`: `active`, `suspended`
- `locale`: `en`, `ka`
- `track_kind`: `core`, `specialization`
- `content_status`: `draft`, `published`, `archived`
- `difficulty`: `beginner`, `intermediate`, `advanced`, `expert`
- `exercise_type`: `coding`, `multiple_choice`, `fill_blanks`, `debugging`, `predict_output`, `refactoring`, `challenge`, `real_world`
- `exam_kind`: `quick_quiz`, `topic`, `practical`, `final`
- `xp_source`: `exercise`, `exam`, `project`, `lesson`

## Identity

| Table           | Key columns                                                                                     | Notes                                                                                                                                                                                           |
| --------------- | ----------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `profiles`      | `id` (= auth.users.id), `display_name`, `avatar_path`, `role app_role`, `status account_status` | Created by trigger on `auth.users` insert. Partial unique index `one_admin` on `(role) where role = 'admin'`. A trigger rejects changes to `role`/`status` unless the caller is `service_role`. |
| `user_settings` | `user_id`, `locale`, `theme` (`system`/`light`/`dark`), `learning_prefs jsonb`                  | Owner read/write.                                                                                                                                                                               |
| `app_config`    | `key`, `value jsonb`                                                                            | `admin_bootstrapped`, default exam threshold. Admin read/write; students read selected keys.                                                                                                    |

## Curriculum

| Table                     | Key columns                                                                                                                                                                                                           |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `directions`              | `id`, `slug`, `kind track_kind`, `position`, `icon`, `status`                                                                                                                                                         |
| `direction_translations`  | `direction_id`, `locale`, `title`, `summary`                                                                                                                                                                          |
| `modules`                 | `id`, `direction_id`, `slug`, `position`, `status`                                                                                                                                                                    |
| `module_translations`     | `module_id`, `locale`, `title`, `summary`                                                                                                                                                                             |
| `topics`                  | `id`, `module_id`, `slug`, `position`, `status`                                                                                                                                                                       |
| `topic_translations`      | `topic_id`, `locale`, `title`, `summary`                                                                                                                                                                              |
| `lessons`                 | `id`, `topic_id`, `slug`, `position`, `difficulty`, `estimated_minutes`, `completion_rule jsonb`, `status`, `content_version int`, `published_at`, `updated_at`                                                       |
| `lesson_translations`     | `lesson_id`, `locale`, `title`, `summary`, `objectives text[]`, `body jsonb` (block document), `version_info jsonb` (applicable versions, compatibility notes), `search tsvector` (generated), `status`, `updated_at` |
| `lesson_prerequisites`    | `lesson_id`, `prerequisite_lesson_id` (recommendation only)                                                                                                                                                           |
| `direction_prerequisites` | `direction_id`, `prerequisite_direction_id`                                                                                                                                                                           |
| `lesson_related`          | `lesson_id`, `related_lesson_id`                                                                                                                                                                                      |
| `references`              | `id`, `lesson_id`, `title`, `url`, `source` (MDN, ECMA-262, Node.js, ...), `position`                                                                                                                                 |
| `content_versions`        | `id`, `entity_type`, `entity_id`, `locale`, `snapshot jsonb`, `created_at`, `note`                                                                                                                                    | Written on every publish; restore copies a snapshot back into a draft. |

Draft/publish: the `status` on each row is the published state; unpublished edits live in `content_drafts (entity_type, entity_id, locale, data jsonb)` until published.

`completion_rule` example: `{ "read": true, "knowledgeCheck": true, "exercises": ["<exercise slug>"] }` (or `"all"`).

## Exercises

| Table                   | Key columns                                                                                                                | Visibility                                                    |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| `exercises`             | `id`, `lesson_id`, `type`, `difficulty`, `position`, `xp_reward`, `bonus_rule jsonb`, `status`                             | authenticated                                                 |
| `exercise_translations` | `exercise_id`, `locale`, `title`, `prompt jsonb`, `starter_code`, `hints text[]`                                           | authenticated (hints served one at a time by a server action) |
| `exercise_tests`        | `exercise_id`, `name`, `kind` (`unit`/`static`), `code`, `position`, `mandatory`                                           | authenticated (needed to run tests in the browser)            |
| `exercise_answer_keys`  | `exercise_id`, `answer jsonb`                                                                                              | admin only; used by server grading for deterministic types    |
| `exercise_solutions`    | `exercise_id`, `locale`, `solution_code`, `explanation jsonb`                                                              | admin only; revealed via server action                        |
| `exercise_progress`     | `user_id`, `exercise_id`, `status` (`attempted`/`passed`), `best_result jsonb`, `solution_revealed bool`, `hints_used int` | owner read; writes via server action                          |

## Exams

| Table                  | Key columns                                                                                                                                        | Visibility                                    |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| `question_banks`       | `id`, `scope` (direction/module/topic id), `title`                                                                                                 | authenticated                                 |
| `questions`            | `id`, `bank_id`, `type`, `difficulty`, `options jsonb`, `prompt jsonb` per locale via `question_translations`                                      | prompts readable only through an exam attempt |
| `question_answer_keys` | `question_id`, `correct jsonb`, `explanation jsonb`                                                                                                | admin only                                    |
| `exams`                | `id`, `kind`, `scope_id`, `question_count`, `pass_threshold` (default 70), `shuffle_answers`, `xp_reward`, `status`                                | authenticated                                 |
| `exam_attempts`        | `id`, `user_id`, `exam_id`, `question_ids uuid[]`, `option_orders jsonb`, `answers jsonb`, `score numeric`, `passed`, `started_at`, `submitted_at` | owner read                                    |
| `exam_best_scores`     | view: best score per user and exam                                                                                                                 | owner                                         |

## Progress and XP

| Table             | Key columns                                                                                       | Notes                                                                                                                                               |
| ----------------- | ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `lesson_progress` | `user_id`, `lesson_id`, `read_at`, `knowledge_check_passed_at`, `completed_at`, `last_visited_at` | Completion computed by server from `completion_rule`.                                                                                               |
| `xp_rules`        | `key`, `base jsonb` (per type and difficulty), `bonus jsonb`                                      | Admin-editable.                                                                                                                                     |
| `xp_levels`       | `level`, `min_xp`                                                                                 | Admin-editable thresholds.                                                                                                                          |
| `xp_transactions` | `id`, `user_id`, `source xp_source`, `source_id`, `amount`, `reason`, `created_at`                | Unique `(user_id, source, source_id)`. Insert only via `award_xp()` (security definer, executable by `service_role` only). No update/delete grants. |
| `user_xp`         | view: total XP and level per user                                                                 |                                                                                                                                                     |

## Personal tools

| Table                          | Key columns                                                                                                               |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| `bookmarks`                    | `user_id`, `target_type` (`lesson`/`doc`/`resource`), `target_id` or `url`, `title`, `created_at`                         |
| `note_folders`                 | `id`, `user_id`, `name`, `parent_id`                                                                                      |
| `notes`                        | `id`, `user_id`, `lesson_id` (nullable), `folder_id`, `title`, `body jsonb`, `body_text`, `search tsvector`, `updated_at` |
| `note_tags` / `note_tag_links` | `id`, `user_id`, `name` / `note_id`, `tag_id`                                                                             |
| `projects`                     | `id`, `user_id`, `name`, `kind` (`browser`/`node`), `total_bytes`, `created_at`, `updated_at`                             |
| `project_files`                | `project_id`, `path`, `size_bytes`, `sha256`, `storage_path`, `updated_at`                                                |
| `recent_lessons`               | derived from `lesson_progress.last_visited_at`                                                                            |

Guided projects use separate tables:

| Table                        | Main columns                                                                                                          |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `learning_projects`          | `id`, `direction_id`, `slug`, `kind`, `runtime`, `difficulty`, `estimated_minutes`, `xp_reward`, `position`, `status` |
| `learning_project_tests`     | `project_id`, `step`, `name`, `kind`, `code`, `mandatory`                                                             |
| `learning_project_solutions` | `project_id`, `step`, `code`; readable by the admin only                                                              |
| `learning_project_progress`  | `user_id`, `project_id`, `status`, `code`, `solution_revealed`                                                        |

Students change their progress only through `save_project_code`, `record_project_run` and `reveal_project_solution`.

Limits enforced in SQL: a `before insert` trigger on `projects` rejects the 21st project of a user; `project_files` changes recompute `projects.total_bytes` and reject totals over 50 MB (52,428,800 bytes).

## Storage

- `project-files` (private): object path `<user_id>/<project_id>/<file path>`. Students may read objects under their own `<user_id>/` prefix. Writes happen through signed upload URLs issued by the server after limit checks. The admin UI never lists or reads this bucket.
- `avatars` (public read): path `<user_id>/avatar.<ext>`, owner write, 2 MB limit, image MIME types only.

## Policy summary

- Published curriculum rows: readable by `authenticated`. The public Welcome page reads only direction/module titles via the `public_roadmap` view (no lesson bodies).
- Drafts, answer keys, solutions, version history, user lists: admin only (`is_admin()` checks `profiles.role` for `auth.uid()`).
- Student-owned tables: `user_id = auth.uid()` for select/insert/update/delete; inserts set `user_id` by default `auth.uid()` and policies check it.
- Admin can read profiles, progress, exam attempts and XP totals for statistics, but has no policy on `projects`, `project_files`, `notes` or storage `project-files`.
