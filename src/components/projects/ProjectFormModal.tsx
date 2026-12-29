import { useEffect, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { DEFAULT_CATEGORIES, PROJECT_COLORS } from '@/lib/projects';
import { PRIORITY_OPTIONS, STATUS_OPTIONS } from '@/components/projects/projectMeta';
import type { Project, ProjectInput, ProjectPriority, ProjectStatus } from '@/types';

interface ProjectFormModalProps {
  open: boolean;
  initialProject?: Project | null;
  availableCategories: string[];
  onClose: () => void;
  onSubmit: (input: ProjectInput) => Promise<void>;
}

export function ProjectFormModal({
  open,
  initialProject,
  availableCategories,
  onClose,
  onSubmit,
}: ProjectFormModalProps) {
  const isEditing = Boolean(initialProject);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<ProjectStatus>('planning');
  const [priority, setPriority] = useState<ProjectPriority>('medium');
  const [category, setCategory] = useState('General');
  const [dueDate, setDueDate] = useState('');
  const [progress, setProgress] = useState(0);
  const [color, setColor] = useState(PROJECT_COLORS[0]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initialProject) {
      setName(initialProject.name);
      setDescription(initialProject.description);
      setStatus(initialProject.status);
      setPriority(initialProject.priority);
      setCategory(initialProject.category || 'General');
      setDueDate(initialProject.dueDate || '');
      setProgress(initialProject.progress);
      setColor(initialProject.color || PROJECT_COLORS[0]);
    } else {
      setName('');
      setDescription('');
      setStatus('active');
      setPriority('medium');
      setCategory('General');
      setDueDate('');
      setProgress(0);
      setColor(PROJECT_COLORS[0]);
    }
    setError(null);
    setBusy(false);
  }, [open, initialProject]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [open, busy, onClose]);

  if (!open) return null;

  const categorySuggestions = Array.from(
    new Set([...DEFAULT_CATEGORIES, ...availableCategories])
  );

  const handleStatusChange = (nextStatus: ProjectStatus) => {
    setStatus(nextStatus);
    if (nextStatus === 'done') {
      setProgress(100);
    } else if (progress === 100) {
      setProgress(90);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Project name is required.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await onSubmit({
        name: name.trim(),
        description: description.trim(),
        status,
        priority,
        category: category.trim() || 'General',
        color,
        progress,
        dueDate,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save project.');
    } finally {
      setBusy(false);
    }
  };

  const inputClass =
    'w-full rounded-xl border border-white/[0.12] bg-navy-deep/90 px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-faint focus:border-accent/50 focus:outline-none';
  const labelClass = 'mb-1.5 block text-xs font-medium text-ink-muted';

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040912]/80 p-4 backdrop-blur-md sm:p-6 md:p-8"
      onClick={() => {
        if (!busy) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-modal-title"
        className="animate-fade-up flex max-h-[calc(100dvh-2rem)] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-white/[0.14] bg-[#101E30]/[0.98] shadow-[0_24px_80px_rgba(2,12,24,0.85)] sm:max-h-[calc(100dvh-3.5rem)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-white/[0.08] px-5 py-4 sm:px-7 sm:py-5">
          <div className="min-w-0 pr-3">
            <h2 id="project-modal-title" className="font-display text-lg font-semibold text-ink sm:text-xl">
              {isEditing ? 'Edit project' : 'New project'}
            </h2>
            <p className="mt-0.5 text-xs text-ink-faint">
              {isEditing
                ? 'Update details, priority, deadline, or progress.'
                : 'Add a project with clear ownership, deadline, and tracking.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close modal"
            className="shrink-0 rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-white/[0.08] hover:text-ink"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">
            <div>
              <label htmlFor="project-name" className={labelClass}>
                Project name *
              </label>
              <input
                id="project-name"
                type="text"
                required
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Website Redesign"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="project-description" className={labelClass}>
                Description
              </label>
              <textarea
                id="project-description"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What is the goal, scope, or outcome for this project?"
                className={`${inputClass} resize-none`}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="project-status" className={labelClass}>
                  Status
                </label>
                <select
                  id="project-status"
                  value={status}
                  onChange={(e) => handleStatusChange(e.target.value as ProjectStatus)}
                  className={inputClass}
                >
                  {STATUS_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value} className="bg-navy-deep text-ink">
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="project-priority" className={labelClass}>
                  Priority
                </label>
                <select
                  id="project-priority"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as ProjectPriority)}
                  className={inputClass}
                >
                  {PRIORITY_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value} className="bg-navy-deep text-ink">
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="project-category" className={labelClass}>
                  Category
                </label>
                <input
                  id="project-category"
                  list="project-category-options"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="Design, Engineering, Personal…"
                  className={inputClass}
                />
                <datalist id="project-category-options">
                  {categorySuggestions.map((item) => (
                    <option key={item} value={item} />
                  ))}
                </datalist>
              </div>

              <div>
                <label htmlFor="project-deadline" className={labelClass}>
                  Deadline
                </label>
                <input
                  id="project-deadline"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <label htmlFor="project-progress" className="text-xs font-medium text-ink-muted">
                  Progress
                </label>
                <span className="text-xs font-semibold text-accent">{progress}%</span>
              </div>
              <input
                id="project-progress"
                type="range"
                min={0}
                max={100}
                step={1}
                value={progress}
                onChange={(e) => {
                  const value = Number(e.target.value);
                  setProgress(value);
                  if (value === 100 && status !== 'done') {
                    setStatus('done');
                  }
                }}
                className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-white/[0.12] accent-[#4FD1C5]"
              />
            </div>

            <div>
              <span className={labelClass}>Accent color</span>
              <div className="flex flex-wrap gap-3 pt-1">
                {PROJECT_COLORS.map((swatch) => {
                  const selected = swatch.toLowerCase() === color.toLowerCase();
                  return (
                    <button
                      key={swatch}
                      type="button"
                      onClick={() => setColor(swatch)}
                      aria-label={`Select color ${swatch}`}
                      className={`h-7 w-7 rounded-full transition-transform ${
                        selected
                          ? 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-[#101E30]'
                          : 'hover:scale-105'
                      }`}
                      style={{ backgroundColor: swatch }}
                    />
                  );
                })}
              </div>
            </div>

            {error && (
              <p className="rounded-xl border border-red-400/30 bg-red-400/10 px-3.5 py-2.5 text-xs text-red-300">
                {error}
              </p>
            )}
          </div>

          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2.5 border-t border-white/[0.08] bg-navy-deep/40 px-5 py-4 sm:px-7">
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="rounded-xl border border-white/[0.14] px-4 py-2 text-sm font-medium text-ink-muted transition-colors hover:bg-white/[0.06] hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="rounded-xl bg-accent px-5 py-2 text-sm font-semibold text-navy-deep shadow-glow transition-all duration-200 hover:brightness-110 active:scale-[0.98] disabled:opacity-60"
            >
              {busy ? 'Saving…' : isEditing ? 'Save changes' : 'Create project'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
