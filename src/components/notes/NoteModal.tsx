import { useEffect, useState, type FormEvent } from 'react';
import { FolderKanban, Pin, PinOff, Trash2 } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { NOTE_CATEGORIES, formatNoteTimestamp } from '@/lib/notes';
import type { Note, NoteInput, Project } from '@/types';

interface NoteModalProps {
  open: boolean;
  note: Note | null;
  projects: Project[];
  defaultProjectId?: string;
  onClose: () => void;
  onSave: (input: NoteInput, existingId?: string) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
}

const fieldClass =
  'w-full rounded-xl border border-white/[0.12] bg-navy-deep/80 px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-faint focus:border-accent/50 focus:outline-none focus:ring-2 focus:ring-accent/20';

export function NoteModal({
  open,
  note,
  projects,
  defaultProjectId = '',
  onClose,
  onSave,
  onDelete,
}: NoteModalProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Documentation');
  const [projectId, setProjectId] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [body, setBody] = useState('');
  const [pinned, setPinned] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setBusy(false);
    setConfirmDelete(false);
    if (note) {
      setTitle(note.title);
      setCategory(note.category || note.tag || 'General');
      setProjectId(note.projectId || '');
      setTagsText((note.tags ?? []).join(', '));
      setBody(note.body);
      setPinned(Boolean(note.pinned));
    } else {
      setTitle('');
      setCategory(defaultProjectId ? 'Documentation' : 'General');
      setProjectId(defaultProjectId);
      setTagsText('');
      setBody('');
      setPinned(false);
    }
  }, [open, note, defaultProjectId]);

  const parsedTags = tagsText
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);

  const wordCount = body.trim() ? body.trim().split(/\s+/).length : 0;
  const charCount = body.length;

  const handleSubmit = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!title.trim()) {
      setError('Please enter a title for your note.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onSave(
        {
          title: title.trim(),
          category: category.trim() || 'General',
          projectId,
          tags: Array.from(new Set(parsedTags)),
          body,
          pinned,
        },
        note?.id
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save note.');
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!note || !onDelete) return;
    setBusy(true);
    setError(null);
    try {
      await onDelete(note.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete note.');
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={busy}
      size="xl"
      title={note ? 'Edit note' : 'New note'}
      subtitle={
        note
          ? `Last updated ${formatNoteTimestamp(note.updatedAt)}`
          : 'Capture knowledge, specs, meeting notes, or project documentation.'
      }
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-3">
          <div>
            {note && onDelete && !confirmDelete && (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                disabled={busy}
                className="flex items-center gap-1.5 rounded-xl border border-red-400/30 bg-red-400/10 px-3.5 py-2 text-xs font-medium text-red-300 transition-colors hover:bg-red-400/20 disabled:opacity-60"
              >
                <Trash2 size={14} />
                Delete
              </button>
            )}
            {note && onDelete && confirmDelete && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-red-300">Delete permanently?</span>
                <button
                  type="button"
                  onClick={() => void handleDelete()}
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
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="rounded-xl border border-white/[0.12] px-4 py-2 text-sm font-medium text-ink-muted transition-colors hover:bg-white/[0.06] hover:text-ink disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="note-editor-form"
              disabled={busy}
              className="rounded-xl bg-accent px-5 py-2 text-sm font-semibold text-navy-deep shadow-glow transition-all hover:brightness-110 active:scale-[0.98] disabled:opacity-60"
            >
              {busy ? 'Saving…' : note ? 'Save changes' : 'Create note'}
            </button>
          </div>
        </div>
      }
    >
      <form id="note-editor-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label htmlFor="note-title" className="mb-1.5 block text-xs font-medium text-ink-muted">
              Title *
            </label>
            <input
              id="note-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. API Architecture Overview"
              className={fieldClass}
              autoFocus
            />
          </div>
          <button
            type="button"
            onClick={() => setPinned((p) => !p)}
            className={`flex shrink-0 items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-medium transition-colors ${
              pinned
                ? 'border-accent/40 bg-accent/15 text-accent'
                : 'border-white/[0.12] bg-navy-deep/60 text-ink-muted hover:text-ink'
            }`}
          >
            {pinned ? <Pin size={14} /> : <PinOff size={14} />}
            {pinned ? 'Pinned' : 'Pin note'}
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="note-category"
              className="mb-1.5 block text-xs font-medium text-ink-muted"
            >
              Category
            </label>
            <input
              id="note-category"
              list="note-category-presets"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Documentation, Ideas, Work…"
              className={fieldClass}
            />
            <datalist id="note-category-presets">
              {NOTE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat} />
              ))}
            </datalist>
          </div>

          <div>
            <label
              htmlFor="note-project"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-ink-muted"
            >
              <FolderKanban size={13} className="text-ink-faint" />
              Linked project
            </label>
            <select
              id="note-project"
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className={fieldClass}
            >
              <option value="">Standalone (no project)</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="note-tags" className="mb-1.5 block text-xs font-medium text-ink-muted">
            Tags (comma-separated)
          </label>
          <input
            id="note-tags"
            value={tagsText}
            onChange={(e) => setTagsText(e.target.value)}
            placeholder="e.g. specs, backend, onboarding"
            className={fieldClass}
          />
          {parsedTags.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {Array.from(new Set(parsedTags)).map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-white/[0.1] bg-white/[0.06] px-2.5 py-0.5 text-[11px] text-ink-muted"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="note-body" className="text-xs font-medium text-ink-muted">
              Content
            </label>
            <span className="text-[11px] text-ink-faint">
              {wordCount} {wordCount === 1 ? 'word' : 'words'} · {charCount} chars
            </span>
          </div>
          <textarea
            id="note-body"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={10}
            placeholder="Write documentation, meeting minutes, technical specs, or personal notes…"
            className={`${fieldClass} resize-y font-sans leading-relaxed`}
          />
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
