# Project memory

## Product intent & audience

- **Tommy Oliver** — AI-powered personal life & project management workspace.
- Single-user-per-account app; strict data isolation per user is a core requirement.
- Core domains: projects (with status), tasks (due dates, priority), notes/journal, AI assistant; habits/goals deferred to a later phase.
- Owner is a beginner — explanations should stay in simple language; project must remain modular, responsive, secure, beginner-friendly.
- Agreed stack: React + TypeScript (Vite), Tailwind CSS, Supabase (Postgres, auth, server functions), GitHub for version control.
- Agreed implementation phases: 1) Foundation ✅ → 2) Auth ✅ → 3) DB + Notes end-to-end → 4) Projects & Tasks + Dashboard → 5) AI Assistant → 6) Polish → 7) Launch prep.

## Brand personality & voice

- Calm, focused productivity feel (Linear/Notion reference); professional but approachable.
- In-app voice: friendly, encouraging, uncluttered.

## Visual design & UX direction

- Neutral palette with a single accent color; 8px spacing system; smooth transitions.
- Fully responsive: sidebar layout on desktop, bottom navigation on mobile.
- Shared components: layout shell, task/project cards, note editor, modals, empty states, loading spinners.
- Auth UX pattern established: loading spinners shown while session checks; clear error messages for failed sign-in.
- Empty/loading/error states treated as first-class; user text rendered as plain text only (no raw HTML).
- Avoid extra UI/icon/theme libraries; lucide-react icons per `.bolt/prompt`.

## Decisions, constraints & rationale

- Data model: `profiles`, `projects`, `tasks`, `notes`, `ai_chats`; every table carries `user_id`; tasks cascade-delete with their project.
- Row Level Security on every table with ownership-checking policies — primary safety net, verified via live tests (anonymous blocked, cross-user isolation confirmed).
- **Auth (Phase 2 complete):** Supabase email+password, tested live (8/8 checks passed). Includes registration, login, logout, password reset (email link + change-in-Settings), persistent sessions, and protected routes — all 11 pages require sign-in.
- **DB trigger auto-creates a profile row on every new signup** — chosen because direct Supabase signups (bypassing the app) would otherwise have no profile.
- Profile management lives in Settings: display name editing, initials, email, member-since date; sign-out button there.
- Architecture: browser → Supabase for CRUD; AI via a server-side Supabase Edge Function so the AI provider key stays server-only; AI never touches the DB directly — only a minimal structured context summary (e.g., today's tasks, active projects).
- AI conversations persisted to `ai_chats`; Phase 1 AI scope is Q&A chat about tasks/projects; later: project→task breakdown, note summaries, daily planning suggestions.
- Performance approach: paginated fetches, indexed filter columns.
- Keep dependencies minimal (no extra packages unless necessary).
- Secrets: AI keys only as encrypted server secrets, never client-side. Supabase auth credentials managed by Supabase — no secrets stored in app code or memory. Test accounts/scripts must be cleaned up after verification runs.

## Open questions & assumptions

- **Password-reset email currently uses Supabase's built-in dev sender** (delivers only to the owner's own email); a proper email sender must be configured at launch prep (Phase 7).
- AI provider undecided (OpenAI vs Anthropic vs other) — must be chosen before Phase 5; user supplies their own key as a server secret.
- Assumes single-user usage only (no sharing) for v1.
- Habit/goal tracking scope and shape not yet defined.
- Whether notes need rich text beyond simple formatting is unconfirmed.