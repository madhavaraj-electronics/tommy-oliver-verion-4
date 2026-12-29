import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Circle, Plus, Trash2 } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { formatGoalTarget } from '@/lib/workspaceData';
import type { Goal, GoalInput, GoalMilestone, GoalStatus } from '@/types';

const GOAL_CATEGORIES = ['Personal', 'Health', 'Career', 'Finance', 'Learning', 'Product', 'Other'];

const fieldClass =
  'w-full rounded-xl border border-white/[0.12] bg-navy-deep/90 px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-faint focus:border-accent/50 focus:outline-none focus:ring-2 focus:ring-accent/20';
const labelClass = 'mb-1.5 block text-xs font-medium text-ink-muted';

interface GoalModalProps {
  open: boolean;
  goal: Goal | null;
  onClose: () => void;
  onSave: (input: GoalInput, existingId?: string) => void;
  onDelete?: (id: string) => void;
}

export function GoalModal({ open, goal, onClose, onSave, onDelete }: GoalModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Personal');
  const [status, setStatus] = useState<GoalStatus>('active');
  const [targetDate, setTargetDate] = useState('');
  const [targetLabel, setTargetLabel] = useState('');
  const [progress, setProgress] = useState(0);
  const [milestones, setMilestones] = useState<GoalMilestone[]>([]);
  const [newMilestone, setNewMilestone] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setConfirmDelete(false);
    setNewMilestone('');
    if (goal) {
      setTitle(goal.title);
      setDescription(goal.description);
      setCategory(goal.category || 'Personal');
      setStatus(goal.status || 'active');
      setTargetDate(goal.targetDate || '');
      setTargetLabel(goal.target || '');
      setProgress(goal.progress);
      setMilestones(goal.milestones ?? []);
    } else {
      setTitle('');
      setDescription('');
      setCategory('Personal');
      setStatus('active');
      setTargetDate('');
      setTargetLabel('');
      setProgress(0);
      setMilestones([]);
    }
  }, [open, goal]);

  const hasMilestones = milestones.length > 0;
  const computedProgress = hasMilestones
    ? Math.round((milestones.filter((m) => m.done).length / milestones.length) * 100)
    : progress;

  const addMilestone = () => {
    const trimmed = newMilestone.trim();
    if (!trimmed) return;
    setMilestones((prev) => [
      ...prev,
      { id: crypto.randomUUID(), label: trimmed, done: false },
    ]);
    setNewMilestone('');
  };

  const toggleMilestoneDraft = (id: string) => {
    setMilestones((prev) => prev.map((m) => (m.id === id ? { ...m, done: !m.done } : m)));
  };

  const removeMilestoneDraft = (id: string) => {
    setMilestones((prev) => prev.filter((m) => m.id !== id));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter a goal title.');
      return;
    }
    const finalTarget = targetLabel.trim() || formatGoalTarget(targetDate, '');
    onSave(
      {
        title: title.trim(),
        description: description.trim(),
        category: category.trim() || 'Personal',
        status,
        targetDate: targetDate || undefined,
        target: finalTarget === 'No target' ? '' : finalTarget,
        progress: computedProgress,
        milestones,
      },
      goal?.id
    );
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={goal ? 'Edit goal' : 'New goal'}
      subtitle="Set a clear target and break it down into trackable milestones."
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-3">
          <div>
            {goal && onDelete && !confirmDelete && (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="flex items-center gap-1.5 rounded-xl border border-red-400/30 bg-red-400/10 px-3.5 py-2 text-xs font-medium text-red-300 transition-colors hover:bg-red-400/20"
              >
                <Trash2 size={14} />
                Delete
              </button>
            )}
            {goal && onDelete && confirmDelete && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-red-300">Delete permanently?</span>
                <button
                  type="button"
                  onClick={() => {
                    onDelete(goal.id);
                    onClose();
                  }}
                  className="rounded-lg bg-red-500/90 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-500"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="rounded-lg border border-white/[0.14] px-2.5 py-1.5 text-xs text-ink-muted hover:text-ink"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/[0.14] px-4 py-2 text-sm text-ink-muted hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="goal-form"
              className="rounded-xl bg-accent px-5 py-2 text-sm font-semibold text-navy-deep shadow-glow transition-all hover:brightness-110 active:scale-[0.98]"
            >
              {goal ? 'Save changes' : 'Create goal'}
            </button>
          </div>
        </div>
      }
    >
      <form id="goal-form" onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="goal-title" className={labelClass}>
            Goal title *
          </label>
          <input
            id="goal-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Launch portfolio v2"
            className={fieldClass}
            autoFocus
          />
        </div>

        <div>
          <label htmlFor="goal-description" className={labelClass}>
            Description
          </label>
          <textarea
            id="goal-description"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Why this goal matters and what success looks like…"
            className={`${fieldClass} resize-none`}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="goal-category" className={labelClass}>
              Category
            </label>
            <input
              id="goal-category"
              list="goal-category-options"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Personal, Health, Career…"
              className={fieldClass}
            />
            <datalist id="goal-category-options">
              {GOAL_CATEGORIES.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>

          <div>
            <label htmlFor="goal-status" className={labelClass}>
              Status
            </label>
            <select
              id="goal-status"
              value={status}
              onChange={(e) => {
                const next = e.target.value as GoalStatus;
                setStatus(next);
                if (next === 'achieved' && !hasMilestones) setProgress(100);
              }}
              className={fieldClass}
            >
              <option value="active" className="bg-navy-deep">Active</option>
              <option value="achieved" className="bg-navy-deep">Achieved</option>
              <option value="paused" className="bg-navy-deep">Paused</option>
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="goal-target-date" className={labelClass}>
              Target date
            </label>
            <input
              id="goal-target-date"
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className={fieldClass}
            />
          </div>
          <div>
            <label htmlFor="goal-target-label" className={labelClass}>
              Target label (optional)
            </label>
            <input
              id="goal-target-label"
              value={targetLabel}
              onChange={(e) => setTargetLabel(e.target.value)}
              placeholder="e.g. Q2 2027"
              className={fieldClass}
            />
          </div>
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-navy-deep/60 p-3.5">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-medium text-ink-muted">Progress</span>
            <span className="font-semibold text-accent">{computedProgress}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={computedProgress}
            disabled={hasMilestones}
            onChange={(e) => setProgress(Number(e.target.value))}
            className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-white/[0.12] accent-[#4FD1C5] disabled:cursor-not-allowed disabled:opacity-60"
          />
          <p className="mt-1.5 text-[11px] text-ink-faint">
            {hasMilestones
              ? 'Automatically calculated from completed milestones below.'
              : 'Drag to set manual progress, or add milestones to track automatically.'}
          </p>
        </div>

        <div>
          <label className={labelClass}>Milestones</label>
          {milestones.length > 0 && (
            <div className="mb-2.5 space-y-2">
              {milestones.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-navy-deep/70 px-3 py-2 text-sm"
                >
                  <button
                    type="button"
                    onClick={() => toggleMilestoneDraft(m.id)}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  >
                    {m.done ? (
                      <CheckCircle2 size={15} className="shrink-0 text-accent" />
                    ) : (
                      <Circle size={15} className="shrink-0 text-ink-faint" />
                    )}
                    <span
                      className={`truncate ${
                        m.done ? 'text-ink-faint line-through' : 'text-ink-muted'
                      }`}
                    >
                      {m.label}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => removeMilestoneDraft(m.id)}
                    aria-label="Remove milestone"
                    className="shrink-0 rounded p-1 text-ink-faint hover:text-red-300"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="flex gap-2">
            <input
              value={newMilestone}
              onChange={(e) => setNewMilestone(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addMilestone();
                }
              }}
              placeholder="Add milestone…"
              className={fieldClass}
            />
            <button
              type="button"
              onClick={addMilestone}
              aria-label="Add milestone"
              className="shrink-0 rounded-xl border border-accent/30 bg-accent/15 px-3 text-accent transition-colors hover:bg-accent/25"
            >
              <Plus size={16} />
            </button>
          </div>
        </div>

        {error && (
          <p className="rounded-xl border border-red-400/30 bg-red-400/10 px-3.5 py-2.5 text-xs text-red-300">
            {error}
          </p>
        )}
      </form>
    </Modal>
  );
}
