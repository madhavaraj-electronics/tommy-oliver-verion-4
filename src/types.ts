export type ProjectStatus = 'planning' | 'active' | 'paused' | 'done';

export type ProjectPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface Project {
  id: string;
  userId?: string;
  name: string;
  description: string;
  status: ProjectStatus;
  priority: ProjectPriority;
  category: string;
  color: string;
  progress: number;
  /** ISO date string (YYYY-MM-DD) or empty string when unset. */
  dueDate: string;
  taskCount: { done: number; total: number };
  createdAt?: string;
  updatedAt?: string;
}

export interface ProjectInput {
  name: string;
  description: string;
  status: ProjectStatus;
  priority: ProjectPriority;
  category: string;
  color: string;
  progress: number;
  dueDate: string;
}

export type TaskPriority = 'high' | 'medium' | 'low';

export type TaskStatus = 'todo' | 'in_progress' | 'done';

export type TaskRecurrence = 'none' | 'daily' | 'weekly' | 'monthly';

export interface Subtask {
  id: string;
  title: string;
  done: boolean;
}

export interface Task {
  id: string;
  userId?: string;
  title: string;
  description: string;
  projectId: string;
  status: TaskStatus;
  done: boolean;
  priority: TaskPriority;
  /** ISO date string (YYYY-MM-DD) or legacy label. */
  dueDate: string;
  estimatedMinutes: number;
  recurrence: TaskRecurrence;
  tags: string[];
  subtasks: Subtask[];
  createdAt?: string;
  updatedAt?: string;
}

export interface TaskInput {
  title: string;
  description: string;
  projectId: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string;
  estimatedMinutes: number;
  recurrence: TaskRecurrence;
  tags: string[];
  subtasks: Subtask[];
}

export type TimeBlockKind = 'deep' | 'work' | 'study' | 'health' | 'personal' | 'break';

export interface TimeBlock {
  id: string;
  userId?: string;
  title: string;
  /** ISO date string (YYYY-MM-DD). */
  date: string;
  /** 24h time string (HH:MM). */
  startTime: string;
  /** 24h time string (HH:MM). */
  endTime: string;
  kind: TimeBlockKind;
  taskId?: string;
  completed: boolean;
  notes?: string;
}

export interface TimeBlockInput {
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  kind: TimeBlockKind;
  taskId?: string;
  completed?: boolean;
  notes?: string;
}

export type RoutineTimeOfDay = 'morning' | 'afternoon' | 'evening';

export interface RoutineStep {
  id: string;
  label: string;
  done: boolean;
}

export interface Routine {
  id: string;
  userId?: string;
  name: string;
  timeOfDay: RoutineTimeOfDay;
  startTime: string;
  steps: RoutineStep[];
  completedDays: number;
}

export type StudyStatus = 'planned' | 'in_progress' | 'completed';

export interface StudyActivity {
  id: string;
  userId?: string;
  subject: string;
  topic: string;
  minutesTarget: number;
  minutesDone: number;
  status: StudyStatus;
  dueDate: string;
  notes: string;
}

export type ResponsibilityArea = 'home' | 'finance' | 'family' | 'health' | 'admin' | 'other';

export type ResponsibilityFrequency = 'once' | 'daily' | 'weekly' | 'monthly';

export interface Responsibility {
  id: string;
  userId?: string;
  title: string;
  area: ResponsibilityArea;
  frequency: ResponsibilityFrequency;
  nextDue: string;
  done: boolean;
  priority: TaskPriority;
}

export type ReminderCategory = 'personal' | 'work' | 'health' | 'study' | 'bill';

export interface Reminder {
  id: string;
  userId?: string;
  title: string;
  date: string;
  time: string;
  category: ReminderCategory;
  completed: boolean;
}

export interface Note {
  id: string;
  userId?: string;
  title: string;
  body: string;
  /** Category label (e.g. Documentation, Planning, Work, Ideas, Study). */
  category: string;
  /** Legacy alias kept for compatibility. */
  tag: string;
  /** Linked project id or empty string when standalone. */
  projectId: string;
  tags: string[];
  pinned: boolean;
  createdAt?: string;
  updatedAt: string;
}

export interface NoteInput {
  title: string;
  body: string;
  category: string;
  projectId: string;
  tags: string[];
  pinned: boolean;
}

export type GoalStatus = 'active' | 'achieved' | 'paused';

export interface GoalMilestone {
  id: string;
  label: string;
  done: boolean;
}

export interface Goal {
  id: string;
  userId?: string;
  title: string;
  description: string;
  progress: number;
  target: string;
  targetDate?: string;
  category?: string;
  status: GoalStatus;
  milestones: GoalMilestone[];
  createdAt?: string;
  updatedAt?: string;
}

export interface GoalInput {
  title: string;
  description: string;
  progress: number;
  target: string;
  targetDate?: string;
  category?: string;
  status: GoalStatus;
  milestones: GoalMilestone[];
}

export interface Habit {
  id: string;
  userId?: string;
  name: string;
  description?: string;
  streak: number;
  week: boolean[];
  category?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  day: number;
  month: string;
  time: string;
  kind: 'work' | 'personal' | 'health';
}

export interface ActivityItem {
  id: string;
  text: string;
  time: string;
  icon: 'check' | 'note' | 'target' | 'message';
}
