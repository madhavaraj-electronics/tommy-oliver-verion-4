import type {
  Goal,
  Habit,
  Reminder,
  Responsibility,
  Routine,
  StudyActivity,
  Task,
  TaskRecurrence,
  TimeBlock,
} from '@/types';

const LOCAL_OWNER_KEY = 'workspace_local_user_id';

export function getWorkspaceOwnerId(): string {
  const existing = localStorage.getItem(LOCAL_OWNER_KEY);
  if (existing) return existing;
  const id = `local-${crypto.randomUUID()}`;
  localStorage.setItem(LOCAL_OWNER_KEY, id);
  return id;
}

export function toISODate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDays(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(y, (m || 1) - 1, (d || 1) + days);
  return toISODate(date);
}

export function addMonths(isoDate: string, months: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(y, (m || 1) - 1 + months, d || 1);
  return toISODate(date);
}

export function nextDateForRecurrence(isoDate: string, recurrence: TaskRecurrence): string {
  const base = isoDate && /^\d{4}-\d{2}-\d{2}$/.test(isoDate) ? isoDate : toISODate(new Date());
  if (recurrence === 'daily') return addDays(base, 1);
  if (recurrence === 'weekly') return addDays(base, 7);
  if (recurrence === 'monthly') return addMonths(base, 1);
  return base;
}

export function getWeekStart(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(y, (m || 1) - 1, d || 1);
  const day = date.getDay(); // 0 = Sun, 1 = Mon
  const offset = day === 0 ? -6 : 1 - day;
  date.setDate(date.getDate() + offset);
  return toISODate(date);
}

export function formatShortDate(isoDate: string): string {
  if (!isoDate) return 'No due date';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate;
  const today = toISODate(new Date());
  if (isoDate === today) return 'Today';
  if (isoDate === addDays(today, 1)) return 'Tomorrow';
  if (isoDate === addDays(today, -1)) return 'Yesterday';
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

export function minutesToTime(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(totalMinutes)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatTime12h(hhmm: string): string {
  if (!hhmm || !hhmm.includes(':')) return hhmm;
  const [rawH, rawM] = hhmm.split(':').map(Number);
  if (Number.isNaN(rawH) || Number.isNaN(rawM)) return hhmm;
  const period = rawH >= 12 ? 'PM' : 'AM';
  const hour12 = rawH % 12 === 0 ? 12 : rawH % 12;
  return `${hour12}:${String(rawM).padStart(2, '0')} ${period}`;
}

export function blockDurationMinutes(block: Pick<TimeBlock, 'startTime' | 'endTime'>): number {
  return Math.max(0, timeToMinutes(block.endTime) - timeToMinutes(block.startTime));
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins === 0 ? `${hrs}h` : `${hrs}h ${mins}m`;
}

export function findOverlaps(blocks: TimeBlock[]): Set<string> {
  const overlapping = new Set<string>();
  const byDate = new Map<string, TimeBlock[]>();
  for (const block of blocks) {
    const list = byDate.get(block.date) ?? [];
    list.push(block);
    byDate.set(block.date, list);
  }
  byDate.forEach((dayBlocks) => {
    const sorted = [...dayBlocks].sort(
      (a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime)
    );
    for (let i = 0; i < sorted.length; i++) {
      for (let j = i + 1; j < sorted.length; j++) {
        if (timeToMinutes(sorted[j].startTime) < timeToMinutes(sorted[i].endTime)) {
          overlapping.add(sorted[i].id);
          overlapping.add(sorted[j].id);
        } else {
          break;
        }
      }
    }
  });
  return overlapping;
}

export function findNextOpenSlot(
  blocks: TimeBlock[],
  date: string,
  durationMinutes: number
): { startTime: string; endTime: string } {
  const dayBlocks = blocks
    .filter((b) => b.date === date)
    .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

  let cursor = 9 * 60; // 09:00 default
  const dayEnd = 21 * 60;

  for (const block of dayBlocks) {
    const bStart = timeToMinutes(block.startTime);
    const bEnd = timeToMinutes(block.endTime);
    if (cursor + durationMinutes <= bStart) {
      return {
        startTime: minutesToTime(cursor),
        endTime: minutesToTime(cursor + durationMinutes),
      };
    }
    if (bEnd > cursor) {
      cursor = bEnd + 15; // 15m breathing buffer
    }
  }

  const start = Math.min(cursor, dayEnd - Math.min(durationMinutes, 60));
  return {
    startTime: minutesToTime(start),
    endTime: minutesToTime(Math.min(22 * 60, start + durationMinutes)),
  };
}

export function readStoredList<T>(key: string, seedFactory: () => T[]): T[] {
  const raw = localStorage.getItem(key);
  if (!raw) {
    const seeded = seedFactory();
    localStorage.setItem(key, JSON.stringify(seeded));
    return seeded;
  }
  try {
    return JSON.parse(raw) as T[];
  } catch {
    return [];
  }
}

export function writeStoredList<T>(key: string, items: T[]): void {
  localStorage.setItem(key, JSON.stringify(items));
}

export function seedTasks(_ownerId: string): Task[] {
  void _ownerId;
  return [];
}

export function seedTimeBlocks(_ownerId: string): TimeBlock[] {
  void _ownerId;
  return [];
}

export function seedGoals(_ownerId: string): Goal[] {
  void _ownerId;
  return [];
}

export function formatGoalTarget(targetDate?: string, fallbackTarget?: string): string {
  if (targetDate && /^\d{4}-\d{2}-\d{2}$/.test(targetDate)) {
    const [y, m, d] = targetDate.split('-').map(Number);
    const date = new Date(y, (m || 1) - 1, d || 1);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }
  return fallbackTarget?.trim() || 'No target';
}

export function seedRoutines(_ownerId: string): Routine[] {
  void _ownerId;
  return [];
}

export function seedStudyActivities(_ownerId: string): StudyActivity[] {
  void _ownerId;
  return [];
}

export function seedResponsibilities(_ownerId: string): Responsibility[] {
  void _ownerId;
  return [];
}

export function seedReminders(_ownerId: string): Reminder[] {
  void _ownerId;
  return [];
}

export function seedHabits(_ownerId: string): Habit[] {
  void _ownerId;
  return [];
}
