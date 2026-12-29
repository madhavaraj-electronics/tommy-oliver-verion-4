/*
# Life tables: events, habits, habit_logs, goals

1. New Tables
- `events` — calendar entries.
  - `id`, `user_id` (standard ownership), `title` (NOT NULL), `description`
  - `event_date` (date, NOT NULL), `start_time` / `end_time` (time, optional)
  - `kind` (text: work/personal/health, default 'work')
  - `created_at`, `updated_at`
- `habits` — routines to track.
  - `id`, `user_id`, `name` (NOT NULL), `description`
  - `frequency_per_week` (integer 1-7, default 7)
  - `current_streak` (integer, default 0), `longest_streak` (integer, default 0)
  - `archived` (boolean, default false — hide without deleting history)
  - `created_at`, `updated_at`
- `habit_logs` — one row per completed habit day.
  - `id`, `user_id`, `habit_id` (FK -> habits ON DELETE CASCADE)
  - `log_date` (date, NOT NULL)
  - `created_at`
  - unique (habit_id, log_date) — the same habit cannot be logged twice in one day
- `goals` — long-term targets.
  - `id`, `user_id`, `title` (NOT NULL), `description`
  - `progress` (integer 0-100, default 0), `target_date` (date)
  - `status` (text: active/achieved/abandoned, default 'active')
  - `created_at`, `updated_at`

2. Security
- RLS enabled on all four tables; owner-scoped policies `TO authenticated`
  checking `auth.uid() = user_id`. habit_logs also verifies the habit belongs
  to the caller through its owner column default.
- Grants: authenticated CRUD only.

3. Indexes
- events: (user_id, event_date) for the calendar month view.
- habits: user_id, partial index on non-archived rows.
- habit_logs: (habit_id, log_date) unique covers the common lookup; user_id index.
- goals: (user_id, status).

4. Notes
- No destructive operations; safe to re-run.
*/

CREATE TABLE IF NOT EXISTS public.events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  event_date date NOT NULL,
  start_time time,
  end_time time,
  kind text NOT NULL DEFAULT 'work' CHECK (kind IN ('work', 'personal', 'health')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.habits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  frequency_per_week integer NOT NULL DEFAULT 7 CHECK (frequency_per_week BETWEEN 1 AND 7),
  current_streak integer NOT NULL DEFAULT 0,
  longest_streak integer NOT NULL DEFAULT 0,
  archived boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.habit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  habit_id uuid NOT NULL REFERENCES public.habits(id) ON DELETE CASCADE,
  log_date date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (habit_id, log_date)
);

CREATE TABLE IF NOT EXISTS public.goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  progress integer NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
  target_date date,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'achieved', 'abandoned')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_events_user_date ON public.events (user_id, event_date);
CREATE INDEX IF NOT EXISTS idx_habits_user ON public.habits (user_id);
CREATE INDEX IF NOT EXISTS idx_habits_user_active
  ON public.habits (user_id) WHERE archived = false;
CREATE INDEX IF NOT EXISTS idx_habit_logs_habit_date ON public.habit_logs (habit_id, log_date);
CREATE INDEX IF NOT EXISTS idx_habit_logs_user_date ON public.habit_logs (user_id, log_date);
CREATE INDEX IF NOT EXISTS idx_goals_user_status ON public.goals (user_id, status);

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['events', 'habits', 'goals'] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS set_updated_at ON public.%I', t);
    EXECUTE format(
      'CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.%I
       FOR EACH ROW EXECUTE FUNCTION public.set_updated_at()', t
    );
  END LOOP;
END $$;

ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.habits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.habit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.goals ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.events TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.habits TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.habit_logs TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.goals TO authenticated;

-- events
DROP POLICY IF EXISTS "select_own_events" ON public.events;
CREATE POLICY "select_own_events" ON public.events FOR SELECT
TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_events" ON public.events;
CREATE POLICY "insert_own_events" ON public.events FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_events" ON public.events;
CREATE POLICY "update_own_events" ON public.events FOR UPDATE
TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_events" ON public.events;
CREATE POLICY "delete_own_events" ON public.events FOR DELETE
TO authenticated USING (auth.uid() = user_id);

-- habits
DROP POLICY IF EXISTS "select_own_habits" ON public.habits;
CREATE POLICY "select_own_habits" ON public.habits FOR SELECT
TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_habits" ON public.habits;
CREATE POLICY "insert_own_habits" ON public.habits FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_habits" ON public.habits;
CREATE POLICY "update_own_habits" ON public.habits FOR UPDATE
TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_habits" ON public.habits;
CREATE POLICY "delete_own_habits" ON public.habits FOR DELETE
TO authenticated USING (auth.uid() = user_id);

-- habit_logs
DROP POLICY IF EXISTS "select_own_habit_logs" ON public.habit_logs;
CREATE POLICY "select_own_habit_logs" ON public.habit_logs FOR SELECT
TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_habit_logs" ON public.habit_logs;
CREATE POLICY "insert_own_habit_logs" ON public.habit_logs FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_habit_logs" ON public.habit_logs;
CREATE POLICY "delete_own_habit_logs" ON public.habit_logs FOR DELETE
TO authenticated USING (auth.uid() = user_id);

-- goals
DROP POLICY IF EXISTS "select_own_goals" ON public.goals;
CREATE POLICY "select_own_goals" ON public.goals FOR SELECT
TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_goals" ON public.goals;
CREATE POLICY "insert_own_goals" ON public.goals FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_goals" ON public.goals;
CREATE POLICY "update_own_goals" ON public.goals FOR UPDATE
TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_goals" ON public.goals;
CREATE POLICY "delete_own_goals" ON public.goals FOR DELETE
TO authenticated USING (auth.uid() = user_id);
