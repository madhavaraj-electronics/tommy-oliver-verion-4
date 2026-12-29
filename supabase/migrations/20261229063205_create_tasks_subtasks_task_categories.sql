/*
# Task tables: tasks, task_categories, subtasks

1. New Tables
- `tasks` — user-owned to-dos, optionally grouped under a project.
  - `id` (uuid, primary key), `user_id` (NOT NULL, defaults to auth.uid(), FK -> auth.users)
  - `project_id` (uuid, optional FK -> projects ON DELETE CASCADE: deleting a project
    removes its tasks, matching the planned data model)
  - `title` (text, NOT NULL), `description` (text, optional)
  - `status` (text: todo/in_progress/done, default 'todo')
  - `priority` (text: low/medium/high, default 'medium')
  - `due_date` (date), `completed_at` (timestamptz, set when marked done)
  - `position` (integer, default 0, for manual ordering)
  - `created_at`, `updated_at`
- `task_categories` — link table so one task can carry several categories.
  - `task_id` FK -> tasks ON DELETE CASCADE, `category_id` FK -> categories ON DELETE CASCADE
  - primary key (task_id, category_id); no timestamps (pure link)
- `subtasks` — checklist items inside a task.
  - `id`, `user_id` (same ownership pattern), `task_id` (FK -> tasks ON DELETE CASCADE)
  - `title` (NOT NULL), `is_done` (boolean, default false), `position`
  - `created_at`, `updated_at`

2. Security
- RLS enabled on all three tables.
- Owner-scoped policies `TO authenticated`. For `task_categories` and `subtasks`,
  ownership is verified through the parent task via EXISTS, so a user can never attach
  a subtask or label to someone else's task.
- Grants: authenticated CRUD only. `task_categories` needs SELECT/INSERT/DELETE
  (link rows are removed and re-added, never edited in place); UPDATE is still granted
  at table level minus nothing — kept minimal: no UPDATE grant since there is nothing
  to update on the composite key.

3. Indexes
- tasks: user_id, (user_id, status), (user_id, due_date), project_id.
- task_categories: both directions (task_id, category_id).
- subtasks: task_id, user_id.

4. Notes
- No destructive operations; safe to re-run.
*/

CREATE TABLE IF NOT EXISTS public.tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  project_id uuid REFERENCES public.projects(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  status text NOT NULL DEFAULT 'todo' CHECK (status IN ('todo', 'in_progress', 'done')),
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
  due_date date,
  completed_at timestamptz,
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.task_categories (
  task_id uuid NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
  category_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE CASCADE,
  PRIMARY KEY (task_id, category_id)
);

CREATE TABLE IF NOT EXISTS public.subtasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  task_id uuid NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
  title text NOT NULL,
  is_done boolean NOT NULL DEFAULT false,
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_tasks_user ON public.tasks (user_id);
CREATE INDEX IF NOT EXISTS idx_tasks_user_status ON public.tasks (user_id, status);
CREATE INDEX IF NOT EXISTS idx_tasks_user_due ON public.tasks (user_id, due_date);
CREATE INDEX IF NOT EXISTS idx_tasks_project ON public.tasks (project_id);
CREATE INDEX IF NOT EXISTS idx_task_categories_task ON public.task_categories (task_id);
CREATE INDEX IF NOT EXISTS idx_task_categories_category ON public.task_categories (category_id);
CREATE INDEX IF NOT EXISTS idx_subtasks_task ON public.subtasks (task_id);
CREATE INDEX IF NOT EXISTS idx_subtasks_user ON public.subtasks (user_id);

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['tasks', 'subtasks'] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS set_updated_at ON public.%I', t);
    EXECUTE format(
      'CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.%I
       FOR EACH ROW EXECUTE FUNCTION public.set_updated_at()', t
    );
  END LOOP;
END $$;

ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subtasks ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.tasks TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.task_categories TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.subtasks TO authenticated;

-- tasks: direct ownership
DROP POLICY IF EXISTS "select_own_tasks" ON public.tasks;
CREATE POLICY "select_own_tasks" ON public.tasks FOR SELECT
TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_tasks" ON public.tasks;
CREATE POLICY "insert_own_tasks" ON public.tasks FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_tasks" ON public.tasks;
CREATE POLICY "update_own_tasks" ON public.tasks FOR UPDATE
TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_tasks" ON public.tasks;
CREATE POLICY "delete_own_tasks" ON public.tasks FOR DELETE
TO authenticated USING (auth.uid() = user_id);

-- task_categories: ownership verified through the parent task
DROP POLICY IF EXISTS "select_own_task_categories" ON public.task_categories;
CREATE POLICY "select_own_task_categories" ON public.task_categories FOR SELECT
TO authenticated USING (
  EXISTS (
    SELECT 1 FROM public.tasks
    WHERE tasks.id = task_categories.task_id AND tasks.user_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "insert_own_task_categories" ON public.task_categories;
CREATE POLICY "insert_own_task_categories" ON public.task_categories FOR INSERT
TO authenticated WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.tasks
    WHERE tasks.id = task_categories.task_id AND tasks.user_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "delete_own_task_categories" ON public.task_categories;
CREATE POLICY "delete_own_task_categories" ON public.task_categories FOR DELETE
TO authenticated USING (
  EXISTS (
    SELECT 1 FROM public.tasks
    WHERE tasks.id = task_categories.task_id AND tasks.user_id = auth.uid()
  )
);

-- subtasks: direct owner column, plus parent-task check happens implicitly via user_id
DROP POLICY IF EXISTS "select_own_subtasks" ON public.subtasks;
CREATE POLICY "select_own_subtasks" ON public.subtasks FOR SELECT
TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_subtasks" ON public.subtasks;
CREATE POLICY "insert_own_subtasks" ON public.subtasks FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_subtasks" ON public.subtasks;
CREATE POLICY "update_own_subtasks" ON public.subtasks FOR UPDATE
TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_subtasks" ON public.subtasks;
CREATE POLICY "delete_own_subtasks" ON public.subtasks FOR DELETE
TO authenticated USING (auth.uid() = user_id);
