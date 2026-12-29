import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { CalendarClock, CheckSquare, FileText, Pencil, Tag, Trash2, X } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { useWorkspace } from '@/context/WorkspaceContext';
import { formatDeadline, formatTimestamp, getDeadlineState } from '@/lib/projects';
import { PRIORITY_BADGE, STATUS_BADGE } from '@/components/projects/projectMeta';
import type { Project, ProjectInput } from '@/types';

interface ProjectDetailModalProps {
  project: Project | null;
  onClose: () => void;
  onEdit: (project: Project) => void;
  onDelete: (id: string) => Promise<void>;
  onQuickUpdate: (id: string, input: ProjectInput) => Promise<void>;
}

export function ProjectDetailModal({
  project,
  onClose,
  onEdit,
  onDelete,
  onQuickUpdate,
}: ProjectDetailModalProps) {
  const { notes } = useWorkspace();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progressDraft, setProgressDraft] = useState(0);

  useEffect(() => {
    if (!project) return;
    setConfirmDelete(false);
    setBusy(false);
    setError(null);
    setProgressDraft(project.progress);
  }, [project]);

  useEffect(() => {
    if (!project) return;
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
  }, [project, busy, onClose]);

  if (!project) return null;

  const statusMeta = STATUS_BADGE[project.status];
  const priorityMeta = PRIORITY_BADGE[project.priority];
  const deadlineState = getDeadlineState(project.dueDate, project.status);
  const linkedDocsCount = notes.filter((n) => n.projectId === project.id).length;

  const handleDelete = async () => {
    setBusy(true);
    setError(null);
    try {
      await onDelete(project.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete project.');
      setBusy(false);
    }
  };

  const commitProgress = async (nextValue: number) => {
    setBusy(true);
    setError(null);
    try {
      await onQuickUpdate(project.id, {
        name: project.name,
        description: project.description,
        status: nextValue === 100 ? 'done' : project.status === 'done' ? 'active' : project.status,
        priority: project.priority,
        category: project.category,
        color: project.color,
        progress: nextValue,
        dueDate: project.dueDate,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update progress.');
      setProgressDraft(project.progress);
    } finally {
      setBusy(false);
    }
  };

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
        className="animate-fade-up flex max-h-[calc(100dvh-2rem)] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-white/[0.14] bg-[#101E30]/[0.98] shadow-[0_24px_80px_rgba(2,12,24,0.85)] sm:max-h-[calc(100dvh-3.5rem)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-white/[0.08] px-5 py-4 sm:px-7 sm:py-5">
          <div className="flex min-w-0 items-start gap-3.5">
            <span
              className="mt-0.5 h-10 w-10 shrink-0 rounded-xl sm:h-11 sm:w-11"
              style={{
                backgroundColor: `${project.color}22`,
                border: `1px solid ${project.color}55`,
              }}
            />
            <div className="min-w-0">
              <h2 className="break-words font-display text-lg font-semibold text-ink sm:text-xl">
                {project.name}
              </h2>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                <Badge tone={priorityMeta.tone}>{priorityMeta.label} priority</Badge>
                <Badge tone="neutral">
                  <Tag size={11} />
                  {project.category}
                </Badge>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close project details"
            className="shrink-0 rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-white/[0.08] hover:text-ink"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">
          <div>
            <h3 className="text-xs font-medium uppercase tracking-wider text-ink-faint">
              Description
            </h3>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-ink-muted">
              {project.description || 'No description added yet.'}
            </p>
          </div>

          <div className="mt-6 rounded-xl border border-white/[0.08] bg-navy-deep/60 p-4">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-medium text-ink-muted">Progress</span>
              <span className="font-semibold text-accent">{progressDraft}% complete</span>
            </div>
            <ProgressBar value={progressDraft} color={project.color} />
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={progressDraft}
              disabled={busy}
              onChange={(e) => setProgressDraft(Number(e.target.value))}
              onMouseUp={() => void commitProgress(progressDraft)}
              onTouchEnd={() => void commitProgress(progressDraft)}
              onKeyUp={() => void commitProgress(progressDraft)}
              className="mt-3 h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-white/[0.12] accent-[#4FD1C5]"
            />
            <p className="mt-1.5 text-[11px] text-ink-faint">
              Drag to adjust progress. Setting to 100% automatically marks the project Done.
            </p>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-white/[0.08] bg-navy-deep/60 p-3.5">
              <p className="flex items-center gap-1.5 text-xs text-ink-faint">
                <CalendarClock size={13} />
                Deadline
              </p>
              <p
                className={`mt-1 text-sm font-medium ${
                  deadlineState === 'overdue'
                    ? 'text-red-300'
                    : deadlineState === 'soon'
                    ? 'text-amber-300'
                    : 'text-ink'
                }`}
              >
                {formatDeadline(project.dueDate)}
                {deadlineState === 'overdue' && ' · Overdue'}
                {deadlineState === 'soon' && ' · Due soon'}
              </p>
            </div>

            <div className="rounded-xl border border-white/[0.08] bg-navy-deep/60 p-3.5">
              <p className="flex items-center gap-1.5 text-xs text-ink-faint">
                <CheckSquare size={13} />
                Tasks
              </p>
              <p className="mt-1 text-sm font-medium text-ink">
                {project.taskCount.done} of {project.taskCount.total} done
              </p>
            </div>

            <Link
              to={`/notes?project=${encodeURIComponent(project.id)}`}
              onClick={onClose}
              className="rounded-xl border border-white/[0.08] bg-navy-deep/60 p-3.5 transition-colors hover:border-accent/40 hover:bg-navy-deep/90"
            >
              <p className="flex items-center gap-1.5 text-xs text-ink-faint">
                <FileText size={13} />
                Docs & notes
              </p>
              <p className="mt-1 text-sm font-medium text-accent">
                {linkedDocsCount} {linkedDocsCount === 1 ? 'note' : 'notes'} →
              </p>
            </Link>
          </div>

          <div className="mt-4 flex flex-wrap justify-between gap-2 text-xs text-ink-faint">
            <span>Created {formatTimestamp(project.createdAt)}</span>
            <span>Updated {formatTimestamp(project.updatedAt)}</span>
          </div>

          {error && (
            <p className="mt-4 rounded-xl border border-red-400/30 bg-red-400/10 px-3.5 py-2.5 text-xs text-red-300">
              {error}
            </p>
          )}
        </div>

        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] bg-navy-deep/40 px-5 py-4 sm:px-7">
          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              disabled={busy}
              className="flex items-center gap-1.5 rounded-xl border border-red-400/30 bg-red-400/10 px-3.5 py-2 text-xs font-medium text-red-300 transition-colors hover:bg-red-400/20"
            >
              <Trash2 size={14} />
              Delete project
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-red-300">Delete permanently?</span>
              <button
                type="button"
                onClick={handleDelete}
                disabled={busy}
                className="rounded-lg bg-red-500/90 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-red-500 disabled:opacity-60"
              >
                {busy ? 'Deleting…' : 'Confirm'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                disabled={busy}
                className="rounded-lg border border-white/[0.14] px-2.5 py-1.5 text-xs text-ink-muted hover:text-ink"
              >
                Cancel
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              onClose();
              onEdit(project);
            }}
            disabled={busy}
            className="flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-navy-deep shadow-glow transition-all hover:brightness-110 active:scale-[0.98]"
          >
            <Pencil size={14} />
            Edit project
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
