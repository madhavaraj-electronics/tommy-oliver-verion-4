import { useEffect, useState, type FormEvent } from 'react';
import { CheckSquare, Plus, Square, Trash2 } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { toISODate } from '@/lib/workspaceData';
import type { Project, Subtask, Task, TaskInput, TaskPriority, TaskRecurrence, TaskStatus } from '@/types';

interface TaskFormModalProps {
  open: boolean;
  initialTask?: Task | null;
  defaultStatus?: TaskStatus;
  projects: Project[];
  onClose: () => void;
  onSubmit: (input: TaskInput) => void;
  onDelete?: (id: string) => void;
}

export function TaskFormModal({
  open,
  initialTask,
  defaultStatus = 'todo',
  projects,
  onClose,
  onSubmit,
  onDelete,
}: TaskFormModalProps) {
  const isEditing = Boolean(initialTask);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [projectId, setProjectId] = useState('');
  const [status, setStatus] = useState<TaskStatus>(defaultStatus);
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [dueDate, setDueDate] = useState('');
  const [estimatedMinutes, setEstimatedMinutes] = useState(60);
  const [recurrence, setRecurrence] = useState<TaskRecurrence>('none');
  const [tagsText, setTagsText] = useState('');
  const [subtasks, setSubtasks] = useState<Subtask[]>([]);
  const [newSubtask, setNewSubtask] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (initialTask) {
      setTitle(initialTask.title);
      setDescription(initialTask.description);
      setProjectId(initialTask.projectId);
      setStatus(initialTask.status);
      setPriority(initialTask.priority);
      setDueDate(initialTask.dueDate);
      setEstimatedMinutes(initialTask.estimatedMinutes || 60);
      setRecurrence(initialTask.recurrence);
      setTagsText(initialTask.tags.join(', '));
      setSubtasks(initialTask.subtasks);
    } else {
      setTitle('');
      setDescription('');
      setProjectId(projects[0]?.id ?? '');
      setStatus(defaultStatus);
      setPriority('medium');
      setDueDate(toISODate(new Date()));
      setEstimatedMinutes(60);
      setRecurrence('none');
      setTagsText('');
      setSubtasks([]);
    }
    setNewSubtask('');
    setConfirmDelete(false);
    setError(null);
  }, [open, initialTask, defaultStatus, projects]);

  const addSubtask = () => {
    const trimmed = newSubtask.trim();
    if (!trimmed) return;
    setSubtasks((prev) => [...prev, { id: crypto.randomUUID(), title: trimmed, done: false }]);
    setNewSubtask('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Task title is required.');
      return;
    }
    const tags = tagsText
      .split(',')
      .map((t) => t.trim().toLowerCase().replace(/^#/, ''))
      .filter(Boolean);

    onSubmit({
      title: title.trim(),
      description: description.trim(),
      projectId,
      status,
      priority,
      dueDate,
      estimatedMinutes: Math.max(15, Math.min(480, Number(estimatedMinutes) || 60)),
      recurrence,
      tags,
      subtasks,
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
      title={isEditing ? 'Edit task' : 'New task'}
      subtitle="Connect to a project, break down subtasks, set recurrence and time estimate."
      size="lg"
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2.5">
          <div>
            {isEditing && onDelete && initialTask && (
              !confirmDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="flex items-center gap-1.5 rounded-xl border border-red-400/30 bg-red-400/10 px-3.5 py-2 text-xs font-medium text-red-300 transition-colors hover:bg-red-400/20"
                >
                  <Trash2 size={14} />
                  Delete
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onDelete(initialTask.id);
                      onClose();
                    }}
                    className="rounded-lg bg-red-500/90 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-500"
                  >
                    Confirm delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="rounded-lg border border-white/[0.14] px-2.5 py-1.5 text-xs text-ink-muted hover:text-ink"
                  >
                    Cancel
                  </button>
                </div>
              )
            )}
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/[0.14] px-4 py-2 text-sm font-medium text-ink-muted transition-colors hover:bg-white/[0.06] hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="task-form"
              className="rounded-xl bg-accent px-5 py-2 text-sm font-semibold text-navy-deep shadow-glow transition-all hover:brightness-110 active:scale-[0.98]"
            >
              {isEditing ? 'Save task' : 'Create task'}
            </button>
          </div>
        </div>
      }
    >
      <form id="task-form" onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="task-title" className={labelClass}>
            Title *
          </label>
          <input
            id="task-title"
            required
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Ship landing page updates"
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="task-desc" className={labelClass}>
            Description
          </label>
          <textarea
            id="task-desc"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Notes, links, or acceptance criteria…"
            className={`${inputClass} resize-none`}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="task-project" className={labelClass}>
              Project
            </label>
            <select
              id="task-project"
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className={inputClass}
            >
              <option value="" className="bg-navy-deep">No project</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id} className="bg-navy-deep">
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="task-status" className={labelClass}>
              Status
            </label>
            <select
              id="task-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as TaskStatus)}
              className={inputClass}
            >
              <option value="todo" className="bg-navy-deep">To Do</option>
              <option value="in_progress" className="bg-navy-deep">In Progress</option>
              <option value="done" className="bg-navy-deep">Done</option>
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="task-priority" className={labelClass}>
              Priority
            </label>
            <select
              id="task-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              className={inputClass}
            >
              <option value="high" className="bg-navy-deep">High</option>
              <option value="medium" className="bg-navy-deep">Medium</option>
              <option value="low" className="bg-navy-deep">Low</option>
            </select>
          </div>

          <div>
            <label htmlFor="task-due" className={labelClass}>
              Due date
            </label>
            <input
              id="task-due"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="task-est" className={labelClass}>
              Est. minutes
            </label>
            <input
              id="task-est"
              type="number"
              min={15}
              max={480}
              step={15}
              value={estimatedMinutes}
              onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
              className={inputClass}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="task-recurrence" className={labelClass}>
              Recurrence
            </label>
            <select
              id="task-recurrence"
              value={recurrence}
              onChange={(e) => setRecurrence(e.target.value as TaskRecurrence)}
              className={inputClass}
            >
              <option value="none" className="bg-navy-deep">Does not repeat</option>
              <option value="daily" className="bg-navy-deep">Daily</option>
              <option value="weekly" className="bg-navy-deep">Weekly</option>
              <option value="monthly" className="bg-navy-deep">Monthly</option>
            </select>
          </div>

          <div>
            <label htmlFor="task-tags" className={labelClass}>
              Tags (comma separated)
            </label>
            <input
              id="task-tags"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="design, urgent, api"
              className={inputClass}
            />
          </div>
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-navy-deep/50 p-4">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-xs font-medium text-ink-muted">
              Subtasks ({subtasks.filter((s) => s.done).length}/{subtasks.length})
            </span>
          </div>
          <div className="space-y-2">
            {subtasks.map((st) => (
              <div key={st.id} className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    setSubtasks((prev) =>
                      prev.map((item) => (item.id === st.id ? { ...item, done: !item.done } : item))
                    )
                  }
                  className="text-accent"
                >
                  {st.done ? <CheckSquare size={16} /> : <Square size={16} className="text-ink-faint" />}
                </button>
                <span className={`flex-1 text-sm ${st.done ? 'text-ink-faint line-through' : 'text-ink'}`}>
                  {st.title}
                </span>
                <button
                  type="button"
                  onClick={() => setSubtasks((prev) => prev.filter((item) => item.id !== st.id))}
                  className="rounded p-1 text-ink-faint hover:bg-white/[0.06] hover:text-red-300"
                  aria-label="Remove subtask"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
          <div className="mt-3 flex gap-2">
            <input
              value={newSubtask}
              onChange={(e) => setNewSubtask(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addSubtask();
                }
              }}
              placeholder="Add a subtask…"
              className="flex-1 rounded-lg border border-white/[0.1] bg-navy-deep px-3 py-2 text-xs text-ink placeholder:text-ink-faint focus:border-accent/40 focus:outline-none"
            />
            <button
              type="button"
              onClick={addSubtask}
              className="flex items-center gap-1 rounded-lg border border-accent/30 bg-accent/15 px-3 py-2 text-xs font-medium text-accent hover:bg-accent/25"
            >
              <Plus size={13} />
              Add
            </button>
          </div>
        </div>

        {error && (
          <p className="rounded-xl border border-red-400/30 bg-red-400/10 px-3.5 py-2 text-xs text-red-300">
            {error}
          </p>
        )}
      </form>
    </Modal>
  );
}
