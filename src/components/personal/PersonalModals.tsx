import { useEffect, useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { TimePicker12h } from '@/components/ui/TimePicker12h';
import { toISODate } from '@/lib/workspaceData';
import type {
  Habit,
  Reminder,
  ReminderCategory,
  Responsibility,
  ResponsibilityArea,
  ResponsibilityFrequency,
  Routine,
  RoutineStep,
  RoutineTimeOfDay,
  StudyActivity,
  StudyStatus,
  TaskPriority,
} from '@/types';

const inputClass =
  'w-full rounded-xl border border-white/[0.12] bg-navy-deep/90 px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-faint focus:border-accent/50 focus:outline-none';
const labelClass = 'mb-1.5 block text-xs font-medium text-ink-muted';

export function RoutineModal({
  open,
  initial,
  onClose,
  onSave,
}: {
  open: boolean;
  initial?: Routine | null;
  onClose: () => void;
  onSave: (item: Omit<Routine, 'id' | 'userId'> & { id?: string }) => void;
}) {
  const [name, setName] = useState('');
  const [timeOfDay, setTimeOfDay] = useState<RoutineTimeOfDay>('morning');
  const [startTime, setStartTime] = useState('07:00');
  const [steps, setSteps] = useState<RoutineStep[]>([]);
  const [newStep, setNewStep] = useState('');

  useEffect(() => {
    if (!open) return;
    if (initial) {
      setName(initial.name);
      setTimeOfDay(initial.timeOfDay);
      setStartTime(initial.startTime);
      setSteps(initial.steps);
    } else {
      setName('');
      setTimeOfDay('morning');
      setStartTime('07:00');
      setSteps([]);
    }
    setNewStep('');
  }, [open, initial]);

  const addStep = () => {
    if (!newStep.trim()) return;
    setSteps((prev) => [...prev, { id: crypto.randomUUID(), label: newStep.trim(), done: false }]);
    setNewStep('');
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({
      id: initial?.id,
      name: name.trim(),
      timeOfDay,
      startTime,
      steps,
      completedDays: initial?.completedDays ?? 0,
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? 'Edit routine' : 'New routine'}
      size="md"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-white/[0.14] px-4 py-2 text-sm text-ink-muted hover:text-ink"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="routine-form"
            className="rounded-xl bg-accent px-5 py-2 text-sm font-semibold text-navy-deep shadow-glow"
          >
            Save routine
          </button>
        </>
      }
    >
      <form id="routine-form" onSubmit={submit} className="space-y-4">
        <div>
          <label className={labelClass}>Routine name *</label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Morning launch"
            className={inputClass}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
          <div className="min-w-0">
            <label className={labelClass}>Time of day</label>
            <select
              value={timeOfDay}
              onChange={(e) => setTimeOfDay(e.target.value as RoutineTimeOfDay)}
              className={inputClass}
            >
              <option value="morning" className="bg-navy-deep">Morning</option>
              <option value="afternoon" className="bg-navy-deep">Afternoon</option>
              <option value="evening" className="bg-navy-deep">Evening</option>
            </select>
          </div>
          <div className="min-w-0">
            <label className={labelClass}>Start time</label>
            <TimePicker12h value={startTime} onChange={setStartTime} />
          </div>
        </div>
        <div>
          <label className={labelClass}>Steps</label>
          <div className="space-y-2">
            {steps.map((s) => (
              <div key={s.id} className="flex items-center justify-between gap-2 rounded-lg bg-navy-deep/70 px-3 py-2 text-xs text-ink">
                <span className="truncate">{s.label}</span>
                <button
                  type="button"
                  onClick={() => setSteps((prev) => prev.filter((x) => x.id !== s.id))}
                  className="text-ink-faint hover:text-red-300"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
          <div className="mt-2.5 flex gap-2">
            <input
              value={newStep}
              onChange={(e) => setNewStep(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addStep();
                }
              }}
              placeholder="Add step…"
              className={inputClass}
            />
            <button
              type="button"
              onClick={addStep}
              className="shrink-0 rounded-xl border border-accent/30 bg-accent/15 px-3 text-accent hover:bg-accent/25"
            >
              <Plus size={15} />
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}

export function StudyModal({
  open,
  initial,
  onClose,
  onSave,
}: {
  open: boolean;
  initial?: StudyActivity | null;
  onClose: () => void;
  onSave: (item: Omit<StudyActivity, 'id' | 'userId'> & { id?: string }) => void;
}) {
  const [subject, setSubject] = useState('');
  const [topic, setTopic] = useState('');
  const [minutesTarget, setMinutesTarget] = useState(120);
  const [minutesDone, setMinutesDone] = useState(0);
  const [status, setStatus] = useState<StudyStatus>('planned');
  const [dueDate, setDueDate] = useState(toISODate(new Date()));
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!open) return;
    if (initial) {
      setSubject(initial.subject);
      setTopic(initial.topic);
      setMinutesTarget(initial.minutesTarget);
      setMinutesDone(initial.minutesDone);
      setStatus(initial.status);
      setDueDate(initial.dueDate);
      setNotes(initial.notes);
    } else {
      setSubject('');
      setTopic('');
      setMinutesTarget(120);
      setMinutesDone(0);
      setStatus('planned');
      setDueDate(toISODate(new Date()));
      setNotes('');
    }
  }, [open, initial]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !topic.trim()) return;
    onSave({
      id: initial?.id,
      subject: subject.trim(),
      topic: topic.trim(),
      minutesTarget: Math.max(15, Number(minutesTarget) || 60),
      minutesDone: Math.max(0, Number(minutesDone) || 0),
      status,
      dueDate,
      notes: notes.trim(),
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? 'Edit study activity' : 'New study activity'}
      size="md"
      footer={
        <>
          <button type="button" onClick={onClose} className="rounded-xl border border-white/[0.14] px-4 py-2 text-sm text-ink-muted hover:text-ink">
            Cancel
          </button>
          <button type="submit" form="study-form" className="rounded-xl bg-accent px-5 py-2 text-sm font-semibold text-navy-deep shadow-glow">
            Save activity
          </button>
        </>
      }
    >
      <form id="study-form" onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Subject *</label>
            <input required value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="System Design" className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value as StudyStatus)} className={inputClass}>
              <option value="planned" className="bg-navy-deep">Planned</option>
              <option value="in_progress" className="bg-navy-deep">In progress</option>
              <option value="completed" className="bg-navy-deep">Completed</option>
            </select>
          </div>
        </div>
        <div>
          <label className={labelClass}>Topic *</label>
          <input required value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Caching & rate limiting" className={inputClass} />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className={labelClass}>Target (min)</label>
            <input type="number" min={15} step={15} value={minutesTarget} onChange={(e) => setMinutesTarget(Number(e.target.value))} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Done (min)</label>
            <input type="number" min={0} step={15} value={minutesDone} onChange={(e) => setMinutesDone(Number(e.target.value))} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Due date</label>
            <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={inputClass} />
          </div>
        </div>
        <div>
          <label className={labelClass}>Notes</label>
          <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Key concepts or links…" className={`${inputClass} resize-none`} />
        </div>
      </form>
    </Modal>
  );
}

export function ResponsibilityModal({
  open,
  initial,
  onClose,
  onSave,
}: {
  open: boolean;
  initial?: Responsibility | null;
  onClose: () => void;
  onSave: (item: Omit<Responsibility, 'id' | 'userId'> & { id?: string }) => void;
}) {
  const [title, setTitle] = useState('');
  const [area, setArea] = useState<ResponsibilityArea>('home');
  const [frequency, setFrequency] = useState<ResponsibilityFrequency>('weekly');
  const [nextDue, setNextDue] = useState(toISODate(new Date()));
  const [priority, setPriority] = useState<TaskPriority>('medium');

  useEffect(() => {
    if (!open) return;
    if (initial) {
      setTitle(initial.title);
      setArea(initial.area);
      setFrequency(initial.frequency);
      setNextDue(initial.nextDue);
      setPriority(initial.priority);
    } else {
      setTitle('');
      setArea('home');
      setFrequency('weekly');
      setNextDue(toISODate(new Date()));
      setPriority('medium');
    }
  }, [open, initial]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave({
      id: initial?.id,
      title: title.trim(),
      area,
      frequency,
      nextDue,
      priority,
      done: initial?.done ?? false,
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? 'Edit responsibility' : 'New responsibility'}
      size="md"
      footer={
        <>
          <button type="button" onClick={onClose} className="rounded-xl border border-white/[0.14] px-4 py-2 text-sm text-ink-muted hover:text-ink">
            Cancel
          </button>
          <button type="submit" form="resp-form" className="rounded-xl bg-accent px-5 py-2 text-sm font-semibold text-navy-deep shadow-glow">
            Save responsibility
          </button>
        </>
      }
    >
      <form id="resp-form" onSubmit={submit} className="space-y-4">
        <div>
          <label className={labelClass}>Title *</label>
          <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Pay utility bills" className={inputClass} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Area</label>
            <select value={area} onChange={(e) => setArea(e.target.value as ResponsibilityArea)} className={inputClass}>
              <option value="home" className="bg-navy-deep">Home</option>
              <option value="finance" className="bg-navy-deep">Finance</option>
              <option value="family" className="bg-navy-deep">Family</option>
              <option value="health" className="bg-navy-deep">Health</option>
              <option value="admin" className="bg-navy-deep">Admin</option>
              <option value="other" className="bg-navy-deep">Other</option>
            </select>
          </div>
          <div>
            <label className={labelClass}>Frequency</label>
            <select value={frequency} onChange={(e) => setFrequency(e.target.value as ResponsibilityFrequency)} className={inputClass}>
              <option value="once" className="bg-navy-deep">One-time</option>
              <option value="daily" className="bg-navy-deep">Daily</option>
              <option value="weekly" className="bg-navy-deep">Weekly</option>
              <option value="monthly" className="bg-navy-deep">Monthly</option>
            </select>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Next due</label>
            <input type="date" value={nextDue} onChange={(e) => setNextDue(e.target.value)} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Priority</label>
            <select value={priority} onChange={(e) => setPriority(e.target.value as TaskPriority)} className={inputClass}>
              <option value="high" className="bg-navy-deep">High</option>
              <option value="medium" className="bg-navy-deep">Medium</option>
              <option value="low" className="bg-navy-deep">Low</option>
            </select>
          </div>
        </div>
      </form>
    </Modal>
  );
}

export function ReminderModal({
  open,
  initial,
  onClose,
  onSave,
}: {
  open: boolean;
  initial?: Reminder | null;
  onClose: () => void;
  onSave: (item: Omit<Reminder, 'id' | 'userId'> & { id?: string }) => void;
}) {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(toISODate(new Date()));
  const [time, setTime] = useState('09:00');
  const [category, setCategory] = useState<ReminderCategory>('personal');

  useEffect(() => {
    if (!open) return;
    if (initial) {
      setTitle(initial.title);
      setDate(initial.date);
      setTime(initial.time);
      setCategory(initial.category);
    } else {
      setTitle('');
      setDate(toISODate(new Date()));
      setTime('09:00');
      setCategory('personal');
    }
  }, [open, initial]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave({
      id: initial?.id,
      title: title.trim(),
      date,
      time,
      category,
      completed: initial?.completed ?? false,
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? 'Edit reminder' : 'New reminder'}
      size="md"
      footer={
        <>
          <button type="button" onClick={onClose} className="rounded-xl border border-white/[0.14] px-4 py-2 text-sm text-ink-muted hover:text-ink">
            Cancel
          </button>
          <button type="submit" form="reminder-form" className="rounded-xl bg-accent px-5 py-2 text-sm font-semibold text-navy-deep shadow-glow">
            Save reminder
          </button>
        </>
      }
    >
      <form id="reminder-form" onSubmit={submit} className="space-y-4">
        <div>
          <label className={labelClass}>Reminder *</label>
          <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Renew insurance policy" className={inputClass} />
        </div>
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
          <div className="min-w-0">
            <label className={labelClass}>Date</label>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} />
          </div>
          <div className="min-w-0">
            <label className={labelClass}>Time</label>
            <TimePicker12h value={time} onChange={setTime} />
          </div>
        </div>
        <div>
          <label className={labelClass}>Category</label>
          <select value={category} onChange={(e) => setCategory(e.target.value as ReminderCategory)} className={inputClass}>
            <option value="personal" className="bg-navy-deep">Personal</option>
            <option value="work" className="bg-navy-deep">Work</option>
            <option value="health" className="bg-navy-deep">Health</option>
            <option value="study" className="bg-navy-deep">Study</option>
            <option value="bill" className="bg-navy-deep">Bill</option>
          </select>
        </div>
      </form>
    </Modal>
  );
}

export function HabitModal({
  open,
  initial,
  onClose,
  onSave,
}: {
  open: boolean;
  initial?: Habit | null;
  onClose: () => void;
  onSave: (item: Omit<Habit, 'id' | 'userId'> & { id?: string }) => void;
}) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Health');

  useEffect(() => {
    if (!open) return;
    if (initial) {
      setName(initial.name);
      setDescription(initial.description ?? '');
      setCategory(initial.category ?? 'Health');
    } else {
      setName('');
      setDescription('');
      setCategory('Health');
    }
  }, [open, initial]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({
      id: initial?.id,
      name: name.trim(),
      description: description.trim() || undefined,
      category: category.trim() || 'General',
      streak: initial?.streak ?? 0,
      week: initial?.week ?? [false, false, false, false, false, false, false],
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? 'Edit habit' : 'New habit'}
      size="md"
      footer={
        <>
          <button type="button" onClick={onClose} className="rounded-xl border border-white/[0.14] px-4 py-2 text-sm text-ink-muted hover:text-ink">
            Cancel
          </button>
          <button type="submit" form="habit-form" className="rounded-xl bg-accent px-5 py-2 text-sm font-semibold text-navy-deep shadow-glow">
            Save habit
          </button>
        </>
      }
    >
      <form id="habit-form" onSubmit={submit} className="space-y-4">
        <div>
          <label className={labelClass}>Habit name *</label>
          <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Morning run" className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Description</label>
          <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Short cue or goal…" className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Category</label>
          <input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Health, Learning, Focus…" className={inputClass} />
        </div>
      </form>
    </Modal>
  );
}
