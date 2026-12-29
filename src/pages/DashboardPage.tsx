import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  CalendarDays,
  CheckSquare,
  CheckCircle2,
  Circle,
  Clock,
  Flame,
  MessageSquare,
  NotebookPen,
  Play,
  Target,
} from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { sampleChat } from '@/data/samples';
import { useAuth } from '@/context/AuthContext';
import { useProjects } from '@/context/ProjectsContext';
import { useWorkspace } from '@/context/WorkspaceContext';
import { toISODate } from '@/lib/workspaceData';

const activityIcons = {
  check: CheckCircle2,
  note: NotebookPen,
  target: Target,
  message: MessageSquare,
};

export function DashboardPage() {
  const { displayName } = useAuth();
  const { projects } = useProjects();
  const { tasks, habits, notes, goals } = useWorkspace();
  const now = new Date();
  const today = toISODate(now);
  const hour = now.getHours();
  const greetingPrefix =
    hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const greetingName = displayName && displayName !== 'Guest' ? `, ${displayName}` : '';
  const dateLabel = now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
  const todayTasks = tasks.filter((t) => t.dueDate === today && !t.done);
  const activeProjects = projects.filter((p) => p.status === 'active');
  const doneCount = tasks.filter((t) => t.done).length;
  const highDueToday = todayTasks.filter((t) => t.priority === 'high').length;
  const bestStreak = habits.reduce((max, h) => Math.max(max, h.streak), 0);

  const recentActivity = [
    ...tasks
      .filter((t) => t.done)
      .slice(0, 2)
      .map((t) => ({
        id: `task-${t.id}`,
        icon: 'check' as const,
        text: `Completed "${t.title}"`,
        time: 'Task done',
      })),
    ...notes.slice(0, 2).map((n) => ({
      id: `note-${n.id}`,
      icon: 'note' as const,
      text: `Note "${n.title}"`,
      time: n.category || 'Note',
    })),
    ...goals
      .filter((g) => g.status === 'achieved')
      .slice(0, 1)
      .map((g) => ({
        id: `goal-${g.id}`,
        icon: 'target' as const,
        text: `Achieved goal "${g.title}"`,
        time: 'Goal achieved',
      })),
  ].slice(0, 4);

  return (
    <div className="animate-fade-up">
      <PageHeader
        title={`${greetingPrefix}${greetingName}`}
        subtitle={`${dateLabel} — here is your day at a glance.`}
        actions={
          <Link
            to="/assistant"
            className="flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-navy-deep shadow-glow transition-all duration-200 hover:brightness-110 active:scale-[0.98]"
          >
            <Bot size={16} />
            Plan my day
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="Tasks due today" value={String(todayTasks.length)} hint={`${highDueToday} high priority`} icon={CheckSquare} />
        <StatCard label="Active projects" value={String(activeProjects.length)} hint={`${projects.length} total`} icon={Play} />
        <StatCard label="Completed" value={String(doneCount)} hint="Tasks done" icon={CheckCircle2} />
        <StatCard label="Best streak" value={`${bestStreak} days`} hint="Top habit" icon={Flame} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-2">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-ink">Today's focus</h2>
            <Link to="/tasks" className="flex items-center gap-1 text-sm font-medium text-accent transition-opacity hover:opacity-80">
              All tasks <ArrowRight size={14} />
            </Link>
          </div>
          {todayTasks.length === 0 ? (
            <p className="rounded-xl border border-dashed border-white/[0.08] px-4 py-8 text-center text-sm text-ink-faint">
              No tasks due today. Add one in Tasks to see it here.
            </p>
          ) : (
            <ul className="space-y-2">
              {todayTasks.map((task) => {
                const project = projects.find((p) => p.id === task.projectId);
                return (
                  <li
                    key={task.id}
                    className="group flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3 transition-colors duration-200 hover:border-accent/25"
                  >
                    <Circle size={18} className="shrink-0 text-ink-faint transition-colors group-hover:text-accent" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink">{task.title}</p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-xs text-ink-faint">
                        <Clock size={11} />
                        {project?.name || 'No project'}
                      </p>
                    </div>
                    {task.priority === 'high' && <Badge tone="amber">High</Badge>}
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card className="p-6">
          <h2 className="mb-5 font-display text-lg font-semibold text-ink">Recent activity</h2>
          {recentActivity.length === 0 ? (
            <p className="rounded-xl border border-dashed border-white/[0.08] px-4 py-8 text-center text-sm text-ink-faint">
              No recent activity yet. Create a project, task, note, or goal to see updates here.
            </p>
          ) : (
            <ul className="space-y-4">
              {recentActivity.map((item) => {
                const Icon = activityIcons[item.icon];
                return (
                  <li key={item.id} className="flex gap-3">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-accent/12 text-accent">
                      <Icon size={14} />
                    </span>
                    <div>
                      <p className="text-sm leading-snug text-ink">{item.text}</p>
                      <p className="mt-0.5 text-xs text-ink-faint">{item.time}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-2">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-ink">Active projects</h2>
            <Link to="/projects" className="flex items-center gap-1 text-sm font-medium text-accent transition-opacity hover:opacity-80">
              View all <ArrowRight size={14} />
            </Link>
          </div>
          {activeProjects.length === 0 ? (
            <p className="rounded-xl border border-dashed border-white/[0.08] px-4 py-8 text-center text-sm text-ink-faint">
              No active projects yet. Create one in Projects to track progress here.
            </p>
          ) : (
            <div className="space-y-4">
              {activeProjects.map((project) => {
                const projectTasks = tasks.filter((t) => t.projectId === project.id);
                const projectDone = projectTasks.filter((t) => t.done).length;
                return (
                  <div key={project.id}>
                    <div className="mb-1.5 flex items-center justify-between text-sm">
                      <span className="flex items-center gap-2 font-medium text-ink">
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: project.color }} />
                        {project.name}
                      </span>
                      <span className="text-xs text-ink-faint">
                        {projectDone}/{projectTasks.length} tasks · {project.progress}%
                      </span>
                    </div>
                    <ProgressBar value={project.progress} color={project.color} />
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card className="flex flex-col p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-ink">Ask the assistant</h2>
            <Badge tone="accent">Preview</Badge>
          </div>
          <div className="flex-1 space-y-3">
            {sampleChat.map((msg) => (
              <div
                key={msg.id}
                className={
                  msg.role === 'user'
                    ? 'ml-6 rounded-xl rounded-br-sm bg-accent/15 px-4 py-2.5 text-sm text-ink'
                    : 'mr-6 rounded-xl rounded-bl-sm bg-white/[0.05] px-4 py-2.5 text-sm leading-relaxed text-ink-muted'
                }
              >
                {msg.text}
              </div>
            ))}
          </div>
          <Link
            to="/assistant"
            className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-accent/30 bg-accent/10 px-4 py-2.5 text-sm font-medium text-accent transition-colors duration-200 hover:bg-accent/20"
          >
            <CalendarDays size={15} />
            Open AI Assistant
          </Link>
        </Card>
      </div>
    </div>
  );
}
