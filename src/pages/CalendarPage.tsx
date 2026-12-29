import { useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Clock, Plus } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { TimeBlockModal } from '@/components/planner/TimeBlockModal';
import { useWorkspace } from '@/context/WorkspaceContext';
import { useProjects } from '@/context/ProjectsContext';
import { formatShortDate, formatTime12h, timeToMinutes, toISODate } from '@/lib/workspaceData';
import type { TimeBlock, TimeBlockKind } from '@/types';

const daysOfWeek = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const kindStyles: Record<TimeBlockKind, string> = {
  deep: 'bg-accent/15 text-accent border-accent/25',
  work: 'bg-sky-400/15 text-sky-300 border-sky-400/25',
  study: 'bg-amber-400/15 text-amber-300 border-amber-400/25',
  health: 'bg-emerald-400/15 text-emerald-300 border-emerald-400/25',
  personal: 'bg-pink-400/15 text-pink-300 border-pink-400/25',
  break: 'bg-white/[0.08] text-ink-muted border-white/[0.12]',
};

export function CalendarPage() {
  const { projects } = useProjects();
  const { tasks, timeBlocks, dailyLimitHours, createTimeBlock, updateTimeBlock, deleteTimeBlock } =
    useWorkspace();

  const today = toISODate(new Date());
  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [selectedDate, setSelectedDate] = useState(today);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBlock, setEditingBlock] = useState<TimeBlock | null>(null);

  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const cells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay(); // 0=Sun
    const offset = firstDay === 0 ? 6 : firstDay - 1; // Mon-indexed
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const total = Math.ceil((offset + daysInMonth) / 7) * 7;
    return Array.from({ length: total }, (_, idx) => {
      const dayNum = idx - offset + 1;
      if (dayNum < 1 || dayNum > daysInMonth) return null;
      return toISODate(new Date(viewYear, viewMonth, dayNum));
    });
  }, [viewYear, viewMonth]);

  const shiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const selectedBlocks = timeBlocks
    .filter((b) => b.date === selectedDate)
    .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
  const selectedTasks = tasks.filter((t) => !t.done && t.dueDate === selectedDate);
  const selectedProjects = projects.filter((p) => p.status !== 'done' && p.dueDate === selectedDate);

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Calendar"
        subtitle={`${monthLabel} — synced with time blocks, task deadlines, and projects.`}
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label="Previous month"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.08] text-ink-muted hover:border-accent/30 hover:text-accent"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              onClick={() => {
                setViewYear(now.getFullYear());
                setViewMonth(now.getMonth());
                setSelectedDate(today);
              }}
              className="rounded-xl border border-white/[0.08] px-3 py-2 text-xs font-medium text-ink-muted hover:border-accent/30 hover:text-accent"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label="Next month"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.08] text-ink-muted hover:border-accent/30 hover:text-accent"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        }
      />

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="overflow-x-auto p-4 sm:p-5 xl:col-span-2">
          <div className="min-w-[540px]">
            <div className="mb-3 grid grid-cols-7 gap-1 text-center text-xs font-medium uppercase tracking-wider text-ink-faint">
              {daysOfWeek.map((d) => (
                <span key={d}>{d}</span>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {cells.map((iso, i) => {
                if (!iso) return <div key={i} className="min-h-[82px]" />;
                const dayNum = Number(iso.split('-')[2]);
                const blocks = timeBlocks.filter((b) => b.date === iso);
                const deadlineCount =
                  tasks.filter((t) => !t.done && t.dueDate === iso).length +
                  projects.filter((p) => p.status !== 'done' && p.dueDate === iso).length;
                const isToday = iso === today;
                const isSelected = iso === selectedDate;

                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => setSelectedDate(iso)}
                    className={`flex min-h-[86px] flex-col rounded-xl border p-1.5 text-left transition-colors ${
                      isSelected
                        ? 'border-accent/60 bg-accent/12'
                        : isToday
                        ? 'border-accent/35 bg-accent/[0.05]'
                        : 'border-white/[0.06] bg-white/[0.02] hover:border-white/[0.15]'
                    }`}
                  >
                    <div className="mb-1 flex items-center justify-between">
                      <span
                        className={`text-xs font-semibold ${
                          isToday || isSelected ? 'text-accent' : 'text-ink-muted'
                        }`}
                      >
                        {dayNum}
                      </span>
                      {deadlineCount > 0 && (
                        <span className="h-1.5 w-1.5 rounded-full bg-amber-400" title="Deadlines due" />
                      )}
                    </div>
                    <div className="space-y-1">
                      {blocks.slice(0, 2).map((b) => (
                        <span
                          key={b.id}
                          className={`block truncate rounded border px-1.5 py-0.5 text-[10px] font-medium ${kindStyles[b.kind]}`}
                        >
                          {b.title}
                        </span>
                      ))}
                      {blocks.length > 2 && (
                        <span className="block px-1 text-[10px] text-ink-faint">
                          +{blocks.length - 2} more
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <h2 className="mb-4 flex items-center gap-2 font-display text-lg font-semibold text-ink">
            <Clock size={17} className="text-accent" />
            {formatShortDate(selectedDate)}
          </h2>

          <div className="space-y-4">
            <div>
              <p className="mb-2 text-xs font-medium uppercase tracking-wider text-ink-faint">
                Time blocks ({selectedBlocks.length})
              </p>
              {selectedBlocks.length === 0 ? (
                <p className="text-xs text-ink-faint">Nothing scheduled yet.</p>
              ) : (
                <ul className="space-y-2">
                  {selectedBlocks.map((b) => (
                    <li key={b.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingBlock(b);
                          setModalOpen(true);
                        }}
                        className={`w-full rounded-xl border px-3 py-2.5 text-left transition-opacity hover:opacity-90 ${kindStyles[b.kind]}`}
                      >
                        <p className="truncate text-sm font-medium text-ink">{b.title}</p>
                        <p className="mt-0.5 text-xs opacity-80">
                          {formatTime12h(b.startTime)} – {formatTime12h(b.endTime)}
                        </p>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {(selectedTasks.length > 0 || selectedProjects.length > 0) && (
              <div className="border-t border-white/[0.08] pt-4">
                <p className="mb-2 text-xs font-medium uppercase tracking-wider text-ink-faint">
                  Deadlines
                </p>
                <ul className="space-y-2">
                  {selectedProjects.map((p) => (
                    <li
                      key={p.id}
                      className="flex items-center justify-between gap-2 rounded-lg bg-white/[0.04] px-3 py-2 text-xs"
                    >
                      <span className="truncate font-medium text-ink">{p.name}</span>
                      <Badge tone="pink">Project</Badge>
                    </li>
                  ))}
                  {selectedTasks.map((t) => (
                    <li
                      key={t.id}
                      className="flex items-center justify-between gap-2 rounded-lg bg-white/[0.04] px-3 py-2 text-xs"
                    >
                      <span className="truncate text-ink-muted">{t.title}</span>
                      <Badge tone={t.priority === 'high' ? 'amber' : 'blue'}>{t.priority}</Badge>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              setEditingBlock(null);
              setModalOpen(true);
            }}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl border border-accent/30 bg-accent/10 px-4 py-2.5 text-sm font-medium text-accent transition-colors hover:bg-accent/20"
          >
            <CalendarDays size={15} />
            <Plus size={14} />
            Schedule block
          </button>
        </Card>
      </div>

      <TimeBlockModal
        open={modalOpen}
        initialBlock={editingBlock}
        defaultDate={selectedDate}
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
