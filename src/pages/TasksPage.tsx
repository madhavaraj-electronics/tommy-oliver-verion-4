import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CalendarPlus,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  Clock,
  Columns3,
  List,
  Pencil,
  Plus,
  Repeat,
  Search,
  Trash2,
} from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { TaskFormModal } from '@/components/tasks/TaskFormModal';
import { useProjects } from '@/context/ProjectsContext';
import { useWorkspace } from '@/context/WorkspaceContext';
import { formatDuration, formatShortDate, formatTime12h, toISODate } from '@/lib/workspaceData';
import type { Task, TaskPriority, TaskRecurrence, TaskStatus } from '@/types';

const priorityBadge: Record<TaskPriority, { label: string; tone: 'amber' | 'blue' | 'neutral'; rank: number }> = {
  high: { label: 'High', tone: 'amber', rank: 3 },
  medium: { label: 'Medium', tone: 'blue', rank: 2 },
  low: { label: 'Low', tone: 'neutral', rank: 1 },
};

const kanbanColumns: { status: TaskStatus; label: string; tone: 'neutral' | 'blue' | 'green' }[] = [
  { status: 'todo', label: 'To Do', tone: 'neutral' },
  { status: 'in_progress', label: 'In Progress', tone: 'blue' },
  { status: 'done', label: 'Done', tone: 'green' },
];

type TimeFilter = 'all' | 'today' | 'upcoming' | 'overdue' | 'done';

export function TasksPage() {
  const navigate = useNavigate();
  const { projects } = useProjects();
  const { tasks, createTask, updateTask, setTaskStatus, toggleSubtask, deleteTask, scheduleTaskOnDate } =
    useWorkspace();

  const [view, setView] = useState<'list' | 'kanban'>('list');
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('all');
  const [projectFilter, setProjectFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | 'all'>('all');
  const [recurrenceFilter, setRecurrenceFilter] = useState<TaskRecurrence | 'all'>('all');
  const [query, setQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [defaultStatus, setDefaultStatus] = useState<TaskStatus>('todo');
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const today = toISODate(new Date());

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    return tasks
      .filter((t) => {
        const matchesTime =
          timeFilter === 'all' ||
          (timeFilter === 'done' && t.done) ||
          (timeFilter === 'today' && !t.done && t.dueDate === today) ||
          (timeFilter === 'overdue' && !t.done && t.dueDate && t.dueDate < today) ||
          (timeFilter === 'upcoming' && !t.done && (!t.dueDate || t.dueDate > today));
        const matchesProject = projectFilter === 'all' || t.projectId === projectFilter;
        const matchesPriority = priorityFilter === 'all' || t.priority === priorityFilter;
        const matchesRecurrence = recurrenceFilter === 'all' || t.recurrence === recurrenceFilter;
        const matchesQuery =
          !search ||
          t.title.toLowerCase().includes(search) ||
          t.description.toLowerCase().includes(search) ||
          t.tags.some((tag) => tag.toLowerCase().includes(search));
        return matchesTime && matchesProject && matchesPriority && matchesRecurrence && matchesQuery;
      })
      .sort((a, b) => {
        if (a.done !== b.done) return a.done ? 1 : -1;
        if (a.dueDate && b.dueDate && a.dueDate !== b.dueDate) return a.dueDate.localeCompare(b.dueDate);
        return priorityBadge[b.priority].rank - priorityBadge[a.priority].rank;
      });
  }, [tasks, timeFilter, projectFilter, priorityFilter, recurrenceFilter, query, today]);

  const openCount = tasks.filter((t) => !t.done).length;
  const doneCount = tasks.length - openCount;

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSchedule = (task: Task) => {
    const targetDate = task.dueDate && task.dueDate >= today ? task.dueDate : today;
    const block = scheduleTaskOnDate(task, targetDate);
    setNotice(`Scheduled "${task.title}" on ${formatShortDate(block.date)} (${formatTime12h(block.startTime)}–${formatTime12h(block.endTime)}).`);
    setTimeout(() => setNotice(null), 4000);
  };

  const openNewTask = (status: TaskStatus = 'todo') => {
    setEditingTask(null);
    setDefaultStatus(status);
    setModalOpen(true);
  };

  const selectClass =
    'rounded-xl border border-white/[0.08] bg-navy-deep px-3 py-2 text-xs text-ink-muted focus:border-accent/40 focus:outline-none';

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Tasks"
        subtitle={`${openCount} open · ${doneCount} completed`}
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex rounded-xl border border-white/[0.08] bg-white/[0.04] p-1">
              <button
                type="button"
                onClick={() => setView('list')}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  view === 'list' ? 'bg-accent/15 text-accent' : 'text-ink-faint hover:text-ink'
                }`}
              >
                <List size={14} />
                List
              </button>
              <button
                type="button"
                onClick={() => setView('kanban')}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  view === 'kanban' ? 'bg-accent/15 text-accent' : 'text-ink-faint hover:text-ink'
                }`}
              >
                <Columns3 size={14} />
                Kanban
              </button>
            </div>
            <button
              type="button"
              onClick={() => openNewTask('todo')}
              className="flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-navy-deep shadow-glow transition-all duration-200 hover:brightness-110 active:scale-[0.98]"
            >
              <Plus size={16} />
              New task
            </button>
          </div>
        }
      />

      {notice && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-accent/30 bg-accent/10 px-4 py-2.5 text-xs text-accent">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => navigate('/planner')}
            className="font-semibold underline underline-offset-2"
          >
            Open Planner
          </button>
        </div>
      )}

      <div className="mb-6 space-y-3">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-wrap gap-2">
            {(['all', 'today', 'upcoming', 'overdue', 'done'] as TimeFilter[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setTimeFilter(key)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium capitalize transition-all ${
                  timeFilter === key
                    ? 'bg-accent/15 text-accent ring-1 ring-accent/40'
                    : 'text-ink-faint hover:bg-white/[0.05] hover:text-ink-muted'
                }`}
              >
                {key}
              </button>
            ))}
          </div>

          <div className="relative w-full xl:w-64">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-faint" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search tasks or tags"
              className="w-full rounded-xl border border-white/[0.08] bg-white/[0.04] py-2.5 pl-10 pr-4 text-sm text-ink placeholder:text-ink-faint focus:border-accent/40 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter by project"
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            className={selectClass}
          >
            <option value="all">All projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as TaskPriority | 'all')}
            className={selectClass}
          >
            <option value="all">All priorities</option>
            <option value="high">High priority</option>
            <option value="medium">Medium priority</option>
            <option value="low">Low priority</option>
          </select>

          <select
            aria-label="Filter by recurrence"
            value={recurrenceFilter}
            onChange={(e) => setRecurrenceFilter(e.target.value as TaskRecurrence | 'all')}
            className={selectClass}
          >
            <option value="all">Any schedule</option>
            <option value="none">One-time</option>
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
          </select>
        </div>
      </div>

      {view === 'list' ? (
        filtered.length === 0 ? (
          <EmptyState
            title="No tasks found"
            description="Adjust your filters or add a new task linked to one of your projects."
            action={
              <button
                type="button"
                onClick={() => openNewTask('todo')}
                className="flex items-center gap-2 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-navy-deep"
              >
                <Plus size={15} />
                Create task
              </button>
            }
          />
        ) : (
          <Card className="divide-y divide-white/[0.06] overflow-hidden">
            {filtered.map((task) => {
              const project = projects.find((p) => p.id === task.projectId);
              const badge = priorityBadge[task.priority];
              const isOverdue = !task.done && task.dueDate && task.dueDate < today;
              const isExpanded = expandedIds.has(task.id);
              const completedSubs = task.subtasks.filter((s) => s.done).length;

              return (
                <div key={task.id} className="transition-colors hover:bg-white/[0.02]">
                  <div className="flex flex-wrap items-center gap-3 px-4 py-4 sm:px-5">
                    <button
                      type="button"
                      onClick={() => setTaskStatus(task.id, task.done ? 'todo' : 'done')}
                      className="shrink-0"
                      aria-label={task.done ? 'Mark incomplete' : 'Mark complete'}
                    >
                      {task.done ? (
                        <CheckCircle2 size={20} className="text-accent" />
                      ) : (
                        <Circle size={20} className="text-ink-faint transition-colors hover:text-accent" />
                      )}
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingTask(task);
                            setModalOpen(true);
                          }}
                          className={`text-left text-sm font-medium transition-colors hover:text-accent ${
                            task.done ? 'text-ink-faint line-through' : 'text-ink'
                          }`}
                        >
                          {task.title}
                        </button>
                        {task.recurrence !== 'none' && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-sky-400/12 px-1.5 py-0.5 text-[10px] font-medium capitalize text-sky-300">
                            <Repeat size={10} />
                            {task.recurrence}
                          </span>
                        )}
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-faint">
                        {project && (
                          <span className="flex items-center gap-1.5">
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: project.color }}
                            />
                            {project.name}
                          </span>
                        )}
                        <span className={isOverdue ? 'font-medium text-red-300' : ''}>
                          {formatShortDate(task.dueDate)}
                          {isOverdue && ' · Overdue'}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock size={11} />
                          {formatDuration(task.estimatedMinutes)}
                        </span>
                        {task.subtasks.length > 0 && (
                          <button
                            type="button"
                            onClick={() => toggleExpand(task.id)}
                            className="inline-flex items-center gap-1 text-accent hover:underline"
                          >
                            {isExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                            {completedSubs}/{task.subtasks.length} subtasks
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="hidden items-center gap-1.5 md:flex">
                      {task.tags.slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md bg-white/[0.06] px-2 py-0.5 text-[11px] text-ink-faint"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>

                    {!task.done && <Badge tone={badge.tone}>{badge.label}</Badge>}

                    <div className="flex items-center gap-1">
                      {!task.done && (
                        <button
                          type="button"
                          onClick={() => handleSchedule(task)}
                          title="Schedule in Planner"
                          className="rounded-lg p-1.5 text-ink-faint transition-colors hover:bg-accent/15 hover:text-accent"
                        >
                          <CalendarPlus size={15} />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setEditingTask(task);
                          setModalOpen(true);
                        }}
                        title="Edit task"
                        className="rounded-lg p-1.5 text-ink-faint transition-colors hover:bg-white/[0.08] hover:text-ink"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteTask(task.id)}
                        title="Delete task"
                        className="rounded-lg p-1.5 text-ink-faint transition-colors hover:bg-red-400/15 hover:text-red-300"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {isExpanded && task.subtasks.length > 0 && (
                    <div className="space-y-2 border-t border-white/[0.05] bg-navy-deep/30 px-12 py-3">
                      {task.subtasks.map((st) => (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => toggleSubtask(task.id, st.id)}
                          className="flex w-full items-center gap-2.5 text-left text-xs"
                        >
                          {st.done ? (
                            <CheckCircle2 size={14} className="shrink-0 text-accent" />
                          ) : (
                            <Circle size={14} className="shrink-0 text-ink-faint" />
                          )}
                          <span className={st.done ? 'text-ink-faint line-through' : 'text-ink-muted'}>
                            {st.title}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </Card>
        )
      ) : (
        <div className="grid gap-5 lg:grid-cols-3">
          {kanbanColumns.map((col) => {
            const colTasks = filtered.filter((t) => t.status === col.status);
            return (
              <div
                key={col.status}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (draggedId) {
                    setTaskStatus(draggedId, col.status);
                    setDraggedId(null);
                  }
                }}
                className="flex min-h-[260px] flex-col rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4"
              >
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <h3 className="font-display text-sm font-semibold text-ink">{col.label}</h3>
                    <Badge tone={col.tone}>{colTasks.length}</Badge>
                  </div>
                  <button
                    type="button"
                    onClick={() => openNewTask(col.status)}
                    aria-label={`Add task to ${col.label}`}
                    className="rounded-lg p-1 text-ink-faint transition-colors hover:bg-white/[0.08] hover:text-accent"
                  >
                    <Plus size={15} />
                  </button>
                </div>

                <div className="flex-1 space-y-3">
                  {colTasks.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-white/[0.08] px-3 py-8 text-center text-xs text-ink-faint">
                      Drop tasks here
                    </div>
                  ) : (
                    colTasks.map((task) => {
                      const project = projects.find((p) => p.id === task.projectId);
                      const badge = priorityBadge[task.priority];
                      const completedSubs = task.subtasks.filter((s) => s.done).length;
                      const isOverdue = !task.done && task.dueDate && task.dueDate < today;

                      return (
                        <div
                          key={task.id}
                          draggable
                          onDragStart={() => setDraggedId(task.id)}
                          onDragEnd={() => setDraggedId(null)}
                          className="cursor-grab rounded-xl border border-white/[0.09] bg-navy-surface/85 p-4 shadow-card transition-all hover:border-accent/35 active:cursor-grabbing"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingTask(task);
                                setModalOpen(true);
                              }}
                              className={`text-left text-sm font-medium ${
                                task.done ? 'text-ink-faint line-through' : 'text-ink'
                              }`}
                            >
                              {task.title}
                            </button>
                            <Badge tone={badge.tone}>{badge.label}</Badge>
                          </div>

                          {project && (
                            <p className="mt-2 flex items-center gap-1.5 text-xs text-ink-faint">
                              <span
                                className="h-2 w-2 rounded-full"
                                style={{ backgroundColor: project.color }}
                              />
                              {project.name}
                            </p>
                          )}

                          <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-ink-faint">
                            <span className={isOverdue ? 'font-medium text-red-300' : ''}>
                              {formatShortDate(task.dueDate)}
                            </span>
                            <span>· {formatDuration(task.estimatedMinutes)}</span>
                            {task.subtasks.length > 0 && (
                              <span>· {completedSubs}/{task.subtasks.length} sub</span>
                            )}
                            {task.recurrence !== 'none' && (
                              <span className="inline-flex items-center gap-0.5 text-sky-300">
                                <Repeat size={10} />
                                {task.recurrence}
                              </span>
                            )}
                          </div>

                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-2.5">
                            <div className="flex gap-1">
                              {kanbanColumns
                                .filter((target) => target.status !== col.status)
                                .map((target) => (
                                  <button
                                    key={target.status}
                                    type="button"
                                    onClick={() => setTaskStatus(task.id, target.status)}
                                    className="rounded-md border border-white/[0.08] px-2 py-1 text-[10px] font-medium text-ink-muted transition-colors hover:border-accent/40 hover:text-accent"
                                  >
                                    → {target.label}
                                  </button>
                                ))}
                            </div>
                            {!task.done && (
                              <button
                                type="button"
                                onClick={() => handleSchedule(task)}
                                title="Schedule"
                                className="rounded-md p-1 text-ink-faint hover:bg-accent/15 hover:text-accent"
                              >
                                <CalendarPlus size={13} />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <TaskFormModal
        open={modalOpen}
        initialTask={editingTask}
        defaultStatus={defaultStatus}
        projects={projects}
        onClose={() => {
          setModalOpen(false);
          setEditingTask(null);
        }}
        onSubmit={(input) => {
          if (editingTask) updateTask(editingTask.id, input);
          else createTask(input);
        }}
        onDelete={deleteTask}
      />
    </div>
  );
}
