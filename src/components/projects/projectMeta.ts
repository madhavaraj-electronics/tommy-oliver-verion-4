import type { ProjectPriority, ProjectStatus } from '@/types';

export const STATUS_OPTIONS: { value: ProjectStatus; label: string; tone: 'accent' | 'blue' | 'amber' | 'green' }[] = [
  { value: 'planning', label: 'Planning', tone: 'blue' },
  { value: 'active', label: 'Active', tone: 'accent' },
  { value: 'paused', label: 'Paused', tone: 'amber' },
  { value: 'done', label: 'Done', tone: 'green' },
];

export const STATUS_BADGE: Record<
  ProjectStatus,
  { label: string; tone: 'accent' | 'blue' | 'amber' | 'green' }
> = {
  planning: { label: 'Planning', tone: 'blue' },
  active: { label: 'Active', tone: 'accent' },
  paused: { label: 'Paused', tone: 'amber' },
  done: { label: 'Done', tone: 'green' },
};

export const PRIORITY_OPTIONS: {
  value: ProjectPriority;
  label: string;
  tone: 'neutral' | 'blue' | 'amber' | 'pink';
  rank: number;
}[] = [
  { value: 'low', label: 'Low', tone: 'neutral', rank: 1 },
  { value: 'medium', label: 'Medium', tone: 'blue', rank: 2 },
  { value: 'high', label: 'High', tone: 'amber', rank: 3 },
  { value: 'urgent', label: 'Urgent', tone: 'pink', rank: 4 },
];

export const PRIORITY_BADGE: Record<
  ProjectPriority,
  { label: string; tone: 'neutral' | 'blue' | 'amber' | 'pink'; rank: number }
> = {
  low: { label: 'Low', tone: 'neutral', rank: 1 },
  medium: { label: 'Medium', tone: 'blue', rank: 2 },
  high: { label: 'High', tone: 'amber', rank: 3 },
  urgent: { label: 'Urgent', tone: 'pink', rank: 4 },
};
