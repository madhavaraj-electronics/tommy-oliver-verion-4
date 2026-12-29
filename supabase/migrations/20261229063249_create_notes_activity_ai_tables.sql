/*
# Journal + history tables: notes, activity_logs, ai_conversations

1. New Tables
- `notes` — journal entries and free-form notes.
  - `id`, `user_id` (standard ownership), `title` (NOT NULL)
  - `content` (text, plain text only — never rendered as HTML in the app)
  - `tags` (text array, default empty)
  - `created_at`, `updated_at`
- `activity_logs` — a history feed of what the user did.
  - `id`, `user_id`, `action` (text, NOT NULL — e.g. 'task_completed')
  - `entity_type` (text: task/project/note/goal/habit/event)
  - `entity_id` (uuid, optional pointer to the affected row)
  - `metadata` (jsonb, optional extra details)
  - `created_at` (no updated_at — history rows are never edited)
- `ai_conversations` — saved AI chat messages, grouped into threads.
  - `id`, `user_id`
  - `conversation_id` (uuid, NOT NULL — groups messages belonging to one chat thread;
    NOT a foreign key, so threads live purely as a grouping value)
  - `role` (text: user/assistant/system)
  - `content` (text, NOT NULL)
  - `created_at`
- `ai_chats` — one row per chat thread, holding its title.
  - `id`, `user_id`, `title` (default 'New conversation')
  - `created_at`, `updated_at`
  - ai_conversations.conversation_id references this table ON DELETE CASCADE so
    deleting a thread removes its messages.

2. Security
- RLS enabled on all four tables; owner-scoped policies `TO authenticated`
  checking `auth.uid() = user_id`.
- activity_logs: insert + select + delete only (history is never updated in place).
- ai_conversations: insert + select + delete (messages are immutable once written).
- Grants: authenticated only, matching each table's policies.

3. Indexes
- notes: user_id, (user_id, updated_at DESC) for "recent notes".
- activity_logs: (user_id, created_at DESC) for the feed.
- ai_conversations: (user_id, conversation_id, created_at) for loading a thread.
- ai_chats: (user_id, updated_at DESC) for the thread list.

4. Notes
- No destructive operations; safe to re-run.
*/

CREATE TABLE IF NOT EXISTS public.notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  content text,
  tags text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  action text NOT NULL,
  entity_type text CHECK (entity_type IN ('task', 'project', 'note', 'goal', 'habit', 'event')),
  entity_id uuid,
  metadata jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.ai_chats (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT 'New conversation',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.ai_conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  conversation_id uuid NOT NULL REFERENCES public.ai_chats(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notes_user ON public.notes (user_id);
CREATE INDEX IF NOT EXISTS idx_notes_user_updated ON public.notes (user_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_logs_user_created
  ON public.activity_logs (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_conversations_thread
  ON public.ai_conversations (user_id, conversation_id, created_at);
CREATE INDEX IF NOT EXISTS idx_ai_chats_user_updated
  ON public.ai_chats (user_id, updated_at DESC);

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['notes', 'ai_chats'] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS set_updated_at ON public.%I', t);
    EXECUTE format(
      'CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.%I
       FOR EACH ROW EXECUTE FUNCTION public.set_updated_at()', t
    );
  END LOOP;
END $$;

ALTER TABLE public.notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_conversations ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.notes TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.activity_logs TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_chats TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.ai_conversations TO authenticated;

-- notes
DROP POLICY IF EXISTS "select_own_notes" ON public.notes;
CREATE POLICY "select_own_notes" ON public.notes FOR SELECT
TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_notes" ON public.notes;
CREATE POLICY "insert_own_notes" ON public.notes FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_notes" ON public.notes;
CREATE POLICY "update_own_notes" ON public.notes FOR UPDATE
TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_notes" ON public.notes;
CREATE POLICY "delete_own_notes" ON public.notes FOR DELETE
TO authenticated USING (auth.uid() = user_id);

-- activity_logs
DROP POLICY IF EXISTS "select_own_activity_logs" ON public.activity_logs;
CREATE POLICY "select_own_activity_logs" ON public.activity_logs FOR SELECT
TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_activity_logs" ON public.activity_logs;
CREATE POLICY "insert_own_activity_logs" ON public.activity_logs FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_activity_logs" ON public.activity_logs;
CREATE POLICY "delete_own_activity_logs" ON public.activity_logs FOR DELETE
TO authenticated USING (auth.uid() = user_id);

-- ai_chats (threads)
DROP POLICY IF EXISTS "select_own_ai_chats" ON public.ai_chats;
CREATE POLICY "select_own_ai_chats" ON public.ai_chats FOR SELECT
TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_ai_chats" ON public.ai_chats;
CREATE POLICY "insert_own_ai_chats" ON public.ai_chats FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_ai_chats" ON public.ai_chats;
CREATE POLICY "update_own_ai_chats" ON public.ai_chats FOR UPDATE
TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_ai_chats" ON public.ai_chats;
CREATE POLICY "delete_own_ai_chats" ON public.ai_chats FOR DELETE
TO authenticated USING (auth.uid() = user_id);

-- ai_conversations (messages)
DROP POLICY IF EXISTS "select_own_ai_conversations" ON public.ai_conversations;
CREATE POLICY "select_own_ai_conversations" ON public.ai_conversations FOR SELECT
TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_ai_conversations" ON public.ai_conversations;
CREATE POLICY "insert_own_ai_conversations" ON public.ai_conversations FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_ai_conversations" ON public.ai_conversations;
CREATE POLICY "delete_own_ai_conversations" ON public.ai_conversations FOR DELETE
TO authenticated USING (auth.uid() = user_id);
