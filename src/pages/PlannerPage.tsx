import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Clock,
  Flag,
  Plus,
  Sparkles,
} from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { TimeBlockModal } from '@/components/planner/TimeBlockModal';
import { useWorkspace } from '@/context/WorkspaceContext';
import { useProjects } from '@/context/ProjectsContext';
import {
  addDays,
  blockDurationMinutes,
  findOverlaps,
  formatDuration,
  formatShortDate,
  formatTime12h,
  getWeekStart,
  timeToMinutes,
  toISODate,
} from '@/lib/workspaceData';
import type { TimeBlock, TimeBlockKind } from '@/types';

const kindStyles: Record<TimeBlockKind, { label: string; card: string; tone: 'accent' | 'blue' | 'amber' | 'pink' | 'green' | 'neutral' }> = {
  deep: { label: 'Deep work', card: 'border-accent/35 bg-accent/12 text-accent', tone: 'accent' },
  work: { label: 'Work', card: 'border-sky-400/30 bg-sky-400/12 text-sky-300', tone: 'blue' },
  study: { label: 'Study', card: 'border-amber-400/30 bg-amber-400/12 text-amber-300', tone: 'amber' },
  health: { label: 'Health', card: 'border-emerald-400/30 bg-emerald-400/12 text-emerald-300', tone: 'green' },
  personal: { label: 'Personal', card: 'border-pink-400/30 bg-pink-400/12 text-pink-300', tone: 'pink' },
  break: { label: 'Break', card: 'border-white/[0.12] bg-white/[0.06] text-ink-muted', tone: 'neutral' },
};

export function PlannerPage() {
  const { projects } = useProjects();
  const {
    tasks,
    timeBlocks,
    dailyLimitHours,
    setDailyLimitHours,
    createTimeBlock,
    updateTimeBlock,
    deleteTimeBlock,
    scheduleTaskOnDate,
    rescheduleBlockToDate,
  } = useWorkspace();

  const [mode, setMode] = useState<'daily' | 'weekly'>('daily');
  const [selectedDate, setSelectedDate] = useState(() => toISODate(new Date()));
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBlock, setEditingBlock] = useState<TimeBlock | null>(null);
  const [modalDate, setModalDate] = useState<string>(() => toISODate(new Date()));
  const [notice, setNotice] = useState<string | null>(null);

  const today = toISODate(new Date());
  const overlapIds = useMemo(() => findOverlaps(timeBlocks), [timeBlocks]);

  const dayBlocks = useMemo(
    () =>
      timeBlocks
        .filter((b) => b.date === selectedDate)
        .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime)),
    [timeBlocks, selectedDate]
  );

  const scheduledMinutesForDate = (date: string) =>
    timeBlocks
      .filter((b) => b.date === date && b.kind !== 'break')
      .reduce((sum, b) => sum + blockDurationMinutes(b), 0);

  const dayMinutes = scheduledMinutesForDate(selectedDate);
  const limitMinutes = dailyLimitHours * 60;
  const loadPct = Math.round((dayMinutes / limitMinutes) * 100);
  const isOverloaded = dayMinutes > limitMinutes;
  const isNearLimit = !isOverloaded && loadPct >= 85;
  const dayHasOverlap = dayBlocks.some((b) => overlapIds.has(b.id));

  const weekStart = getWeekStart(selectedDate);
  const weekDates = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)),
    [weekStart]
  );

  const unscheduledTasks = useMemo(() => {
    const scheduledTaskIds = new Set(timeBlocks.map((b) => b.taskId).filter(Boolean));
    return tasks.filter((t) => !t.done && !scheduledTaskIds.has(t.id));
  }, [tasks, timeBlocks]);

  const dayTaskDeadlines = tasks.filter((t) => !t.done && t.dueDate === selectedDate);
  const dayProjectDeadlines = projects.filter((p) => p.status !== 'done' && p.dueDate === selectedDate);

  const stepDate = (delta: number) => {
    setSelectedDate((prev) => addDays(prev, mode === 'weekly' ? delta * 7 : delta));
  };

  const handleAutoBalance = () => {
    const focusBlocks = [...dayBlocks]
      .filter((b) => b.kind !== 'break' && !b.completed)
      .sort((a, b) => timeToMinutes(b.startTime) - timeToMinutes(a.startTime));
    let remainingMinutes = dayMinutes;
    let movedCount = 0;
    for (const block of focusBlocks) {
      if (remainingMinutes <= limitMinutes) break;
      rescheduleBlockToDate(block.id, addDays(selectedDate, 1));
      remainingMinutes -= blockDurationMinutes(block);
      movedCount += 1;
    }
    if (movedCount > 0) {
      setNotice(`Moved ${movedCount} block${movedCount > 1 ? 's' : ''} to ${formatShortDate(addDays(selectedDate, 1))} to prevent overload.`);
      setTimeout(() => setNotice(null), 4500);
    }
  };

  const formatHeaderDate = (iso: string) => {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    });
  };

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Planner"
        subtitle={
          mode === 'daily'
            ? formatHeaderDate(selectedDate)
            : `Week of ${formatShortDate(weekDates[0])} – ${formatShortDate(weekDates[6])}`
        }
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex rounded-xl border border-white/[0.08] bg-white/[0.04] p-1">
              <button
                type="button"
                onClick={() => setMode('daily')}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  mode === 'daily' ? 'bg-accent/15 text-accent' : 'text-ink-faint hover:text-ink'
                }`}
              >
                Daily
              </button>
              <button
                type="button"
                onClick={() => setMode('weekly')}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  mode === 'weekly' ? 'bg-accent/15 text-accent' : 'text-ink-faint hover:text-ink'
                }`}
              >
                Weekly
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingBlock(null);
                setModalDate(selectedDate);
                setModalOpen(true);
              }}
              className="flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-navy-deep shadow-glow transition-all hover:brightness-110"
            >
              <Plus size={16} />
              Time block
            </button>
          </div>
        }
      />

      {/* Date Navigation & Daily Limit */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => stepDate(-1)}
            aria-label="Previous"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.08] text-ink-muted hover:border-accent/40 hover:text-accent"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            onClick={() => setSelectedDate(today)}
            className="rounded-xl border border-white/[0.08] px-3.5 py-2 text-xs font-medium text-ink-muted hover:border-accent/40 hover:text-accent"
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => stepDate(1)}
            aria-label="Next"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.08] text-ink-muted hover:border-accent/40 hover:text-accent"
          >
            <ChevronRight size={16} />
          </button>
        </div>

        <label className="flex items-center gap-2 text-xs text-ink-muted">
          <span>Daily focus cap:</span>
          <select
            value={dailyLimitHours}
            onChange={(e) => setDailyLimitHours(Number(e.target.value))}
            className="rounded-lg border border-white/[0.1] bg-navy-deep px-2.5 py-1.5 text-xs text-ink focus:border-accent/40 focus:outline-none"
          >
            {[4, 5, 6, 7, 8, 9, 10, 12].map((hrs) => (
              <option key={hrs} value={hrs}>
                {hrs} hrs / day
              </option>
            ))}
          </select>
        </label>
      </div>

      {notice && (
        <div className="mb-5 rounded-xl border border-accent/30 bg-accent/10 px-4 py-2.5 text-xs text-accent">
          {notice}
        </div>
      )}

      {mode === 'daily' ? (
        <div className="grid gap-6 xl:grid-cols-3">
          <div className="space-y-5 xl:col-span-2">
            {/* Capacity / Overload Guard */}
            <Card
              className={`p-5 ${
                isOverloaded
                  ? 'border-red-400/35 bg-red-400/[0.07]'
                  : isNearLimit || dayHasOverlap
                  ? 'border-amber-400/30 bg-amber-400/[0.06]'
                  : 'border-accent/25 bg-accent/[0.05]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      isOverloaded
                        ? 'bg-red-400/20 text-red-300'
                        : isNearLimit || dayHasOverlap
                        ? 'bg-amber-400/20 text-amber-300'
                        : 'bg-accent/15 text-accent'
                    }`}
                  >
                    {isOverloaded || dayHasOverlap ? <AlertTriangle size={18} /> : <Sparkles size={18} />}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-ink">
                      {formatDuration(dayMinutes)} / {dailyLimitHours}h scheduled ({loadPct}%)
                    </p>
                    <p className="text-xs text-ink-muted">
                      {isOverloaded
                        ? 'Schedule overloaded — move lower-priority blocks to tomorrow to stay realistic.'
                        : dayHasOverlap
                        ? 'Time conflict detected between overlapping blocks.'
                        : isNearLimit
                        ? 'Near daily focus limit — leave buffer time for breaks.'
                        : 'Healthy pace with breathing room left for the day.'}
                    </p>
                  </div>
                </div>

                {isOverloaded && (
                  <button
                    type="button"
                    onClick={handleAutoBalance}
                    className="rounded-xl border border-red-300/35 bg-red-400/15 px-3.5 py-2 text-xs font-semibold text-red-200 hover:bg-red-400/25"
                  >
                    Auto-reschedule overflow
                  </button>
                )}
              </div>
              <ProgressBar
                value={Math.min(100, loadPct)}
                color={isOverloaded ? '#F87171' : isNearLimit ? '#F6AD55' : '#4FD1C5'}
                className="mt-3.5"
              />
            </Card>

            {/* Time Blocks Timeline */}
            <Card className="p-5 sm:p-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
                  <Clock size={17} className="text-accent" />
                  Schedule
                </h2>
                <span className="text-xs text-ink-faint">{dayBlocks.length} blocks</span>
              </div>

              {dayBlocks.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/[0.1] px-4 py-10 text-center">
                  <p className="text-sm text-ink-muted">No blocks scheduled for this day yet.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingBlock(null);
                      setModalDate(selectedDate);
                      setModalOpen(true);
                    }}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-accent/15 px-3.5 py-2 text-xs font-medium text-accent hover:bg-accent/25"
                  >
                    <Plus size={14} />
                    Add first time block
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {dayBlocks.map((block) => {
                    const style = kindStyles[block.kind];
                    const hasConflict = overlapIds.has(block.id);
                    const duration = blockDurationMinutes(block);

                    return (
                      <div
                        key={block.id}
                        className={`flex flex-wrap items-center gap-3 rounded-xl border p-4 transition-colors ${
                          hasConflict ? 'border-amber-400/50 bg-amber-400/10' : style.card
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => updateTimeBlock(block.id, { completed: !block.completed })}
                          aria-label="Toggle block complete"
                          className="shrink-0"
                        >
                          {block.completed ? (
                            <CheckCircle2 size={19} className="text-accent" />
                          ) : (
                            <Circle size={19} className="opacity-70" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setEditingBlock(block);
                            setModalDate(block.date);
                            setModalOpen(true);
                          }}
                          className="min-w-0 flex-1 text-left"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`text-sm font-semibold text-ink ${
                                block.completed ? 'line-through opacity-60' : ''
                              }`}
                            >
                              {block.title}
                            </span>
                            <Badge tone={style.tone}>{style.label}</Badge>
                            {hasConflict && <Badge tone="amber">Conflict</Badge>}
                          </div>
                          <p className="mt-1 text-xs text-ink-muted">
                            {formatTime12h(block.startTime)} – {formatTime12h(block.endTime)} · {formatDuration(duration)}
                            {block.notes ? ` · ${block.notes}` : ''}
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            const nextDay = addDays(block.date, 1);
                            rescheduleBlockToDate(block.id, nextDay);
                            setNotice(`Moved "${block.title}" to ${formatShortDate(nextDay)}.`);
                            setTimeout(() => setNotice(null), 3500);
                          }}
                          title="Reschedule to next day"
                          className="flex items-center gap-1 rounded-lg border border-white/[0.12] bg-navy-deep/50 px-2.5 py-1.5 text-[11px] font-medium text-ink-muted hover:border-accent/40 hover:text-accent"
                        >
                          +1d <ArrowRight size={11} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          </div>

          {/* Right sidebar: Deadlines & Unscheduled Tasks */}
          <div className="space-y-5">
            <Card className="p-5">
              <h2 className="mb-3 flex items-center gap-2 font-display text-sm font-semibold text-ink">
                <Flag size={15} className="text-amber-300" />
                Deadlines on {formatShortDate(selectedDate)}
              </h2>
              {dayTaskDeadlines.length === 0 && dayProjectDeadlines.length === 0 ? (
                <p className="text-xs text-ink-faint">No task or project deadlines due this day.</p>
              ) : (
                <ul className="space-y-2.5">
                  {dayProjectDeadlines.map((p) => (
                    <li
                      key={p.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.08] bg-navy-deep/40 px-3 py-2 text-xs"
                    >
                      <span className="truncate font-medium text-ink">{p.name}</span>
                      <Badge tone="pink">Project</Badge>
                    </li>
                  ))}
                  {dayTaskDeadlines.map((t) => (
                    <li
                      key={t.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.08] bg-navy-deep/40 px-3 py-2 text-xs"
                    >
                      <span className="truncate text-ink-muted">{t.title}</span>
                      <Badge tone={t.priority === 'high' ? 'amber' : 'blue'}>{t.priority}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card className="p-5">
              <h2 className="mb-3 flex items-center gap-2 font-display text-sm font-semibold text-ink">
                <CalendarDays size={15} className="text-accent" />
                Unscheduled tasks ({unscheduledTasks.length})
              </h2>
              {unscheduledTasks.length === 0 ? (
                <p className="text-xs text-ink-faint">All open tasks are already placed on your schedule.</p>
              ) : (
                <ul className="space-y-2.5">
                  {unscheduledTasks.slice(0, 8).map((task) => (
                    <li
                      key={task.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.07] bg-white/[0.03] p-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-ink">{task.title}</p>
                        <p className="mt-0.5 text-[11px] text-ink-faint">
                          {formatDuration(task.estimatedMinutes)} · Due {formatShortDate(task.dueDate)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const block = scheduleTaskOnDate(task, selectedDate);
                          setNotice(`Scheduled "${task.title}" at ${formatTime12h(block.startTime)}–${formatTime12h(block.endTime)}.`);
                          setTimeout(() => setNotice(null), 3500);
                        }}
                        className="shrink-0 rounded-lg bg-accent/15 px-2.5 py-1.5 text-[11px] font-medium text-accent hover:bg-accent/25"
                      >
                        Schedule
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </div>
      ) : (
        /* Weekly Grid View */
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
          {weekDates.map((iso) => {
            const [y, m, d] = iso.split('-').map(Number);
            const dateObj = new Date(y, m - 1, d);
            const blocks = timeBlocks
              .filter((b) => b.date === iso)
              .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
            const mins = scheduledMinutesForDate(iso);
            const pct = Math.round((mins / limitMinutes) * 100);
            const over = mins > limitMinutes;
            const isToday = iso === today;

            return (
              <Card
                key={iso}
                className={`flex min-h-[240px] flex-col p-3.5 ${
                  isToday ? 'border-accent/45 bg-accent/[0.05]' : ''
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setSelectedDate(iso);
                    setMode('daily');
                  }}
                  className="mb-3 flex items-center justify-between text-left"
                >
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-faint">
                      {dateObj.toLocaleDateString('en-US', { weekday: 'short' })}
                    </p>
                    <p className={`font-display text-lg font-semibold ${isToday ? 'text-accent' : 'text-ink'}`}>
                      {d}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      over
                        ? 'bg-red-400/20 text-red-300'
                        : pct >= 85
                        ? 'bg-amber-400/20 text-amber-300'
                        : 'bg-white/[0.06] text-ink-muted'
                    }`}
                  >
                    {formatDuration(mins)}
                  </span>
                </button>

                <ProgressBar
                  value={Math.min(100, pct)}
                  color={over ? '#F87171' : pct >= 85 ? '#F6AD55' : '#4FD1C5'}
                  className="mb-3"
                />

                <div className="flex-1 space-y-2">
                  {blocks.map((block) => (
                    <button
                      key={block.id}
                      type="button"
                      onClick={() => {
                        setEditingBlock(block);
                        setModalDate(block.date);
                        setModalOpen(true);
                      }}
                      className={`w-full rounded-lg border px-2 py-1.5 text-left text-[11px] transition-opacity hover:opacity-90 ${
                        overlapIds.has(block.id)
                          ? 'border-amber-400/50 bg-amber-400/15 text-amber-200'
                          : kindStyles[block.kind].card
                      }`}
                    >
                      <p className="font-semibold text-ink line-clamp-1">{block.title}</p>
                      <p className="opacity-80">{formatTime12h(block.startTime)}–{formatTime12h(block.endTime)}</p>
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setEditingBlock(null);
                    setModalDate(iso);
                    setModalOpen(true);
                  }}
                  className="mt-3 flex w-full items-center justify-center gap-1 rounded-lg border border-dashed border-white/[0.12] py-1.5 text-[11px] text-ink-faint hover:border-accent/40 hover:text-accent"
                >
                  <Plus size={12} />
                  Add
                </button>
              </Card>
            );
          })}
        </div>
      )}

      <TimeBlockModal
        open={modalOpen}
        initialBlock={editingBlock}
        defaultDate={modalDate}
        allBlocks={timeBlocks}
        tasks={tasks}
        dailyLimitHours={dailyLimitHours}
        onClose={() => {
          setModalOpen(false);
          setEditingBlock(null);
        }}
        onSubmit={(input) => {
          if (editingBlock) updateTimeBlock(editingBlock.id, input);
          else createTimeBlock(input);
        }}
        onDelete={deleteTimeBlock}
      />
    </div>
  );
}
