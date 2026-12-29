import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { getWorkspaceOwnerId } from '@/lib/workspaceData';
import type { Note, NoteInput } from '@/types';

export const NOTE_CATEGORIES = [
  'Documentation',
  'Planning',
  'Work',
  'Ideas',
  'Meeting',
  'Study',
  'Personal',
  'General',
];

const LOCAL_NOTES_PREFIX = 'workspace_notes_';
const PREBUILT_NOTE_IDS = new Set(['n1', 'n2', 'n3']);
const NOTES_CLEANUP_KEY = 'workspace_prebuilt_notes_cleared_v1';

type BadgeTone = 'accent' | 'blue' | 'amber' | 'pink' | 'green' | 'neutral';

export function getNoteCategoryTone(category: string): BadgeTone {
  const key = category.toLowerCase();
  if (key === 'documentation') return 'accent';
  if (key === 'planning') return 'green';
  if (key === 'work' || key === 'meeting') return 'blue';
  if (key === 'ideas' || key === 'study') return 'amber';
  if (key === 'personal') return 'pink';
  return 'neutral';
}

interface SupabaseNoteRow {
  id: string;
  user_id: string;
  title: string;
  content: string | null;
  tags: string[] | null;
  category?: string | null;
  project_id?: string | null;
  pinned?: boolean | null;
  created_at: string;
  updated_at: string;
}

async function getOwnerSession(): Promise<{ userId: string; mode: 'supabase' | 'local' }> {
  if (isSupabaseConfigured) {
    const { data, error } = await supabase.auth.getUser();
    if (!error && data.user) {
      return { userId: data.user.id, mode: 'supabase' };
    }
  }
  return { userId: getWorkspaceOwnerId(), mode: 'local' };
}

function mapRowToNote(row: SupabaseNoteRow): Note {
  const category = row.category?.trim() || 'General';
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    body: row.content ?? '',
    category,
    tag: category,
    projectId: row.project_id ?? '',
    tags: Array.isArray(row.tags) ? row.tags : [],
    pinned: Boolean(row.pinned),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function readLocalNotes(ownerId: string): Note[] {
  const key = `${LOCAL_NOTES_PREFIX}${ownerId}`;
  const raw = localStorage.getItem(key);
  if (!raw) {
    localStorage.setItem(key, JSON.stringify([]));
    localStorage.setItem(NOTES_CLEANUP_KEY, '1');
    return [];
  }
  try {
    const parsed = JSON.parse(raw) as Note[];
    let owned = parsed
      .filter((n) => !n.userId || n.userId === ownerId)
      .map((n) => {
        const category = n.category || n.tag || 'General';
        return {
          ...n,
          category,
          tag: category,
          projectId: n.projectId ?? '',
          tags: Array.isArray(n.tags) ? n.tags : [],
          pinned: Boolean(n.pinned),
        };
      });
    if (!localStorage.getItem(NOTES_CLEANUP_KEY)) {
      owned = owned.filter((n) => !PREBUILT_NOTE_IDS.has(n.id));
      localStorage.setItem(key, JSON.stringify(owned));
      localStorage.setItem(NOTES_CLEANUP_KEY, '1');
    }
    return owned;
  } catch {
    return [];
  }
}

function writeLocalNotes(ownerId: string, notes: Note[]): void {
  const key = `${LOCAL_NOTES_PREFIX}${ownerId}`;
  localStorage.setItem(key, JSON.stringify(notes));
}

export async function listNotes(): Promise<Note[]> {
  const { userId, mode } = await getOwnerSession();

  if (mode === 'supabase') {
    const { data, error } = await supabase
      .from('notes')
      .select('*')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false });

    if (error) {
      throw new Error(error.message);
    }
    return ((data ?? []) as SupabaseNoteRow[]).map(mapRowToNote);
  }

  return readLocalNotes(userId);
}

export async function createNoteRecord(input: NoteInput): Promise<Note> {
  const { userId, mode } = await getOwnerSession();
  const category = input.category.trim() || 'General';
  const tags = input.tags.map((t) => t.trim()).filter(Boolean);
  const payload = {
    title: input.title.trim(),
    content: input.body,
    category,
    project_id: input.projectId || null,
    tags,
    pinned: input.pinned,
  };

  if (mode === 'supabase') {
    const { data, error } = await supabase
      .from('notes')
      .insert({ ...payload, user_id: userId })
      .select('*')
      .single();

    if (error) {
      throw new Error(error.message);
    }
    return mapRowToNote(data as SupabaseNoteRow);
  }

  const now = new Date().toISOString();
  const created: Note = {
    id: crypto.randomUUID(),
    userId,
    title: payload.title,
    body: payload.content,
    category,
    tag: category,
    projectId: input.projectId || '',
    tags,
    pinned: input.pinned,
    createdAt: now,
    updatedAt: now,
  };
  const current = readLocalNotes(userId);
  writeLocalNotes(userId, [created, ...current]);
  return created;
}

export async function updateNoteRecord(id: string, input: Partial<NoteInput>): Promise<Note> {
  const { userId, mode } = await getOwnerSession();

  if (mode === 'supabase') {
    const patch: Record<string, unknown> = {};
    if (input.title !== undefined) patch.title = input.title.trim();
    if (input.body !== undefined) patch.content = input.body;
    if (input.category !== undefined) patch.category = input.category.trim() || 'General';
    if (input.projectId !== undefined) patch.project_id = input.projectId || null;
    if (input.tags !== undefined) patch.tags = input.tags.map((t) => t.trim()).filter(Boolean);
    if (input.pinned !== undefined) patch.pinned = input.pinned;

    const { data, error } = await supabase
      .from('notes')
      .update(patch)
      .eq('id', id)
      .eq('user_id', userId)
      .select('*')
      .single();

    if (error) {
      throw new Error(error.message);
    }
    return mapRowToNote(data as SupabaseNoteRow);
  }

  const current = readLocalNotes(userId);
  const existing = current.find((n) => n.id === id);
  if (!existing) {
    throw new Error('Note not found.');
  }
  const nextCategory =
    input.category !== undefined ? input.category.trim() || 'General' : existing.category;
  const updated: Note = {
    ...existing,
    title: input.title !== undefined ? input.title.trim() : existing.title,
    body: input.body !== undefined ? input.body : existing.body,
    category: nextCategory,
    tag: nextCategory,
    projectId: input.projectId !== undefined ? input.projectId : existing.projectId,
    tags:
      input.tags !== undefined ? input.tags.map((t) => t.trim()).filter(Boolean) : existing.tags,
    pinned: input.pinned !== undefined ? input.pinned : existing.pinned,
    updatedAt: new Date().toISOString(),
  };
  writeLocalNotes(
    userId,
    current.map((n) => (n.id === id ? updated : n))
  );
  return updated;
}

export async function deleteNoteRecord(id: string): Promise<void> {
  const { userId, mode } = await getOwnerSession();

  if (mode === 'supabase') {
    const { error } = await supabase
      .from('notes')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) {
      throw new Error(error.message);
    }
    return;
  }

  const current = readLocalNotes(userId);
  writeLocalNotes(
    userId,
    current.filter((n) => n.id !== id)
  );
}

export function formatNoteTimestamp(iso?: string): string {
  if (!iso) return 'Just now';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() === now.getFullYear() ? undefined : 'numeric',
  });
}
