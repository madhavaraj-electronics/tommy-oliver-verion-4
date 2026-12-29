import type { LucideIcon } from 'lucide-react';
import {
  BarChart3,
  Bot,
  CalendarDays,
  CheckSquare,
  FolderKanban,
  Heart,
  LayoutDashboard,
  ListTree,
  NotebookPen,
  Settings,
  Target,
} from 'lucide-react';

export interface NavItem {
  label: string;
  path: string;
  icon: LucideIcon;
}

export const navItems: NavItem[] = [
  { label: 'Dashboard', path: '/', icon: LayoutDashboard },
  { label: 'Projects', path: '/projects', icon: FolderKanban },
  { label: 'Tasks', path: '/tasks', icon: CheckSquare },
  { label: 'Smart Planner', path: '/planner', icon: ListTree },
  { label: 'Calendar', path: '/calendar', icon: CalendarDays },
  { label: 'Personal Life', path: '/personal', icon: Heart },
  { label: 'Goals & Habits', path: '/goals', icon: Target },
  { label: 'Notes', path: '/notes', icon: NotebookPen },
  { label: 'AI Assistant', path: '/assistant', icon: Bot },
  { label: 'Analytics', path: '/analytics', icon: BarChart3 },
  { label: 'Settings', path: '/settings', icon: Settings },
];

export const mobileNavItems: NavItem[] = [
  navItems[0],
  navItems[1],
  navItems[2],
  navItems[7],
  navItems[8],
];
