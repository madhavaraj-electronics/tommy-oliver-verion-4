import { useState } from 'react';
import {
  Bell,
  BookOpen,
  CheckCircle2,
  Circle,
  ClipboardList,
  Flame,
  Pencil,
  Plus,
  RotateCcw,
  Sunrise,
  Trash2,
} from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { EmptyState } from '@/components/ui/EmptyState';
import {
  HabitModal,
  ReminderModal,
  ResponsibilityModal,
  RoutineModal,
  StudyModal,
} from '@/components/personal/PersonalModals';
import { useWorkspace } from '@/context/WorkspaceContext';
import { formatDuration, formatShortDate, formatTime12h, toISODate } from '@/lib/workspaceData';
import type { Habit, Reminder, Responsibility, Routine, StudyActivity } from '@/types';

type Tab = 'routines' | 'study' | 'responsibilities' | 'reminders' | 'habits';

const dayLabels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

const tabs: { key: Tab; label: string; icon: typeof Sunrise }[] = [
  { key: 'routines', label: 'Routines', icon: Sunrise },
  { key: 'study', label: 'Study', icon: BookOpen },
  { key: 'responsibilities', label: 'Responsibilities', icon: ClipboardList },
  { key: 'reminders', label: 'Reminders', icon: Bell },
  { key: 'habits', label: 'Habits', icon: Flame },
];

export function PersonalLifePage() {
  const {
    routines,
    saveRoutine,
    toggleRoutineStep,
    resetRoutine,
    deleteRoutine,
    studyActivities,
    saveStudyActivity,
    logStudyMinutes,
    deleteStudyActivity,
    responsibilities,
    saveResponsibility,
    toggleResponsibility,
    deleteResponsibility,
    reminders,
    saveReminder,
    toggleReminder,
    deleteReminder,
    habits,
    saveHabit,
    toggleHabitDay,
    deleteHabit,
  } = useWorkspace();

  const [tab, setTab] = useState<Tab>('routines');
  const [routineModal, setRoutineModal] = useState<{ open: boolean; item: Routine | null }>({ open: false, item: null });
  const [studyModal, setStudyModal] = useState<{ open: boolean; item: StudyActivity | null }>({ open: false, item: null });
  const [respModal, setRespModal] = useState<{ open: boolean; item: Responsibility | null }>({ open: false, item: null });
  const [reminderModal, setReminderModal] = useState<{ open: boolean; item: Reminder | null }>({ open: false, item: null });
  const [habitModal, setHabitModal] = useState<{ open: boolean; item: Habit | null }>({ open: false, item: null });

  const today = toISODate(new Date());

  const openAddForCurrentTab = () => {
    if (tab === 'routines') setRoutineModal({ open: true, item: null });
    else if (tab === 'study') setStudyModal({ open: true, item: null });
    else if (tab === 'responsibilities') setRespModal({ open: true, item: null });
    else if (tab === 'reminders') setReminderModal({ open: true, item: null });
    else setHabitModal({ open: true, item: null });
  };

  const addLabel: Record<Tab, string> = {
    routines: 'New routine',
    study: 'New study item',
    responsibilities: 'New responsibility',
    reminders: 'New reminder',
    habits: 'New habit',
  };

  const totalStudyDone = studyActivities.reduce((sum, s) => sum + s.minutesDone, 0);
  const openRespCount = responsibilities.filter((r) => !r.done).length;
  const openRemindersCount = reminders.filter((r) => !r.completed).length;
  const bestStreak = habits.reduce((max, h) => Math.max(max, h.streak), 0);

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Personal Life"
        subtitle="Manage routines, study activities, responsibilities, reminders, and daily habits."
        actions={
          <button
            type="button"
            onClick={openAddForCurrentTab}
            className="flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-navy-deep shadow-glow transition-all hover:brightness-110"
          >
            <Plus size={16} />
            {addLabel[tab]}
          </button>
        }
      />

      {/* Quick summary strip */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs text-ink-faint">Routines</p>
          <p className="mt-1 font-display text-xl font-semibold text-ink">{routines.length}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-ink-faint">Study logged</p>
          <p className="mt-1 font-display text-xl font-semibold text-accent">{formatDuration(totalStudyDone)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-ink-faint">Open duties / alerts</p>
          <p className="mt-1 font-display text-xl font-semibold text-ink">
            {openRespCount} / {openRemindersCount}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-ink-faint">Best habit streak</p>
          <p className="mt-1 font-display text-xl font-semibold text-amber-300">{bestStreak}d</p>
        </Card>
      </div>

      {/* Section tabs */}
      <div className="mb-6 flex flex-wrap gap-2">
        {tabs.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition-all ${
              tab === key
                ? 'bg-accent/15 text-accent ring-1 ring-accent/40'
                : 'border border-white/[0.06] bg-white/[0.03] text-ink-muted hover:text-ink'
            }`}
          >
            <Icon size={14} />
            {label}
          </button>
        ))}
      </div>

      {/* Routines */}
      {tab === 'routines' &&
        (routines.length === 0 ? (
          <EmptyState
            icon={Sunrise}
            title="No routines yet"
            description="Create morning, afternoon, or evening routines with checkable steps."
            action={
              <button
                type="button"
                onClick={openAddForCurrentTab}
                className="flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-navy-deep shadow-glow"
              >
                <Plus size={16} />
                New routine
              </button>
            }
          />
        ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {routines.map((routine) => {
            const doneCount = routine.steps.filter((s) => s.done).length;
            const pct = routine.steps.length ? Math.round((doneCount / routine.steps.length) * 100) : 0;
            return (
              <Card key={routine.id} className="flex flex-col p-5 sm:p-6">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-display font-semibold text-ink">{routine.name}</h3>
                      <Badge tone="accent" className="capitalize">
                        {routine.timeOfDay}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-ink-faint">
                      Starts {formatTime12h(routine.startTime)} · {routine.completedDays} days completed
                    </p>
                  </div>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => resetRoutine(routine.id)}
                      title="Reset steps for today"
                      className="rounded-lg p-1.5 text-ink-faint hover:bg-white/[0.06] hover:text-accent"
                    >
                      <RotateCcw size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setRoutineModal({ open: true, item: routine })}
                      className="rounded-lg p-1.5 text-ink-faint hover:bg-white/[0.06] hover:text-ink"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteRoutine(routine.id)}
                      className="rounded-lg p-1.5 text-ink-faint hover:bg-red-400/15 hover:text-red-300"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="mb-1.5 flex justify-between text-xs text-ink-faint">
                    <span>{doneCount}/{routine.steps.length} steps</span>
                    <span>{pct}%</span>
                  </div>
                  <ProgressBar value={pct} />
                </div>

                <ul className="mt-4 flex-1 space-y-2">
                  {routine.steps.map((step) => (
                    <li key={step.id}>
                      <button
                        type="button"
                        onClick={() => toggleRoutineStep(routine.id, step.id)}
                        className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-sm transition-colors hover:bg-white/[0.04]"
                      >
                        {step.done ? (
                          <CheckCircle2 size={16} className="shrink-0 text-accent" />
                        ) : (
                          <Circle size={16} className="shrink-0 text-ink-faint" />
                        )}
                        <span className={step.done ? 'text-ink-faint line-through' : 'text-ink-muted'}>
                          {step.label}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </Card>
            );
          })}
        </div>
        ))}

      {/* Study Activities */}
      {tab === 'study' &&
        (studyActivities.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="No study activities yet"
            description="Track subjects, topics, and study minutes to stay consistent."
            action={
              <button
                type="button"
                onClick={openAddForCurrentTab}
                className="flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-navy-deep shadow-glow"
              >
                <Plus size={16} />
                New study item
              </button>
            }
          />
        ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {studyActivities.map((item) => {
            const pct = Math.min(100, Math.round((item.minutesDone / Math.max(1, item.minutesTarget)) * 100));
            return (
              <Card key={item.id} className="flex flex-col p-5 sm:p-6">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Badge
                      tone={
                        item.status === 'completed'
                          ? 'green'
                          : item.status === 'in_progress'
                          ? 'accent'
                          : 'blue'
                      }
                    >
                      {item.subject}
                    </Badge>
                    <h3 className="mt-2 font-display font-semibold text-ink">{item.topic}</h3>
                  </div>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => setStudyModal({ open: true, item })}
                      className="rounded-lg p-1.5 text-ink-faint hover:bg-white/[0.06] hover:text-ink"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteStudyActivity(item.id)}
                      className="rounded-lg p-1.5 text-ink-faint hover:bg-red-400/15 hover:text-red-300"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <p className="mt-2 flex-1 text-xs leading-relaxed text-ink-muted">
                  {item.notes || 'No notes added yet.'}
                </p>

                <div className="mt-4">
                  <div className="mb-1.5 flex justify-between text-xs text-ink-faint">
                    <span>
                      {formatDuration(item.minutesDone)} / {formatDuration(item.minutesTarget)}
                    </span>
                    <span>Due {formatShortDate(item.dueDate)}</span>
                  </div>
                  <ProgressBar value={pct} />
                </div>

                <div className="mt-4 flex gap-2">
                  <button
                    type="button"
                    onClick={() => logStudyMinutes(item.id, 15)}
                    className="flex-1 rounded-lg border border-accent/30 bg-accent/10 py-1.5 text-xs font-medium text-accent hover:bg-accent/20"
                  >
                    +15 min
                  </button>
                  <button
                    type="button"
                    onClick={() => logStudyMinutes(item.id, 30)}
                    className="flex-1 rounded-lg border border-accent/30 bg-accent/10 py-1.5 text-xs font-medium text-accent hover:bg-accent/20"
                  >
                    +30 min
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
        ))}

      {/* Responsibilities */}
      {tab === 'responsibilities' &&
        (responsibilities.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No responsibilities yet"
            description="Add recurring or one-time personal duties like bills, chores, and check-ins."
            action={
              <button
                type="button"
                onClick={openAddForCurrentTab}
                className="flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-navy-deep shadow-glow"
              >
                <Plus size={16} />
                New responsibility
              </button>
            }
          />
        ) : (
        <Card className="divide-y divide-white/[0.06] overflow-hidden">
          {responsibilities.map((item) => {
            const isOverdue = !item.done && item.nextDue && item.nextDue < today;
            return (
              <div key={item.id} className="flex flex-wrap items-center gap-3 px-4 py-4 sm:px-5">
                <button
                  type="button"
                  onClick={() => toggleResponsibility(item.id)}
                  className="shrink-0"
                  title={item.frequency !== 'once' ? 'Complete & advance next due date' : 'Mark complete'}
                >
                  {item.done ? (
                    <CheckCircle2 size={20} className="text-accent" />
                  ) : (
                    <Circle size={20} className="text-ink-faint hover:text-accent" />
                  )}
                </button>
                <div className="min-w-0 flex-1">
                  <p className={`text-sm font-medium ${item.done ? 'text-ink-faint line-through' : 'text-ink'}`}>
                    {item.title}
                  </p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-ink-faint">
                    <span className="capitalize">{item.area}</span>
                    <span>· {item.frequency}</span>
                    <span className={isOverdue ? 'font-medium text-red-300' : ''}>
                      · Due {formatShortDate(item.nextDue)}
                      {isOverdue && ' (Overdue)'}
                    </span>
                  </p>
                </div>
                <Badge tone={item.priority === 'high' ? 'amber' : item.priority === 'medium' ? 'blue' : 'neutral'}>
                  {item.priority}
                </Badge>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => setRespModal({ open: true, item })}
                    className="rounded-lg p-1.5 text-ink-faint hover:bg-white/[0.06] hover:text-ink"
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteResponsibility(item.id)}
                    className="rounded-lg p-1.5 text-ink-faint hover:bg-red-400/15 hover:text-red-300"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </Card>
        ))}

      {/* Reminders */}
      {tab === 'reminders' &&
        (reminders.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="No reminders yet"
            description="Add dated reminders with AM/PM times so nothing slips through."
            action={
              <button
                type="button"
                onClick={openAddForCurrentTab}
                className="flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-navy-deep shadow-glow"
              >
                <Plus size={16} />
                New reminder
              </button>
            }
          />
        ) : (
        <Card className="divide-y divide-white/[0.06] overflow-hidden">
          {[...reminders]
            .sort((a, b) => Number(a.completed) - Number(b.completed) || a.date.localeCompare(b.date))
            .map((item) => {
              const isOverdue = !item.completed && item.date < today;
              return (
                <div key={item.id} className="flex flex-wrap items-center gap-3 px-4 py-4 sm:px-5">
                  <button type="button" onClick={() => toggleReminder(item.id)} className="shrink-0">
                    {item.completed ? (
                      <CheckCircle2 size={20} className="text-accent" />
                    ) : (
                      <Circle size={20} className="text-ink-faint hover:text-accent" />
                    )}
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className={`text-sm font-medium ${item.completed ? 'text-ink-faint line-through' : 'text-ink'}`}>
                      {item.title}
                    </p>
                    <p className={`mt-0.5 text-xs ${isOverdue ? 'text-red-300' : 'text-ink-faint'}`}>
                      {formatShortDate(item.date)} at {formatTime12h(item.time)}
                      {isOverdue && ' · Overdue'}
                    </p>
                  </div>
                  <Badge tone={item.category === 'bill' ? 'amber' : item.category === 'health' ? 'green' : 'accent'} className="capitalize">
                    {item.category}
                  </Badge>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => setReminderModal({ open: true, item })}
                      className="rounded-lg p-1.5 text-ink-faint hover:bg-white/[0.06] hover:text-ink"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteReminder(item.id)}
                      className="rounded-lg p-1.5 text-ink-faint hover:bg-red-400/15 hover:text-red-300"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
        </Card>
        ))}

      {/* Habits */}
      {tab === 'habits' &&
        (habits.length === 0 ? (
          <EmptyState
            icon={Flame}
            title="No habits yet"
            description="Add daily habits to track streaks and weekly consistency."
            action={
              <button
                type="button"
                onClick={openAddForCurrentTab}
                className="flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-navy-deep shadow-glow"
              >
                <Plus size={16} />
                New habit
              </button>
            }
          />
        ) : (
        <Card className="divide-y divide-white/[0.06] overflow-hidden">
          {habits.map((habit) => (
            <div key={habit.id} className="flex flex-wrap items-center gap-4 px-4 py-4 sm:px-5">
              <div className="min-w-[160px] flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-medium text-ink">{habit.name}</p>
                  {habit.category && <Badge tone="neutral">{habit.category}</Badge>}
                </div>
                <p className="mt-0.5 flex items-center gap-1.5 text-xs text-ink-faint">
                  <Flame size={11} className="text-amber-400" />
                  {habit.streak} day streak
                  {habit.description && ` · ${habit.description}`}
                </p>
              </div>
              <div className="flex gap-1.5">
                {habit.week.map((done, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => toggleHabitDay(habit.id, i)}
                    aria-label={`Toggle ${habit.name} day ${dayLabels[i]}`}
                    className={`flex h-8 w-8 items-center justify-center rounded-lg text-[10px] font-semibold transition-all ${
                      done
                        ? 'bg-accent/20 text-accent ring-1 ring-accent/40'
                        : 'bg-white/[0.04] text-ink-faint ring-1 ring-white/[0.08] hover:border-accent/30 hover:text-ink'
                    }`}
                  >
                    {dayLabels[i]}
                  </button>
                ))}
              </div>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => setHabitModal({ open: true, item: habit })}
                  className="rounded-lg p-1.5 text-ink-faint hover:bg-white/[0.06] hover:text-ink"
                >
                  <Pencil size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => deleteHabit(habit.id)}
                  className="rounded-lg p-1.5 text-ink-faint hover:bg-red-400/15 hover:text-red-300"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </Card>
        ))}

      <RoutineModal
        open={routineModal.open}
        initial={routineModal.item}
        onClose={() => setRoutineModal({ open: false, item: null })}
        onSave={saveRoutine}
      />
      <StudyModal
        open={studyModal.open}
        initial={studyModal.item}
        onClose={() => setStudyModal({ open: false, item: null })}
        onSave={saveStudyActivity}
      />
      <ResponsibilityModal
        open={respModal.open}
        initial={respModal.item}
        onClose={() => setRespModal({ open: false, item: null })}
        onSave={saveResponsibility}
      />
      <ReminderModal
        open={reminderModal.open}
        initial={reminderModal.item}
        onClose={() => setReminderModal({ open: false, item: null })}
        onSave={saveReminder}
      />
      <HabitModal
        open={habitModal.open}
        initial={habitModal.item}
        onClose={() => setHabitModal({ open: false, item: null })}
        onSave={saveHabit}
      />
    </div>
  );
}
