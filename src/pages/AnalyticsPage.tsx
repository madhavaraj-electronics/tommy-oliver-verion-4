import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock3,
  FileText,
  FolderKanban,
  Flame,
  TrendingUp,
} from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { useProjects } from '@/context/ProjectsContext';
import { useWorkspace } from '@/context/WorkspaceContext';
import { STATUS_BADGE } from '@/components/projects/projectMeta';
import {
  addDays,
  blockDurationMinutes,
  formatDuration,
  formatShortDate,
  getWeekStart,
  toISODate,
} from '@/lib/workspaceData';
import type { ProjectStatus, Task, TaskPriority } from '@/types';

const WEEK_DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function daysBetween(olderIso: string, newerIso: string): number {
  const [y1, m1, d1] = olderIso.split('-').map(Number);
  const [y2, m2, d2] = newerIso.split('-').map(Number);
  const a = new Date(y1, (m1 || 1) - 1, d1 || 1);
  const b = new Date(y2, (m2 || 1) - 1, d2 || 1);
  return Math.max(0, Math.round((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24)));
}

function getTaskBucketDate(task: Task): string {
  if (ISO_DATE_RE.test(task.dueDate)) return task.dueDate;
  const fallback = task.done ? task.updatedAt || task.createdAt : task.createdAt || task.updatedAt;
  if (fallback) {
    const d = new Date(fallback);
    if (!Number.isNaN(d.getTime())) return toISODate(d);
  }
  return '';
}

const PRIORITY_META: Record<TaskPriority, { label: string; color: string; tone: 'pink' | 'amber' | 'neutral' }> = {
  high: { label: 'High', color: '#F687B3', tone: 'pink' },
  medium: { label: 'Medium', color: '#F6AD55', tone: 'amber' },
  low: { label: 'Low', color: '#93A8BE', tone: 'neutral' },
};

const STATUS_ORDER: ProjectStatus[] = ['active', 'planning', 'paused', 'done'];

export function AnalyticsPage() {
  const { projects, loading: projectsLoading } = useProjects();
  const { tasks, timeBlocks, dailyLimitHours, studyActivities, habits, notes, setTaskStatus } =
    useWorkspace();

  const today = useMemo(() => toISODate(new Date()), []);
  const thisWeekStart = useMemo(() => getWeekStart(today), [today]);

  const projectMap = useMemo(() => {
    const map = new Map<string, (typeof projects)[number]>();
    projects.forEach((p) => map.set(p.id, p));
    return map;
  }, [projects]);

  // Project analytics
  const projectStats = useMemo(() => {
    const total = projects.length;
    const avgProgress =
      total === 0 ? 0 : Math.round(projects.reduce((sum, p) => sum + p.progress, 0) / total);
    const byStatus: Record<ProjectStatus, number> = {
      planning: 0,
      active: 0,
      paused: 0,
      done: 0,
    };
    projects.forEach((p) => {
      byStatus[p.status] = (byStatus[p.status] ?? 0) + 1;
    });

    const rows = projects
      .map((project) => {
        const linkedTasks = tasks.filter((t) => t.projectId === project.id);
        const linkedNotes = notes.filter((n) => n.projectId === project.id);
        return {
          project,
          tasksDone: linkedTasks.filter((t) => t.done).length,
          tasksTotal: linkedTasks.length,
          notesCount: linkedNotes.length,
        };
      })
      .sort((a, b) => b.project.progress - a.project.progress);

    return { total, avgProgress, byStatus, rows };
  }, [projects, tasks, notes]);

  // Task completion & overdue analytics
  const taskStats = useMemo(() => {
    const total = tasks.length;
    const done = tasks.filter((t) => t.done || t.status === 'done').length;
    const inProgress = tasks.filter((t) => !t.done && t.status === 'in_progress').length;
    const todo = Math.max(0, total - done - inProgress);
    const completionRate = total === 0 ? 0 : Math.round((done / total) * 100);

    const overdue = tasks
      .filter((t) => !t.done && ISO_DATE_RE.test(t.dueDate) && t.dueDate < today)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

    const maxDaysOverdue = overdue.length > 0 ? daysBetween(overdue[0].dueDate, today) : 0;

    const byPriority: Record<TaskPriority, { total: number; done: number }> = {
      high: { total: 0, done: 0 },
      medium: { total: 0, done: 0 },
      low: { total: 0, done: 0 },
    };
    tasks.forEach((t) => {
      byPriority[t.priority].total += 1;
      if (t.done || t.status === 'done') byPriority[t.priority].done += 1;
    });

    return { total, done, inProgress, todo, completionRate, overdue, maxDaysOverdue, byPriority };
  }, [tasks, today]);

  // Daily scheduled focus hours (current week Mon–Sun)
  const weeklyFocusDays = useMemo(() => {
    return WEEK_DAY_LABELS.map((label, idx) => {
      const date = addDays(thisWeekStart, idx);
      const dayBlocks = timeBlocks.filter((b) => b.date === date && b.kind !== 'break');
      const minutes = dayBlocks.reduce((sum, b) => sum + blockDurationMinutes(b), 0);
      return {
        label,
        date,
        minutes,
        hours: Math.round((minutes / 60) * 10) / 10,
        blockCount: dayBlocks.length,
        isToday: date === today,
      };
    });
  }, [thisWeekStart, timeBlocks, today]);

  const weeklyScheduledMinutes = useMemo(
    () => weeklyFocusDays.reduce((sum, d) => sum + d.minutes, 0),
    [weeklyFocusDays]
  );

  const maxDayMinutes = useMemo(
    () => Math.max(dailyLimitHours * 60, ...weeklyFocusDays.map((d) => d.minutes), 60),
    [weeklyFocusDays, dailyLimitHours]
  );

  // Rolling 4-week task completion trend
  const weeklyTrends = useMemo(() => {
    const labels = ['3 weeks ago', '2 weeks ago', 'Last week', 'This week'];
    return labels.map((label, idx) => {
      const offsetWeeks = idx - 3;
      const start = addDays(thisWeekStart, offsetWeeks * 7);
      const end = addDays(start, 6);
      const weekTasks = tasks.filter((t) => {
        const bucket = getTaskBucketDate(t);
        return bucket !== '' && bucket >= start && bucket <= end;
      });
      const done = weekTasks.filter((t) => t.done || t.status === 'done').length;
      const total = weekTasks.length;
      const rate = total === 0 ? 0 : Math.round((done / total) * 100);
      const weekFocusMins = timeBlocks
        .filter((b) => b.kind !== 'break' && b.date >= start && b.date <= end)
        .reduce((sum, b) => sum + blockDurationMinutes(b), 0);
      return {
        label,
        start,
        end,
        done,
        total,
        rate,
        focusMinutes: weekFocusMins,
      };
    });
  }, [thisWeekStart, tasks, timeBlocks]);

  const totalStudyMinutes = useMemo(
    () => studyActivities.reduce((sum, s) => sum + s.minutesDone, 0),
    [studyActivities]
  );

  const longestHabitStreak = useMemo(
    () => habits.reduce((max, h) => Math.max(max, h.streak), 0),
    [habits]
  );

  const linkedNotesCount = useMemo(
    () => notes.filter((n) => n.projectId && projectMap.has(n.projectId)).length,
    [notes, projectMap]
  );

  const hasAnyTimeBlocks = weeklyScheduledMinutes > 0;
  const hasAnyTrendData = weeklyTrends.some((w) => w.total > 0);

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Analytics"
        subtitle="Live insights calculated from your projects, tasks, planner blocks, and notes."
      />

      {/* Top KPI Row */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard
          label="Avg project progress"
          value={projectsLoading ? '—' : `${projectStats.avgProgress}%`}
          hint={
            projectStats.total === 0
              ? 'No projects yet'
              : `${projectStats.byStatus.active} active · ${projectStats.byStatus.done} done`
          }
          icon={FolderKanban}
        />
        <StatCard
          label="Task completion"
          value={`${taskStats.completionRate}%`}
          hint={
            taskStats.total === 0
              ? 'No tasks yet'
              : `${taskStats.done} of ${taskStats.total} tasks done`
          }
          icon={CheckCircle2}
        />
        <StatCard
          label="Overdue tasks"
          value={String(taskStats.overdue.length)}
          hint={
            taskStats.overdue.length === 0
              ? 'All scheduled tasks on track'
              : `Oldest ${taskStats.maxDaysOverdue}d overdue`
          }
          icon={AlertTriangle}
        />
        <StatCard
          label="Scheduled focus"
          value={formatDuration(weeklyScheduledMinutes)}
          hint={`This week · ${formatDuration(totalStudyMinutes)} study logged`}
          icon={Clock3}
        />
      </div>

      {/* Project Progress + Task Completion Breakdown */}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* Project progress */}
        <Card className="flex flex-col p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold text-ink">Project progress</h2>
              <p className="text-xs text-ink-faint">
                {projectStats.total} {projectStats.total === 1 ? 'project' : 'projects'} tracked
              </p>
            </div>
            <Link
              to="/projects"
              className="flex items-center gap-1 text-xs font-medium text-accent transition-opacity hover:opacity-80"
            >
              Manage
              <ArrowRight size={13} />
            </Link>
          </div>

          {projectStats.total > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {STATUS_ORDER.map((status) => {
                const count = projectStats.byStatus[status];
                const meta = STATUS_BADGE[status];
                return (
                  <Badge key={status} tone={count > 0 ? meta.tone : 'neutral'}>
                    {meta.label}: {count}
                  </Badge>
                );
              })}
            </div>
          )}

          {projectStats.rows.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-white/[0.1] bg-navy-deep/30 px-6 py-12 text-center">
              <FolderKanban size={22} className="text-ink-faint" />
              <p className="mt-2.5 text-sm font-medium text-ink">No projects yet</p>
              <p className="mt-1 text-xs text-ink-muted">
                Create a project to track live progress, deadlines, and linked tasks here.
              </p>
              <Link
                to="/projects"
                className="mt-4 rounded-xl bg-accent/15 px-3.5 py-2 text-xs font-semibold text-accent transition-colors hover:bg-accent/25"
              >
                Create first project
              </Link>
            </div>
          ) : (
            <div className="mt-5 max-h-80 space-y-4 overflow-y-auto pr-1">
              {projectStats.rows.map(({ project, tasksDone, tasksTotal, notesCount }) => {
                const statusMeta = STATUS_BADGE[project.status];
                return (
                  <div
                    key={project.id}
                    className="rounded-xl border border-white/[0.06] bg-navy-deep/40 p-3.5"
                  >
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: project.color }}
                        />
                        <span className="truncate text-sm font-medium text-ink">
                          {project.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                        <span className="text-xs font-semibold text-ink">{project.progress}%</span>
                      </div>
                    </div>
                    <ProgressBar value={project.progress} color={project.color} />
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-faint">
                      <span>
                        {tasksDone} of {tasksTotal} {tasksTotal === 1 ? 'task' : 'tasks'} done
                      </span>
                      <span>
                        {notesCount} {notesCount === 1 ? 'doc note' : 'doc notes'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        {/* Task completion & priority breakdown */}
        <Card className="flex flex-col p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold text-ink">
                Task completion breakdown
              </h2>
              <p className="text-xs text-ink-faint">Status and priority distribution</p>
            </div>
            <Link
              to="/tasks"
              className="flex items-center gap-1 text-xs font-medium text-accent transition-opacity hover:opacity-80"
            >
              View tasks
              <ArrowRight size={13} />
            </Link>
          </div>

          {taskStats.total === 0 ? (
            <div className="mt-5 flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-white/[0.1] bg-navy-deep/30 px-6 py-12 text-center">
              <CheckCircle2 size={22} className="text-ink-faint" />
              <p className="mt-2.5 text-sm font-medium text-ink">No tasks recorded yet</p>
              <p className="mt-1 text-xs text-ink-muted">
                Add tasks to monitor completion rate, overdue items, and priority workload.
              </p>
              <Link
                to="/tasks"
                className="mt-4 rounded-xl bg-accent/15 px-3.5 py-2 text-xs font-semibold text-accent transition-colors hover:bg-accent/25"
              >
                Add first task
              </Link>
            </div>
          ) : (
            <div className="mt-5 space-y-6">
              <div>
                <div className="mb-2 flex items-center justify-between text-xs text-ink-muted">
                  <span>Status mix</span>
                  <span>
                    {taskStats.done}/{taskStats.total} done ({taskStats.completionRate}%)
                  </span>
                </div>
                <div className="flex h-3 w-full overflow-hidden rounded-full bg-white/[0.06]">
                  {taskStats.done > 0 && (
                    <div
                      className="h-full bg-accent transition-all duration-700"
                      style={{ width: `${(taskStats.done / taskStats.total) * 100}%` }}
                      title={`Done: ${taskStats.done}`}
                    />
                  )}
                  {taskStats.inProgress > 0 && (
                    <div
                      className="h-full bg-sky-400 transition-all duration-700"
                      style={{ width: `${(taskStats.inProgress / taskStats.total) * 100}%` }}
                      title={`In Progress: ${taskStats.inProgress}`}
                    />
                  )}
                  {taskStats.todo > 0 && (
                    <div
                      className="h-full bg-white/20 transition-all duration-700"
                      style={{ width: `${(taskStats.todo / taskStats.total) * 100}%` }}
                      title={`To Do: ${taskStats.todo}`}
                    />
                  )}
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2">
                  <div className="rounded-xl border border-white/[0.06] bg-navy-deep/40 p-3">
                    <span className="flex items-center gap-1.5 text-[11px] text-ink-faint">
                      <span className="h-2 w-2 rounded-full bg-white/30" />
                      To Do
                    </span>
                    <p className="mt-1 font-display text-lg font-semibold text-ink">
                      {taskStats.todo}
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/[0.06] bg-navy-deep/40 p-3">
                    <span className="flex items-center gap-1.5 text-[11px] text-ink-faint">
                      <span className="h-2 w-2 rounded-full bg-sky-400" />
                      In Progress
                    </span>
                    <p className="mt-1 font-display text-lg font-semibold text-ink">
                      {taskStats.inProgress}
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/[0.06] bg-navy-deep/40 p-3">
                    <span className="flex items-center gap-1.5 text-[11px] text-ink-faint">
                      <span className="h-2 w-2 rounded-full bg-accent" />
                      Done
                    </span>
                    <p className="mt-1 font-display text-lg font-semibold text-ink">
                      {taskStats.done}
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-3.5 border-t border-white/[0.06] pt-5">
                <p className="text-xs font-medium uppercase tracking-wider text-ink-faint">
                  By priority
                </p>
                {(['high', 'medium', 'low'] as TaskPriority[]).map((priority) => {
                  const meta = PRIORITY_META[priority];
                  const stats = taskStats.byPriority[priority];
                  const pct = stats.total === 0 ? 0 : Math.round((stats.done / stats.total) * 100);
                  return (
                    <div key={priority}>
                      <div className="mb-1.5 flex items-center justify-between text-xs">
                        <span className="font-medium text-ink-muted">{meta.label}</span>
                        <span className="text-ink-faint">
                          {stats.done}/{stats.total} done ({pct}%)
                        </span>
                      </div>
                      <ProgressBar value={pct} color={meta.color} />
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* Overdue Tasks Panel */}
      <Card className="mt-6 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span
              className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                taskStats.overdue.length > 0
                  ? 'bg-red-400/15 text-red-300'
                  : 'bg-accent/15 text-accent'
              }`}
            >
              {taskStats.overdue.length > 0 ? (
                <AlertTriangle size={17} />
              ) : (
                <CheckCircle2 size={17} />
              )}
            </span>
            <div>
              <h2 className="font-display text-lg font-semibold text-ink">Overdue tasks</h2>
              <p className="text-xs text-ink-faint">
                {taskStats.overdue.length === 0
                  ? 'Zero overdue tasks — everything with a due date is on schedule.'
                  : `${taskStats.overdue.length} ${taskStats.overdue.length === 1 ? 'task' : 'tasks'} past due date`}
              </p>
            </div>
          </div>
          <Link
            to="/tasks"
            className="flex items-center gap-1 text-xs font-medium text-accent transition-opacity hover:opacity-80"
          >
            Open Tasks
            <ArrowRight size={13} />
          </Link>
        </div>

        {taskStats.overdue.length > 0 && (
          <div className="mt-4 divide-y divide-white/[0.06] rounded-xl border border-white/[0.08] bg-navy-deep/40">
            {taskStats.overdue.map((task) => {
              const project = task.projectId ? projectMap.get(task.projectId) : undefined;
              const daysLate = daysBetween(task.dueDate, today);
              const pMeta = PRIORITY_META[task.priority];
              return (
                <div
                  key={task.id}
                  className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-sm font-medium text-ink">{task.title}</span>
                      <Badge tone={pMeta.tone}>{pMeta.label}</Badge>
                      {project && (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.04] px-2.5 py-0.5 text-[11px] text-ink-muted">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: project.color }}
                          />
                          {project.name}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-ink-faint">
                      Due {formatShortDate(task.dueDate)} ·{' '}
                      <span className="font-medium text-red-300">
                        {daysLate} {daysLate === 1 ? 'day' : 'days'} overdue
                      </span>
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setTaskStatus(task.id, 'done')}
                    className="shrink-0 self-start rounded-xl border border-accent/30 bg-accent/10 px-3 py-1.5 text-xs font-medium text-accent transition-colors hover:bg-accent/20 sm:self-center"
                  >
                    Mark done
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Weekly Trends */}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* Daily scheduled focus hours (current week) */}
        <Card className="p-6">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold text-ink">
                Weekly focus hours
              </h2>
              <p className="text-xs text-ink-faint">
                Daily cap: {dailyLimitHours}h · Non-break planner blocks this week
              </p>
            </div>
            <Link
              to="/planner"
              className="flex items-center gap-1 text-xs font-medium text-accent transition-opacity hover:opacity-80"
            >
              Planner
              <ArrowRight size={13} />
            </Link>
          </div>

          <div className="relative flex h-52 items-end justify-between gap-2 sm:gap-3">
            {/* Daily focus limit guide line */}
            <div
              className="pointer-events-none absolute inset-x-0 border-t border-dashed border-amber-400/35"
              style={{ bottom: `${Math.min(100, ((dailyLimitHours * 60) / maxDayMinutes) * 100)}%` }}
            >
              <span className="absolute -top-4 right-0 text-[10px] text-amber-300/80">
                {dailyLimitHours}h cap
              </span>
            </div>

            {weeklyFocusDays.map((d) => {
              const heightPct = d.minutes === 0 ? 0 : Math.max(6, (d.minutes / maxDayMinutes) * 100);
              const overCap = d.minutes > dailyLimitHours * 60;
              return (
                <div key={d.date} className="group flex h-full flex-1 flex-col items-center gap-2">
                  <span className="h-4 text-[10px] font-medium text-ink-faint">
                    {d.hours > 0 ? `${d.hours}h` : ''}
                  </span>
                  <div className="flex w-full flex-1 items-end">
                    <div
                      className={`w-full rounded-t-lg transition-all duration-500 ${
                        d.minutes === 0
                          ? 'h-1 bg-white/[0.06]'
                          : overCap
                          ? 'bg-gradient-to-t from-amber-500/45 to-amber-300'
                          : 'bg-gradient-to-t from-accent/40 to-accent hover:brightness-125'
                      }`}
                      style={d.minutes === 0 ? undefined : { height: `${heightPct}%` }}
                      title={`${d.label}: ${formatDuration(d.minutes)} across ${d.blockCount} ${
                        d.blockCount === 1 ? 'block' : 'blocks'
                      }`}
                    />
                  </div>
                  <span
                    className={`text-xs ${d.isToday ? 'font-semibold text-accent' : 'text-ink-faint'}`}
                  >
                    {d.label}
                  </span>
                </div>
              );
            })}
          </div>

          {!hasAnyTimeBlocks && (
            <p className="mt-4 text-xs text-ink-faint">
              No planner blocks scheduled this week yet. Schedule tasks in the Smart Planner to see
              daily focus trends.
            </p>
          )}
        </Card>

        {/* 4-week task completion trend */}
        <Card className="p-6">
          <div className="mb-6 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold text-ink">
                4-week completion trend
              </h2>
              <p className="text-xs text-ink-faint">Tasks completed vs scheduled per week</p>
            </div>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent/15 text-accent">
              <TrendingUp size={15} />
            </span>
          </div>

          <div className="space-y-5">
            {weeklyTrends.map((w) => (
              <div key={w.start}>
                <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-ink-muted">{w.label}</span>
                  <span className="text-ink-faint">
                    {w.total === 0 ? 'No tasks' : `${w.done}/${w.total} done (${w.rate}%)`}
                    {w.focusMinutes > 0 ? ` · ${formatDuration(w.focusMinutes)} focus` : ''}
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-accent/50 to-accent transition-all duration-700"
                    style={{ width: `${w.rate}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          {!hasAnyTrendData && (
            <p className="mt-5 text-xs text-ink-faint">
              Create tasks with due dates to populate your 4-week completion trend automatically.
            </p>
          )}

          {/* Secondary live workspace summary */}
          <div className="mt-6 grid grid-cols-3 gap-2.5 border-t border-white/[0.06] pt-4 text-center">
            <div className="rounded-xl bg-navy-deep/40 px-2 py-2.5">
              <p className="flex items-center justify-center gap-1 text-[11px] text-ink-faint">
                <Flame size={12} className="text-amber-300" />
                Top streak
              </p>
              <p className="mt-0.5 font-display text-sm font-semibold text-ink">
                {longestHabitStreak}d
              </p>
            </div>
            <div className="rounded-xl bg-navy-deep/40 px-2 py-2.5">
              <p className="flex items-center justify-center gap-1 text-[11px] text-ink-faint">
                <FileText size={12} className="text-accent" />
                Notes
              </p>
              <p className="mt-0.5 font-display text-sm font-semibold text-ink">
                {notes.length}
                {linkedNotesCount > 0 && (
                  <span className="ml-1 text-[10px] font-normal text-ink-faint">
                    ({linkedNotesCount} linked)
                  </span>
                )}
              </p>
            </div>
            <div className="rounded-xl bg-navy-deep/40 px-2 py-2.5">
              <p className="flex items-center justify-center gap-1 text-[11px] text-ink-faint">
                <BarChart3 size={12} className="text-sky-300" />
                Study
              </p>
              <p className="mt-0.5 font-display text-sm font-semibold text-ink">
                {formatDuration(totalStudyMinutes)}
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
