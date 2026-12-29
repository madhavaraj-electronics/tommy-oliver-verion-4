import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { Project, ProjectInput, ProjectPriority, ProjectStatus } from '@/types';

export const PROJECT_COLORS = [
  '#4FD1C5',
  '#63B3ED',
  '#F6AD55',
  '#F687B3',
  '#68D391',
  '#B794F4',
  '#FC8181',
];

export const DEFAULT_CATEGORIES = [
  'General',
  'Design',
  'Engineering',
  'Marketing',
  'Product',
  'Operations',
  'Finance',
  'Personal',
];

const LOCAL_OWNER_KEY = 'workspace_local_user_id';
const LOCAL_PROJECTS_PREFIX = 'workspace_projects_';
const PREBUILT_PROJECT_IDS = new Set(['p1', 'p2', 'p3', 'p4', 'p5']);
const PROJECTS_CLEANUP_KEY = 'workspace_prebuilt_projects_cleared_v1';

function getOrCreateLocalOwnerId(): string {
  const existing = localStorage.getItem(LOCAL_OWNER_KEY);
  if (existing) return existing;
  const id = `local-${crypto.randomUUID()}`;
  localStorage.setItem(LOCAL_OWNER_KEY, id);
  return id;
}

async function getAuthenticatedUserId(): Promise<{ userId: string; mode: 'supabase' | 'local' }> {
  if (isSupabaseConfigured) {
    const { data, error } = await supabase.auth.getUser();
    if (!error && data.user) {
      return { userId: data.user.id, mode: 'supabase' };
    }
  }
  return { userId: getOrCreateLocalOwnerId(), mode: 'local' };
}

interface SupabaseProjectRow {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  priority?: ProjectPriority | null;
  category?: string | null;
  color: string;
  progress: number;
  due_date: string | null;
  created_at: string;
  updated_at: string;
}

function mapRowToProject(row: SupabaseProjectRow): Project {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    description: row.description ?? '',
    status: row.status,
    priority: row.priority ?? 'medium',
    category: row.category || 'General',
    color: row.color || '#4FD1C5',
    progress: row.progress ?? 0,
    dueDate: row.due_date ?? '',
    taskCount: {
      done: 0,
      total: 0,
    },
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function readLocalProjects(ownerId: string): Project[] {
  const key = `${LOCAL_PROJECTS_PREFIX}${ownerId}`;
  const raw = localStorage.getItem(key);
  if (!raw) {
    localStorage.setItem(key, JSON.stringify([]));
    localStorage.setItem(PROJECTS_CLEANUP_KEY, '1');
    return [];
  }
  try {
    const parsed = JSON.parse(raw) as Project[];
    let owned = parsed.filter((p) => p.userId === ownerId);
    if (!localStorage.getItem(PROJECTS_CLEANUP_KEY)) {
      owned = owned.filter((p) => !PREBUILT_PROJECT_IDS.has(p.id));
      localStorage.setItem(key, JSON.stringify(owned));
      localStorage.setItem(PROJECTS_CLEANUP_KEY, '1');
    }
    return owned;
  } catch {
    return [];
  }
}

function writeLocalProjects(ownerId: string, projects: Project[]): void {
  const key = `${LOCAL_PROJECTS_PREFIX}${ownerId}`;
  localStorage.setItem(key, JSON.stringify(projects));
}

export async function listProjects(): Promise<Project[]> {
  const { userId, mode } = await getAuthenticatedUserId();

  if (mode === 'supabase') {
    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(error.message);
    }
    return ((data ?? []) as SupabaseProjectRow[]).map(mapRowToProject);
  }

  return readLocalProjects(userId);
}

export async function createProject(input: ProjectInput): Promise<Project> {
  const { userId, mode } = await getAuthenticatedUserId();
  const normalizedProgress =
    input.status === 'done' ? 100 : Math.min(100, Math.max(0, Math.round(input.progress)));
  const payload = {
    name: input.name.trim(),
    description: input.description.trim(),
    status: input.status,
    priority: input.priority,
    category: input.category.trim() || 'General',
    color: input.color || '#4FD1C5',
    progress: normalizedProgress,
    due_date: input.dueDate || null,
  };

  if (mode === 'supabase') {
    const { data, error } = await supabase
      .from('projects')
      .insert({ ...payload, user_id: userId })
      .select('*')
      .single();

    if (error) {
      throw new Error(error.message);
    }
    return mapRowToProject(data as SupabaseProjectRow);
  }

  const now = new Date().toISOString();
  const created: Project = {
    id: crypto.randomUUID(),
    userId,
    name: payload.name,
    description: payload.description,
    status: payload.status,
    priority: payload.priority,
    category: payload.category,
    color: payload.color,
    progress: payload.progress,
    dueDate: input.dueDate || '',
    taskCount: { done: 0, total: 0 },
    createdAt: now,
    updatedAt: now,
  };
  const current = readLocalProjects(userId);
  writeLocalProjects(userId, [created, ...current]);
  return created;
}

export async function updateProject(id: string, input: ProjectInput): Promise<Project> {
  const { userId, mode } = await getAuthenticatedUserId();
  const normalizedProgress =
    input.status === 'done' ? 100 : Math.min(100, Math.max(0, Math.round(input.progress)));
  const payload = {
    name: input.name.trim(),
    description: input.description.trim(),
    status: input.status,
    priority: input.priority,
    category: input.category.trim() || 'General',
    color: input.color || '#4FD1C5',
    progress: normalizedProgress,
    due_date: input.dueDate || null,
  };

  if (mode === 'supabase') {
    const { data, error } = await supabase
      .from('projects')
      .update(payload)
      .eq('id', id)
      .eq('user_id', userId)
      .select('*')
      .single();

    if (error) {
      throw new Error(error.message);
    }
    return mapRowToProject(data as SupabaseProjectRow);
  }

  const current = readLocalProjects(userId);
  const existing = current.find((p) => p.id === id && p.userId === userId);
  if (!existing) {
    throw new Error('Project not found.');
  }
  const updated: Project = {
    ...existing,
    name: payload.name,
    description: payload.description,
    status: payload.status,
    priority: payload.priority,
    category: payload.category,
    color: payload.color,
    progress: payload.progress,
    dueDate: input.dueDate || '',
    updatedAt: new Date().toISOString(),
  };
  writeLocalProjects(
    userId,
    current.map((p) => (p.id === id ? updated : p))
  );
  return updated;
}

export async function deleteProject(id: string): Promise<void> {
  const { userId, mode } = await getAuthenticatedUserId();

  if (mode === 'supabase') {
    const { error } = await supabase
      .from('projects')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) {
      throw new Error(error.message);
    }
    return;
  }

  const current = readLocalProjects(userId);
  writeLocalProjects(
    userId,
    current.filter((p) => !(p.id === id && p.userId === userId))
  );
}

export function formatDeadline(dueDate: string): string {
  if (!dueDate) return 'No deadline';
  const parts = dueDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dueDate;
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() === new Date().getFullYear() ? undefined : 'numeric',
  });
}

export function getDeadlineState(
  dueDate: string,
  status: ProjectStatus
): 'none' | 'overdue' | 'soon' | 'normal' {
  if (!dueDate || status === 'done') return 'none';
  const parts = dueDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return 'none';
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(parts[0], parts[1] - 1, parts[2]);
  const diffDays = Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return 'overdue';
  if (diffDays <= 7) return 'soon';
  return 'normal';
}

export function formatTimestamp(iso?: string): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
