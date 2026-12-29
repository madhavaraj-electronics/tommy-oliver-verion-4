import type {
  ActivityItem,
  CalendarEvent,
  ChatMessage,
  Goal,
  Habit,
  Note,
  Project,
  Task,
} from '@/types';

export const sampleProjects: Project[] = [];

export const sampleTasks: Task[] = [];

export const sampleNotes: Note[] = [];

export const sampleGoals: Goal[] = [];

export const sampleHabits: Habit[] = [];

export const sampleEvents: CalendarEvent[] = [];

export const sampleChat: ChatMessage[] = [
  { id: 'c1', role: 'user', text: 'What should I focus on today?' },
  {
    id: 'c2',
    role: 'assistant',
    text: 'You have 3 tasks due today. The two high-priority ones are “Review hero section copy” and “Send invoice to client” — both on Website Redesign. I would start with the invoice since it takes 10 minutes and unblocks billing, then move to deep work on the hero copy.',
  },
];

export const sampleActivity: ActivityItem[] = [
  { id: 'a1', text: 'Completed “Set up analytics events” on Mobile App MVP', time: '2h ago', icon: 'check' },
  { id: 'a2', text: 'Added note “Monday planning”', time: '5h ago', icon: 'note' },
  { id: 'a3', text: 'Milestone reached: 2 months saved', time: 'Yesterday', icon: 'target' },
  { id: 'a4', text: 'Asked the assistant to plan the week', time: 'Yesterday', icon: 'message' },
];

export const weeklyFocus = [
  { day: 'Mon', hours: 4.5 },
  { day: 'Tue', hours: 6 },
  { day: 'Wed', hours: 5.5 },
  { day: 'Thu', hours: 3.5 },
  { day: 'Fri', hours: 6.5 },
  { day: 'Sat', hours: 2 },
  { day: 'Sun', hours: 1.5 },
];
