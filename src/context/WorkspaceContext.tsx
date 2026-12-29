import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useAuth } from '@/context/AuthContext';
import {
  createNoteRecord,
  deleteNoteRecord,
  listNotes,
  updateNoteRecord,
} from '@/lib/notes';
import {
  addDays,
  addMonths,
  findNextOpenSlot,
  getWorkspaceOwnerId,
  nextDateForRecurrence,
  readStoredList,
  seedGoals,
  seedHabits,
  seedReminders,
  seedResponsibilities,
  seedRoutines,
  seedStudyActivities,
  seedTasks,
  seedTimeBlocks,
  toISODate,
  writeStoredList,
} from '@/lib/workspaceData';
import type {
  Goal,
  GoalInput,
  Habit,
  Note,
  NoteInput,
  Reminder,
  Responsibility,
  Routine,
  StudyActivity,
  Task,
  TaskInput,
  TaskStatus,
  TimeBlock,
  TimeBlockInput,
} from '@/types';

const DAILY_LIMIT_KEY = 'workspace_daily_limit_hours';

interface WorkspaceContextValue {
  ownerId: string;
  // Tasks
  tasks: Task[];
  createTask: (input: TaskInput) => Task;
  updateTask: (id: string, input: Partial<TaskInput>) => void;
  setTaskStatus: (id: string, status: TaskStatus) => void;
  toggleSubtask: (taskId: string, subtaskId: string) => void;
  deleteTask: (id: string) => void;
  // Planner & Time Blocks
  timeBlocks: TimeBlock[];
  dailyLimitHours: number;
  setDailyLimitHours: (hours: number) => void;
  createTimeBlock: (input: TimeBlockInput) => TimeBlock;
  updateTimeBlock: (id: string, input: Partial<TimeBlockInput>) => void;
  deleteTimeBlock: (id: string) => void;
  scheduleTaskOnDate: (task: Task, date: string) => TimeBlock;
  rescheduleBlockToDate: (blockId: string, newDate: string) => void;
  // Personal Life
  routines: Routine[];
  saveRoutine: (routine: Omit<Routine, 'id' | 'userId'> & { id?: string }) => void;
  toggleRoutineStep: (routineId: string, stepId: string) => void;
  resetRoutine: (routineId: string) => void;
  deleteRoutine: (id: string) => void;

  studyActivities: StudyActivity[];
  saveStudyActivity: (item: Omit<StudyActivity, 'id' | 'userId'> & { id?: string }) => void;
  logStudyMinutes: (id: string, minutes: number) => void;
  deleteStudyActivity: (id: string) => void;

  responsibilities: Responsibility[];
  saveResponsibility: (item: Omit<Responsibility, 'id' | 'userId'> & { id?: string }) => void;
  toggleResponsibility: (id: string) => void;
  deleteResponsibility: (id: string) => void;

  reminders: Reminder[];
  saveReminder: (item: Omit<Reminder, 'id' | 'userId'> & { id?: string }) => void;
  toggleReminder: (id: string) => void;
  deleteReminder: (id: string) => void;

  habits: Habit[];
  saveHabit: (item: Omit<Habit, 'id' | 'userId'> & { id?: string }) => void;
  toggleHabitDay: (habitId: string, dayIndex: number) => void;
  deleteHabit: (id: string) => void;
  // Goals
  goals: Goal[];
  createGoal: (input: GoalInput) => Goal;
  updateGoal: (id: string, input: Partial<GoalInput>) => void;
  toggleGoalMilestone: (goalId: string, milestoneId: string) => void;
  deleteGoal: (id: string) => void;
  // Notes & Knowledge
  notes: Note[];
  notesLoading: boolean;
  notesError: string | null;
  createNote: (input: NoteInput) => Promise<Note>;
  updateNote: (id: string, input: Partial<NoteInput>) => Promise<Note>;
  togglePinNote: (id: string) => Promise<void>;
  deleteNote: (id: string) => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { userId } = useAuth();
  const ownerId = useMemo(() => getWorkspaceOwnerId(), []);
  const key = useCallback((name: string) => `workspace_${name}_${ownerId}`, [ownerId]);

  const [tasks, setTasks] = useState<Task[]>(() => {
    const list = readStoredList(key('tasks'), () => seedTasks(ownerId));
    const flag = 'workspace_prebuilt_tasks_cleared_v1';
    if (!localStorage.getItem(flag)) {
      const prebuilt = new Set(['t1', 't2', 't3', 't4', 't5', 't6', 't7', 't8', 't9']);
      const cleaned = list.filter((t) => !prebuilt.has(t.id));
      writeStoredList(key('tasks'), cleaned);
      localStorage.setItem(flag, '1');
      return cleaned;
    }
    return list;
  });
  const [timeBlocks, setTimeBlocks] = useState<TimeBlock[]>(() => {
    const list = readStoredList(key('time_blocks'), () => seedTimeBlocks(ownerId));
    const flag = 'workspace_prebuilt_blocks_cleared_v1';
    if (!localStorage.getItem(flag)) {
      const prebuilt = new Set(['tb1', 'tb2', 'tb3', 'tb4', 'tb5', 'tb6', 'tb7']);
      const cleaned = list.filter((b) => !prebuilt.has(b.id));
      writeStoredList(key('time_blocks'), cleaned);
      localStorage.setItem(flag, '1');
      return cleaned;
    }
    return list;
  });
  const [dailyLimitHours, setDailyLimitHoursState] = useState<number>(() => {
    const raw = Number(localStorage.getItem(DAILY_LIMIT_KEY));
    return Number.isFinite(raw) && raw >= 4 && raw <= 12 ? raw : 8;
  });
  const stripPrebuiltOnce = <T extends { id: string }>(
    name: string,
    seedFactory: () => T[],
    prebuiltIds: string[]
  ): T[] => {
    const list = readStoredList(key(name), seedFactory);
    const flag = `workspace_prebuilt_${name}_cleared_v1`;
    if (!localStorage.getItem(flag)) {
      const prebuilt = new Set(prebuiltIds);
      const cleaned = list.filter((item) => !prebuilt.has(item.id));
      writeStoredList(key(name), cleaned);
      localStorage.setItem(flag, '1');
      return cleaned;
    }
    return list;
  };

  const [routines, setRoutines] = useState<Routine[]>(() =>
    stripPrebuiltOnce('routines', () => seedRoutines(ownerId), ['rt1', 'rt2', 'rt3'])
  );
  const [studyActivities, setStudyActivities] = useState<StudyActivity[]>(() =>
    stripPrebuiltOnce('study', () => seedStudyActivities(ownerId), ['sa1', 'sa2', 'sa3'])
  );
  const [responsibilities, setResponsibilities] = useState<Responsibility[]>(() =>
    stripPrebuiltOnce('responsibilities', () => seedResponsibilities(ownerId), [
      'resp1',
      'resp2',
      'resp3',
      'resp4',
    ])
  );
  const [reminders, setReminders] = useState<Reminder[]>(() =>
    stripPrebuiltOnce('reminders', () => seedReminders(ownerId), ['rm1', 'rm2', 'rm3'])
  );
  const [habits, setHabits] = useState<Habit[]>(() =>
    stripPrebuiltOnce('habits', () => seedHabits(ownerId), ['h1', 'h2', 'h3', 'h4'])
  );
  const [goals, setGoals] = useState<Goal[]>(() =>
    stripPrebuiltOnce('goals', () => seedGoals(ownerId), ['g1', 'g2', 'g3'])
  );
  const [notes, setNotes] = useState<Note[]>([]);
  const [notesLoading, setNotesLoading] = useState<boolean>(true);
  const [notesError, setNotesError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setNotesLoading(true);
    setNotesError(null);
    listNotes()
      .then((items) => {
        if (!active) return;
        setNotes(items);
      })
      .catch((err) => {
        if (!active) return;
        setNotesError(err instanceof Error ? err.message : 'Failed to load notes.');
      })
      .finally(() => {
        if (active) setNotesLoading(false);
      });
    return () => {
      active = false;
    };
  }, [userId]);

  const persist = useCallback(
    <T,>(name: string, setter: React.Dispatch<React.SetStateAction<T[]>>, updater: (prev: T[]) => T[]) => {
      setter((prev) => {
        const next = updater(prev);
        writeStoredList(key(name), next);
        return next;
      });
    },
    [key]
  );

  // Tasks
  const createTask = useCallback(
    (input: TaskInput): Task => {
      const now = new Date().toISOString();
      const created: Task = {
        id: crypto.randomUUID(),
        userId: ownerId,
        ...input,
        title: input.title.trim(),
        description: input.description.trim(),
        done: input.status === 'done',
        createdAt: now,
        updatedAt: now,
      };
      persist('tasks', setTasks, (prev) => [created, ...prev]);
      return created;
    },
    [ownerId, persist]
  );

  const updateTask = useCallback(
    (id: string, input: Partial<TaskInput>) => {
      persist('tasks', setTasks, (prev) =>
        prev.map((task) => {
          if (task.id !== id) return task;
          const nextStatus = input.status ?? task.status;
          return {
            ...task,
            ...input,
            status: nextStatus,
            done: nextStatus === 'done',
            updatedAt: new Date().toISOString(),
          };
        })
      );
    },
    [persist]
  );

  const setTaskStatus = useCallback(
    (id: string, status: TaskStatus) => {
      persist('tasks', setTasks, (prev) => {
        const target = prev.find((t) => t.id === id);
        if (!target) return prev;
        const now = new Date().toISOString();
        const updated = prev.map((t) =>
          t.id === id ? { ...t, status, done: status === 'done', updatedAt: now } : t
        );

        // Spawn next occurrence automatically when completing a recurring task
        if (status === 'done' && !target.done && target.recurrence !== 'none') {
          const nextDue = nextDateForRecurrence(target.dueDate, target.recurrence);
          const nextTask: Task = {
            ...target,
            id: crypto.randomUUID(),
            status: 'todo',
            done: false,
            dueDate: nextDue,
            subtasks: target.subtasks.map((s) => ({ ...s, id: crypto.randomUUID(), done: false })),
            createdAt: now,
            updatedAt: now,
          };
          return [nextTask, ...updated];
        }

        return updated;
      });
    },
    [persist]
  );

  const toggleSubtask = useCallback(
    (taskId: string, subtaskId: string) => {
      persist('tasks', setTasks, (prev) =>
        prev.map((task) => {
          if (task.id !== taskId) return task;
          return {
            ...task,
            subtasks: task.subtasks.map((s) => (s.id === subtaskId ? { ...s, done: !s.done } : s)),
            updatedAt: new Date().toISOString(),
          };
        })
      );
    },
    [persist]
  );

  const deleteTask = useCallback(
    (id: string) => {
      persist('tasks', setTasks, (prev) => prev.filter((t) => t.id !== id));
      persist('time_blocks', setTimeBlocks, (prev) =>
        prev.map((b) => (b.taskId === id ? { ...b, taskId: undefined } : b))
      );
    },
    [persist]
  );

  // Planner / Time Blocks
  const setDailyLimitHours = useCallback((hours: number) => {
    const clamped = Math.min(12, Math.max(4, hours));
    localStorage.setItem(DAILY_LIMIT_KEY, String(clamped));
    setDailyLimitHoursState(clamped);
  }, []);

  const createTimeBlock = useCallback(
    (input: TimeBlockInput): TimeBlock => {
      const created: TimeBlock = {
        id: crypto.randomUUID(),
        userId: ownerId,
        ...input,
        title: input.title.trim(),
        completed: input.completed ?? false,
      };
      persist('time_blocks', setTimeBlocks, (prev) => [...prev, created]);
      return created;
    },
    [ownerId, persist]
  );

  const updateTimeBlock = useCallback(
    (id: string, input: Partial<TimeBlockInput>) => {
      persist('time_blocks', setTimeBlocks, (prev) =>
        prev.map((b) => (b.id === id ? { ...b, ...input } : b))
      );
    },
    [persist]
  );

  const deleteTimeBlock = useCallback(
    (id: string) => {
      persist('time_blocks', setTimeBlocks, (prev) => prev.filter((b) => b.id !== id));
    },
    [persist]
  );

  const scheduleTaskOnDate = useCallback(
    (task: Task, date: string): TimeBlock => {
      const slot = findNextOpenSlot(timeBlocks, date, Math.max(30, task.estimatedMinutes || 60));
      return createTimeBlock({
        title: task.title,
        date,
        startTime: slot.startTime,
        endTime: slot.endTime,
        kind: task.priority === 'high' ? 'deep' : 'work',
        taskId: task.id,
        completed: false,
        notes: task.description || undefined,
      });
    },
    [timeBlocks, createTimeBlock]
  );

  const rescheduleBlockToDate = useCallback(
    (blockId: string, newDate: string) => {
      persist('time_blocks', setTimeBlocks, (prev) => {
        const block = prev.find((b) => b.id === blockId);
        if (!block) return prev;
        const duration =
          (Number(block.endTime.split(':')[0]) * 60 + Number(block.endTime.split(':')[1])) -
          (Number(block.startTime.split(':')[0]) * 60 + Number(block.startTime.split(':')[1]));
        const slot = findNextOpenSlot(
          prev.filter((b) => b.id !== blockId),
          newDate,
          Math.max(30, duration)
        );
        return prev.map((b) =>
          b.id === blockId
            ? { ...b, date: newDate, startTime: slot.startTime, endTime: slot.endTime }
            : b
        );
      });
    },
    [persist]
  );

  // Routines
  const saveRoutine = useCallback(
    (item: Omit<Routine, 'id' | 'userId'> & { id?: string }) => {
      if (item.id) {
        persist('routines', setRoutines, (prev) =>
          prev.map((r) => (r.id === item.id ? { ...r, ...item } : r))
        );
      } else {
        const created: Routine = { ...item, id: crypto.randomUUID(), userId: ownerId };
        persist('routines', setRoutines, (prev) => [created, ...prev]);
      }
    },
    [ownerId, persist]
  );

  const toggleRoutineStep = useCallback(
    (routineId: string, stepId: string) => {
      persist('routines', setRoutines, (prev) =>
        prev.map((r) => {
          if (r.id !== routineId) return r;
          const wasAllDone = r.steps.length > 0 && r.steps.every((s) => s.done);
          const steps = r.steps.map((s) => (s.id === stepId ? { ...s, done: !s.done } : s));
          const nowAllDone = steps.length > 0 && steps.every((s) => s.done);
          return {
            ...r,
            steps,
            completedDays: !wasAllDone && nowAllDone ? r.completedDays + 1 : r.completedDays,
          };
        })
      );
    },
    [persist]
  );

  const resetRoutine = useCallback(
    (routineId: string) => {
      persist('routines', setRoutines, (prev) =>
        prev.map((r) =>
          r.id === routineId ? { ...r, steps: r.steps.map((s) => ({ ...s, done: false })) } : r
        )
      );
    },
    [persist]
  );

  const deleteRoutine = useCallback(
    (id: string) => persist('routines', setRoutines, (prev) => prev.filter((r) => r.id !== id)),
    [persist]
  );

  // Study activities
  const saveStudyActivity = useCallback(
    (item: Omit<StudyActivity, 'id' | 'userId'> & { id?: string }) => {
      if (item.id) {
        persist('study', setStudyActivities, (prev) =>
          prev.map((s) => (s.id === item.id ? { ...s, ...item } : s))
        );
      } else {
        const created: StudyActivity = { ...item, id: crypto.randomUUID(), userId: ownerId };
        persist('study', setStudyActivities, (prev) => [created, ...prev]);
      }
    },
    [ownerId, persist]
  );

  const logStudyMinutes = useCallback(
    (id: string, minutes: number) => {
      persist('study', setStudyActivities, (prev) =>
        prev.map((s) => {
          if (s.id !== id) return s;
          const nextDone = Math.max(0, s.minutesDone + minutes);
          const status =
            nextDone >= s.minutesTarget ? 'completed' : nextDone > 0 ? 'in_progress' : 'planned';
          return { ...s, minutesDone: nextDone, status };
        })
      );
    },
    [persist]
  );

  const deleteStudyActivity = useCallback(
    (id: string) => persist('study', setStudyActivities, (prev) => prev.filter((s) => s.id !== id)),
    [persist]
  );

  // Responsibilities
  const saveResponsibility = useCallback(
    (item: Omit<Responsibility, 'id' | 'userId'> & { id?: string }) => {
      if (item.id) {
        persist('responsibilities', setResponsibilities, (prev) =>
          prev.map((r) => (r.id === item.id ? { ...r, ...item } : r))
        );
      } else {
        const created: Responsibility = { ...item, id: crypto.randomUUID(), userId: ownerId };
        persist('responsibilities', setResponsibilities, (prev) => [created, ...prev]);
      }
    },
    [ownerId, persist]
  );

  const toggleResponsibility = useCallback(
    (id: string) => {
      persist('responsibilities', setResponsibilities, (prev) =>
        prev.map((r) => {
          if (r.id !== id) return r;
          if (!r.done && r.frequency !== 'once') {
            const base = r.nextDue || toISODate(new Date());
            const nextDue =
              r.frequency === 'daily'
                ? addDays(base, 1)
                : r.frequency === 'weekly'
                ? addDays(base, 7)
                : addMonths(base, 1);
            return { ...r, nextDue, done: false };
          }
          return { ...r, done: !r.done };
        })
      );
    },
    [persist]
  );

  const deleteResponsibility = useCallback(
    (id: string) =>
      persist('responsibilities', setResponsibilities, (prev) => prev.filter((r) => r.id !== id)),
    [persist]
  );

  // Reminders
  const saveReminder = useCallback(
    (item: Omit<Reminder, 'id' | 'userId'> & { id?: string }) => {
      if (item.id) {
        persist('reminders', setReminders, (prev) =>
          prev.map((r) => (r.id === item.id ? { ...r, ...item } : r))
        );
      } else {
        const created: Reminder = { ...item, id: crypto.randomUUID(), userId: ownerId };
        persist('reminders', setReminders, (prev) => [created, ...prev]);
      }
    },
    [ownerId, persist]
  );

  const toggleReminder = useCallback(
    (id: string) => {
      persist('reminders', setReminders, (prev) =>
        prev.map((r) => (r.id === id ? { ...r, completed: !r.completed } : r))
      );
    },
    [persist]
  );

  const deleteReminder = useCallback(
    (id: string) => persist('reminders', setReminders, (prev) => prev.filter((r) => r.id !== id)),
    [persist]
  );

  // Habits
  const saveHabit = useCallback(
    (item: Omit<Habit, 'id' | 'userId'> & { id?: string }) => {
      if (item.id) {
        persist('habits', setHabits, (prev) =>
          prev.map((h) => (h.id === item.id ? { ...h, ...item } : h))
        );
      } else {
        const created: Habit = { ...item, id: crypto.randomUUID(), userId: ownerId };
        persist('habits', setHabits, (prev) => [created, ...prev]);
      }
    },
    [ownerId, persist]
  );

  const toggleHabitDay = useCallback(
    (habitId: string, dayIndex: number) => {
      persist('habits', setHabits, (prev) =>
        prev.map((h) => {
          if (h.id !== habitId) return h;
          const week = [...h.week];
          const wasDone = week[dayIndex];
          week[dayIndex] = !wasDone;
          const streak = wasDone ? Math.max(0, h.streak - 1) : h.streak + 1;
          return { ...h, week, streak };
        })
      );
    },
    [persist]
  );

  const deleteHabit = useCallback(
    (id: string) => persist('habits', setHabits, (prev) => prev.filter((h) => h.id !== id)),
    [persist]
  );

  // Goals
  const createGoal = useCallback(
    (input: GoalInput): Goal => {
      const now = new Date().toISOString();
      const milestones = input.milestones
        .map((m) => ({ ...m, label: m.label.trim() }))
        .filter((m) => m.label.length > 0);
      const progress =
        milestones.length > 0
          ? Math.round((milestones.filter((m) => m.done).length / milestones.length) * 100)
          : input.status === 'achieved'
          ? 100
          : Math.min(100, Math.max(0, Math.round(input.progress)));
      const status =
        milestones.length > 0 && progress === 100
          ? 'achieved'
          : input.status === 'achieved' && progress < 100
          ? 'active'
          : input.status;
      const created: Goal = {
        id: crypto.randomUUID(),
        userId: ownerId,
        ...input,
        title: input.title.trim(),
        description: input.description.trim(),
        target: input.target.trim(),
        category: input.category?.trim() || 'Personal',
        milestones,
        progress,
        status,
        createdAt: now,
        updatedAt: now,
      };
      persist('goals', setGoals, (prev) => [created, ...prev]);
      return created;
    },
    [ownerId, persist]
  );

  const updateGoal = useCallback(
    (id: string, input: Partial<GoalInput>) => {
      persist('goals', setGoals, (prev) =>
        prev.map((g) => {
          if (g.id !== id) return g;
          const milestones = (input.milestones ?? g.milestones)
            .map((m) => ({ ...m, label: m.label.trim() }))
            .filter((m) => m.label.length > 0);
          const requestedStatus = input.status ?? g.status;
          const progress =
            milestones.length > 0
              ? Math.round((milestones.filter((m) => m.done).length / milestones.length) * 100)
              : requestedStatus === 'achieved'
              ? 100
              : Math.min(100, Math.max(0, Math.round(input.progress ?? g.progress)));
          const status =
            milestones.length > 0 && progress === 100
              ? 'achieved'
              : requestedStatus === 'achieved' && progress < 100
              ? 'active'
              : requestedStatus;
          return {
            ...g,
            ...input,
            title: (input.title ?? g.title).trim(),
            description: (input.description ?? g.description).trim(),
            target: (input.target ?? g.target).trim(),
            category: (input.category ?? g.category ?? 'Personal').trim() || 'Personal',
            milestones,
            progress,
            status,
            updatedAt: new Date().toISOString(),
          };
        })
      );
    },
    [persist]
  );

  const toggleGoalMilestone = useCallback(
    (goalId: string, milestoneId: string) => {
      persist('goals', setGoals, (prev) =>
        prev.map((g) => {
          if (g.id !== goalId) return g;
          const milestones = g.milestones.map((m) =>
            m.id === milestoneId ? { ...m, done: !m.done } : m
          );
          const progress =
            milestones.length > 0
              ? Math.round((milestones.filter((m) => m.done).length / milestones.length) * 100)
              : g.progress;
          const status =
            progress === 100 ? 'achieved' : g.status === 'achieved' ? 'active' : g.status;
          return {
            ...g,
            milestones,
            progress,
            status,
            updatedAt: new Date().toISOString(),
          };
        })
      );
    },
    [persist]
  );

  const deleteGoal = useCallback(
    (id: string) => persist('goals', setGoals, (prev) => prev.filter((g) => g.id !== id)),
    [persist]
  );

  // Notes & Knowledge
  const createNote = useCallback(async (input: NoteInput): Promise<Note> => {
    const created = await createNoteRecord(input);
    setNotes((prev) => [created, ...prev]);
    return created;
  }, []);

  const updateNote = useCallback(async (id: string, input: Partial<NoteInput>): Promise<Note> => {
    const updated = await updateNoteRecord(id, input);
    setNotes((prev) => prev.map((n) => (n.id === id ? updated : n)));
    return updated;
  }, []);

  const togglePinNote = useCallback(
    async (id: string): Promise<void> => {
      const target = notes.find((n) => n.id === id);
      if (!target) return;
      const updated = await updateNoteRecord(id, { pinned: !target.pinned });
      setNotes((prev) => prev.map((n) => (n.id === id ? updated : n)));
    },
    [notes]
  );

  const deleteNote = useCallback(async (id: string): Promise<void> => {
    await deleteNoteRecord(id);
    setNotes((prev) => prev.filter((n) => n.id !== id));
  }, []);

  return (
    <WorkspaceContext.Provider
      value={{
        ownerId,
        tasks,
        createTask,
        updateTask,
        setTaskStatus,
        toggleSubtask,
        deleteTask,
        timeBlocks,
        dailyLimitHours,
        setDailyLimitHours,
        createTimeBlock,
        updateTimeBlock,
        deleteTimeBlock,
        scheduleTaskOnDate,
        rescheduleBlockToDate,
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
        goals,
        createGoal,
        updateGoal,
        toggleGoalMilestone,
        deleteGoal,
        notes,
        notesLoading,
        notesError,
        createNote,
        updateNote,
        togglePinNote,
        deleteNote,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used within WorkspaceProvider');
  return ctx;
}
