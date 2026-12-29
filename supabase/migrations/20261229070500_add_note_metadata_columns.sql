/*
# Extend notes for categories, project-linked documentation, and pinning

1. Schema changes
- Adds `category` text column, default 'General'.
- Adds `project_id` uuid column referencing `public.projects(id) ON DELETE SET NULL`.
- Adds `pinned` boolean column, default false.

2. Indexes
- `notes(user_id, project_id)` for fast project-linked documentation lookup.
- `notes(user_id, category)` for category filtering.
*/

ALTER TABLE public.notes
  ADD COLUMN IF NOT EXISTS category text NOT NULL DEFAULT 'General';

ALTER TABLE public.notes
  ADD COLUMN IF NOT EXISTS project_id uuid REFERENCES public.projects(id) ON DELETE SET NULL;

ALTER TABLE public.notes
  ADD COLUMN IF NOT EXISTS pinned boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_notes_user_project
  ON public.notes (user_id, project_id);

CREATE INDEX IF NOT EXISTS idx_notes_user_category
  ON public.notes (user_id, category);

NOTIFY pgrst, 'reload schema';
