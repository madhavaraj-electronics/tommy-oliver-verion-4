import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Flame,
  Pencil,
  Plus,
  Target,
  Trash2,
} from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { EmptyState } from '@/components/ui/EmptyState';
import { StatCard } from '@/components/ui/StatCard';
import { GoalModal } from '@/components/goals/GoalModal';
import { HabitModal } from '@/components/personal/PersonalModals';
import { useWorkspace } from '@/context/WorkspaceContext';
import { formatGoalTarget } from '@/lib/workspaceData';
import type { Goal, GoalInput, GoalStatus, Habit } from '@/types';

const dayLabels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

const STATUS_BADGE: Record<GoalStatus, { label: string; tone: 'accent' | 'green' | 'amber' }> = {
  active: { label: 'Active', tone: 'accent' },
  achieved: { label: 'Achieved', tone: 'green' },
  paused: { label: 'Paused', tone: 'amber' },
};

export function GoalsHabitsPage() {
  const {
    goals,
    createGoal,
    updateGoal,
    toggleGoalMilestone,
    deleteGoal,
    habits,
    saveHabit,
    toggleHabitDay,
    deleteHabit,
  } = useWorkspace();

  const [statusFilter, setStatusFilter] = useState<'all' | GoalStatus>('all');

  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [confirmGoalDeleteId, setConfirmGoalDeleteId] = useState<string | null>(null);

  const [habitModalOpen, setHabitModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [confirmHabitDeleteId, setConfirmHabitDeleteId] = useState<string | null>(null);

  const filteredGoals = useMemo(() => {
    if (statusFilter === 'all') return goals;
    return goals.filter((g) => g.status === statusFilter);
  }, [goals, statusFilter]);

  const activeGoalsCount = useMemo(
    () => goals.filter((g) => g.status === 'active').length,
    [goals]
  );
  const achievedGoalsCount = useMemo(
    () => goals.filter((g) => g.status === 'achieved').length,
    [goals]
  );
  const avgGoalProgress = useMemo(() => {
    if (goals.length === 0) return 0;
    return Math.round(goals.reduce((sum, g) => sum + g.progress, 0) / goals.length);
  }, [goals]);
  const topStreak = useMemo(
    () => habits.reduce((max, h) => Math.max(max, h.streak), 0),
    [habits]
  );

  const openNewGoal = () => {
    setEditingGoal(null);
    setGoalModalOpen(true);
  };

  const openEditGoal = (goal: Goal) => {
    setEditingGoal(goal);
    setGoalModalOpen(true);
  };

  const handleSaveGoal = (input: GoalInput, existingId?: string) => {
    if (existingId) {
      updateGoal(existingId, input);
    } else {
      createGoal(input);
    }
  };

  const openNewHabit = () => {
    setEditingHabit(null);
    setHabitModalOpen(true);
  };

  const openEditHabit = (habit: Habit) => {
    setEditingHabit(habit);
    setHabitModalOpen(true);
  };

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Goals & Habits"
        subtitle="Long-term targets and the daily routines that get you there."
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={openNewHabit}
              className="flex items-center gap-2 rounded-xl border border-white/[0.12] bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:border-accent/40 hover:text-accent"
            >
              <Plus size={16} />
              New habit
            </button>
            <button
              type="button"
              onClick={openNewGoal}
              className="flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-navy-deep shadow-glow transition-all duration-200 hover:brightness-110 active:scale-[0.98]"
            >
              <Plus size={16} />
              New goal
            </button>
          </div>
        }
      />

      {/* Quick overview KPIs */}
      <div className="mb-8 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard
          label="Active goals"
          value={String(activeGoalsCount)}
          hint={`${goals.length} total`}
          icon={Target}
        />
        <StatCard
          label="Achieved"
          value={String(achievedGoalsCount)}
          hint={goals.length === 0 ? 'Set your first goal' : 'Completed milestones'}
          icon={CheckCircle2}
        />
        <StatCard
          label="Avg progress"
          value={`${avgGoalProgress}%`}
          hint="Across all goals"
          icon={Target}
        />
        <StatCard
          label="Best streak"
          value={`${topStreak}d`}
          hint={`${habits.length} habits tracked`}
          icon={Flame}
        />
      </div>

      {/* Goals section */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
          <Target size={18} className="text-accent" />
          Goals
        </h2>

        {goals.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {(['all', 'active', 'achieved', 'paused'] as const).map((filter) => {
              const count =
                filter === 'all' ? goals.length : goals.filter((g) => g.status === filter).length;
              const active = statusFilter === filter;
              return (
                <button
                  key={filter}
                  type="button"
                  onClick={() => setStatusFilter(filter)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium capitalize transition-colors ${
                    active
                      ? 'border-accent/40 bg-accent/15 text-accent'
                      : 'border-white/[0.08] bg-white/[0.03] text-ink-muted hover:text-ink'
                  }`}
                >
                  {filter} ({count})
                </button>
              );
            })}
          </div>
        )}
      </div>

      {filteredGoals.length === 0 ? (
        <EmptyState
          icon={Target}
          title={goals.length === 0 ? 'No goals yet' : 'No goals in this view'}
          description={
            goals.length === 0
              ? 'Define your first long-term goal and break it down into milestones you can check off.'
              : 'Try switching status filters or add a new goal.'
          }
          action={
            <button
              type="button"
              onClick={openNewGoal}
              className="flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-navy-deep shadow-glow transition-all hover:brightness-110"
            >
              <Plus size={16} />
              Create goal
            </button>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredGoals.map((goal) => {
            const statusMeta = STATUS_BADGE[goal.status];
            const targetText = formatGoalTarget(goal.targetDate, goal.target);
            const isConfirming = confirmGoalDeleteId === goal.id;
            const doneMilestones = goal.milestones.filter((m) => m.done).length;

            return (
              <Card
                key={goal.id}
                className="flex flex-col p-6 transition-all duration-300 hover:-translate-y-0.5 hover:border-accent/30"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="break-words font-display font-semibold text-ink">{goal.title}</h3>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                      {goal.category && <Badge tone="neutral">{goal.category}</Badge>}
                      {targetText !== 'No target' && <Badge tone="blue">{targetText}</Badge>}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditGoal(goal)}
                      aria-label="Edit goal"
                      title="Edit goal"
                      className="rounded-lg p-1.5 text-ink-faint transition-colors hover:bg-white/[0.08] hover:text-ink"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmGoalDeleteId(isConfirming ? null : goal.id)}
                      aria-label="Delete goal"
                      title="Delete goal"
                      className="rounded-lg p-1.5 text-ink-faint transition-colors hover:bg-red-400/15 hover:text-red-300"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {goal.description && (
                  <p className="mt-3 text-sm leading-relaxed text-ink-muted">{goal.description}</p>
                )}

                <div className="mt-4">
                  <div className="mb-1.5 flex justify-between text-xs text-ink-faint">
                    <span>
                      Progress
                      {goal.milestones.length > 0 &&
                        ` · ${doneMilestones}/${goal.milestones.length} milestones`}
                    </span>
                    <span className="font-semibold text-ink">{goal.progress}%</span>
                  </div>
                  <ProgressBar value={goal.progress} />
                </div>

                {goal.milestones.length > 0 && (
                  <ul className="mt-4 flex-1 space-y-2">
                    {goal.milestones.map((m) => (
                      <li key={m.id}>
                        <button
                          type="button"
                          onClick={() => toggleGoalMilestone(goal.id, m.id)}
                          className="flex w-full items-center gap-2.5 rounded-lg px-1 py-1 text-left text-sm transition-colors hover:bg-white/[0.04]"
                        >
                          {m.done ? (
                            <CheckCircle2 size={16} className="shrink-0 text-accent" />
                          ) : (
                            <Circle size={16} className="shrink-0 text-ink-faint" />
                          )}
                          <span
                            className={`break-words ${
                              m.done ? 'text-ink-faint line-through' : 'text-ink-muted'
                            }`}
                          >
                            {m.label}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}

                {isConfirming && (
                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/[0.06] pt-3 text-xs">
                    <span className="text-red-300">Delete this goal?</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          deleteGoal(goal.id);
                          setConfirmGoalDeleteId(null);
                        }}
                        className="rounded-lg bg-red-500/90 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-red-500"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmGoalDeleteId(null)}
                        className="text-[11px] text-ink-muted hover:text-ink"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Habits section */}
      <div className="mb-4 mt-10 flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
          <Flame size={18} className="text-accent" />
          Habits this week
        </h2>
        <button
          type="button"
          onClick={openNewHabit}
          className="flex items-center gap-1.5 rounded-xl border border-accent/30 bg-accent/10 px-3 py-1.5 text-xs font-medium text-accent transition-colors hover:bg-accent/20"
        >
          <Plus size={14} />
          Add habit
        </button>
      </div>

      {habits.length === 0 ? (
        <EmptyState
          icon={Flame}
          title="No habits tracked yet"
          description="Add small daily habits to build consistency alongside your long-term goals."
          action={
            <button
              type="button"
              onClick={openNewHabit}
              className="flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-navy-deep shadow-glow"
            >
              <Plus size={16} />
              Add habit
            </button>
          }
        />
      ) : (
        <Card className="divide-y divide-white/[0.05] overflow-hidden">
          {habits.map((habit) => {
            const doneCount = habit.week.filter(Boolean).length;
            const isConfirming = confirmHabitDeleteId === habit.id;

            return (
              <div key={habit.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
                <div className="min-w-[180px] flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-medium text-ink">{habit.name}</p>
                    {habit.category && (
                      <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] text-ink-faint">
                        {habit.category}
                      </span>
                    )}
                  </div>
                  {habit.description && (
                    <p className="mt-0.5 text-xs text-ink-muted">{habit.description}</p>
                  )}
                  <p className="mt-1 flex items-center gap-2 text-xs text-ink-faint">
                    <span className="flex items-center gap-1">
                      <Flame size={11} className="text-amber-400" />
                      {habit.streak} day streak
                    </span>
                    <span>· {doneCount}/7 this week</span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex gap-1.5">
                    {habit.week.map((done, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => toggleHabitDay(habit.id, i)}
                        aria-label={`Mark ${habit.name} for day ${dayLabels[i]}`}
                        className={`flex h-8 w-8 items-center justify-center rounded-lg text-[10px] font-semibold transition-all duration-200 ${
                          done
                            ? 'bg-accent/20 text-accent ring-1 ring-accent/40'
                            : 'bg-white/[0.04] text-ink-faint ring-1 ring-white/[0.06] hover:text-ink'
                        }`}
                      >
                        {dayLabels[i]}
                      </button>
                    ))}
                  </div>

                  {isConfirming ? (
                    <div className="flex items-center gap-1.5 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          deleteHabit(habit.id);
                          setConfirmHabitDeleteId(null);
                        }}
                        className="rounded-lg bg-red-500/90 px-2 py-1 text-[11px] font-semibold text-white hover:bg-red-500"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmHabitDeleteId(null)}
                        className="rounded-lg border border-white/[0.12] px-2 py-1 text-[11px] text-ink-muted hover:text-ink"
                      >
                        No
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditHabit(habit)}
                        aria-label="Edit habit"
                        className="rounded-lg p-1.5 text-ink-faint transition-colors hover:bg-white/[0.08] hover:text-ink"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmHabitDeleteId(habit.id)}
                        aria-label="Delete habit"
                        className="rounded-lg p-1.5 text-ink-faint transition-colors hover:bg-red-400/15 hover:text-red-300"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </Card>
      )}

      <GoalModal
        open={goalModalOpen}
        goal={editingGoal}
        onClose={() => setGoalModalOpen(false)}
        onSave={handleSaveGoal}
        onDelete={deleteGoal}
      />

      <HabitModal
        open={habitModalOpen}
        initial={editingHabit}
        onClose={() => setHabitModalOpen(false)}
        onSave={saveHabit}
      />
    </div>
  );
}
