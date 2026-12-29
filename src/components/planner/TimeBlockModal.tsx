import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { AlertTriangle, Trash2 } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { TimePicker12h } from '@/components/ui/TimePicker12h';
import {
  blockDurationMinutes,
  formatDuration,
  timeToMinutes,
  toISODate,
} from '@/lib/workspaceData';
import type { Task, TimeBlock, TimeBlockInput, TimeBlockKind } from '@/types';

interface TimeBlockModalProps {
  open: boolean;
  initialBlock?: TimeBlock | null;
  defaultDate?: string;
  allBlocks: TimeBlock[];
  tasks: Task[];
  dailyLimitHours: number;
  onClose: () => void;
  onSubmit: (input: TimeBlockInput) => void;
  onDelete?: (id: string) => void;
}

const kindOptions: { value: TimeBlockKind; label: string }[] = [
  { value: 'deep', label: 'Deep work' },
  { value: 'work', label: 'Work' },
  { value: 'study', label: 'Study' },
  { value: 'health', label: 'Health' },
  { value: 'personal', label: 'Personal' },
  { value: 'break', label: 'Break / Buffer' },
];

export function TimeBlockModal({
  open,
  initialBlock,
  defaultDate,
  allBlocks,
  tasks,
  dailyLimitHours,
  onClose,
  onSubmit,
  onDelete,
}: TimeBlockModalProps) {
  const isEditing = Boolean(initialBlock);

  const [title, setTitle] = useState('');
  const [date, setDate] = useState(defaultDate || toISODate(new Date()));
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [kind, setKind] = useState<TimeBlockKind>('work');
  const [taskId, setTaskId] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (initialBlock) {
      setTitle(initialBlock.title);
      setDate(initialBlock.date);
      setStartTime(initialBlock.startTime);
      setEndTime(initialBlock.endTime);
      setKind(initialBlock.kind);
      setTaskId(initialBlock.taskId ?? '');
      setNotes(initialBlock.notes ?? '');
    } else {
      setTitle('');
      setDate(defaultDate || toISODate(new Date()));
      setStartTime('09:00');
      setEndTime('10:00');
      setKind('work');
      setTaskId('');
      setNotes('');
    }
    setError(null);
  }, [open, initialBlock, defaultDate]);

  const warningInfo = useMemo(() => {
    const startMin = timeToMinutes(startTime);
    const endMin = timeToMinutes(endTime);
    if (endMin <= startMin) return null;

    const othersOnDate = allBlocks.filter((b) => b.date === date && b.id !== initialBlock?.id);
    const hasOverlap = othersOnDate.some(
      (b) => startMin < timeToMinutes(b.endTime) && endMin > timeToMinutes(b.startTime)
    );
    const existingMinutes = othersOnDate
      .filter((b) => b.kind !== 'break')
      .reduce((sum, b) => sum + blockDurationMinutes(b), 0);
    const newTotalMinutes = existingMinutes + (kind === 'break' ? 0 : endMin - startMin);
    const limitMinutes = dailyLimitHours * 60;
    const isOverloaded = newTotalMinutes > limitMinutes;

    if (!hasOverlap && !isOverloaded) return null;
    const messages: string[] = [];
    if (hasOverlap) messages.push('Overlaps with another scheduled block on this day.');
    if (isOverloaded) {
      messages.push(
        `Day total becomes ${formatDuration(newTotalMinutes)} (exceeds your ${dailyLimitHours}h daily limit). Consider rescheduling.`
      );
    }
    return messages.join(' ');
  }, [allBlocks, date, startTime, endTime, kind, initialBlock?.id, dailyLimitHours]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Block title is required.');
      return;
    }
    if (timeToMinutes(endTime) <= timeToMinutes(startTime)) {
      setError('End time must be after start time.');
      return;
    }
    onSubmit({
      title: title.trim(),
      date,
      startTime,
      endTime,
      kind,
      taskId: taskId || undefined,
      completed: initialBlock?.completed ?? false,
      notes: notes.trim() || undefined,
    });
    onClose();
  };

  const inputClass =
    'w-full rounded-xl border border-white/[0.12] bg-navy-deep/90 px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-faint focus:border-accent/50 focus:outline-none';
  const labelClass = 'mb-1.5 block text-xs font-medium text-ink-muted';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Edit / Reschedule block' : 'Schedule time block'}
      subtitle="Automatically checks for overlaps and unrealistic daily overload."
      size="lg"
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2.5">
          <div>
            {isEditing && onDelete && initialBlock && (
              <button
                type="button"
                onClick={() => {
                  onDelete(initialBlock.id);
                  onClose();
                }}
                className="flex items-center gap-1.5 rounded-xl border border-red-400/30 bg-red-400/10 px-3.5 py-2 text-xs font-medium text-red-300 hover:bg-red-400/20"
              >
                <Trash2 size={14} />
                Remove
              </button>
            )}
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/[0.14] px-4 py-2 text-sm font-medium text-ink-muted hover:bg-white/[0.06] hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="timeblock-form"
              className="rounded-xl bg-accent px-5 py-2 text-sm font-semibold text-navy-deep shadow-glow hover:brightness-110"
            >
              {isEditing ? 'Save changes' : 'Add to schedule'}
            </button>
          </div>
        </div>
      }
    >
      <form id="timeblock-form" onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="tb-task" className={labelClass}>
            Link task (optional)
          </label>
          <select
            id="tb-task"
            value={taskId}
            onChange={(e) => {
              const id = e.target.value;
              setTaskId(id);
              const matched = tasks.find((t) => t.id === id);
              if (matched && !title.trim()) {
                setTitle(matched.title);
                if (matched.dueDate) setDate(matched.dueDate);
              }
            }}
            className={inputClass}
          >
            <option value="" className="bg-navy-deep">Standalone block</option>
            {tasks
              .filter((t) => !t.done || t.id === taskId)
              .map((t) => (
                <option key={t.id} value={t.id} className="bg-navy-deep">
                  {t.title} ({formatDuration(t.estimatedMinutes)})
                </option>
              ))}
          </select>
        </div>

        <div>
          <label htmlFor="tb-title" className={labelClass}>
            Title *
          </label>
          <input
            id="tb-title"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Deep work: API integration"
            className={inputClass}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="tb-date" className={labelClass}>
              Date
            </label>
            <input
              id="tb-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="tb-kind" className={labelClass}>
              Block type
            </label>
            <select
              id="tb-kind"
              value={kind}
              onChange={(e) => setKind(e.target.value as TimeBlockKind)}
              className={inputClass}
            >
              {kindOptions.map((opt) => (
                <option key={opt.value} value={opt.value} className="bg-navy-deep">
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="tb-start" className={labelClass}>
              Start time
            </label>
            <TimePicker12h id="tb-start" value={startTime} onChange={setStartTime} />
          </div>

          <div>
            <label htmlFor="tb-end" className={labelClass}>
              End time
            </label>
            <TimePicker12h id="tb-end" value={endTime} onChange={setEndTime} />
          </div>
        </div>

        <div>
          <label htmlFor="tb-notes" className={labelClass}>
            Notes
          </label>
          <textarea
            id="tb-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Focus outcome or prep needed…"
            className={`${inputClass} resize-none`}
          />
        </div>

        {warningInfo && (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-400/35 bg-amber-400/10 px-3.5 py-2.5 text-xs text-amber-200">
            <AlertTriangle size={15} className="mt-0.5 shrink-0 text-amber-300" />
            <span>{warningInfo}</span>
          </div>
        )}

        {error && (
          <p className="rounded-xl border border-red-400/30 bg-red-400/10 px-3.5 py-2 text-xs text-red-300">
            {error}
          </p>
        )}
      </form>
    </Modal>
  );
}
