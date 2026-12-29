/*
# Add priority and category columns to projects

1. Schema changes
- Adds `priority` text column ('low', 'medium', 'high', 'urgent'), default 'medium'.
- Adds `category` text column, default 'General'.

2. Indexes
- `projects(user_id, priority)` for priority filtering.
- `projects(user_id, category)` for category filtering.

3. Notes
- Idempotent (IF NOT EXISTS) and refreshes PostgREST schema cache.
*/

ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS priority text NOT NULL DEFAULT 'medium'
    CHECK (priority IN ('low', 'medium', 'high', 'urgent'));

ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS category text NOT NULL DEFAULT 'General';

CREATE INDEX IF NOT EXISTS idx_projects_user_priority
  ON public.projects (user_id, priority);

CREATE INDEX IF NOT EXISTS idx_projects_user_category
  ON public.projects (user_id, category);

NOTIFY pgrst, 'reload schema';
