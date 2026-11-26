import { create } from 'zustand'
import type {
  AppData,
  CalendarEvent,
  Goal,
  Habit,
  ISODate,
  Milestone,
  Note,
  Settings,
  Task,
  WidgetPref,
} from '../types'
import { createDemoData } from '../lib/demo'
import { todayISO } from '../lib/dates'
import { normalizeTag } from '../lib/format'
import { uid } from '../lib/ids'
import { defaultSettings, emptyData } from '../lib/sanitize'

export type TaskInput = Pick<Task, 'title' | 'description' | 'priority' | 'category' | 'dueDate' | 'dueTime'>
export type HabitInput = Pick<Habit, 'name' | 'icon' | 'frequency' | 'targetPerWeek'>
export type GoalInput = Pick<
  Goal,
  'title' | 'description' | 'category' | 'targetDate' | 'mode' | 'percent' | 'targetAmount' | 'currentAmount'
> & { milestones: { id?: string; title: string; done?: boolean }[] }
export type EventInput = Pick<CalendarEvent, 'title' | 'description' | 'date' | 'allDay' | 'startTime' | 'endTime' | 'location'>

export interface PersistState {
  status: 'idle' | 'saving' | 'error'
  lastSavedAt: number | null
  error: string | null
}

interface Store {
  data: AppData
  /** False until saved data has been read from the device. */
  ready: boolean
  persist: PersistState

  // tasks
  addTask: (input: TaskInput) => Task
  updateTask: (id: string, patch: Partial<TaskInput>) => void
  toggleTask: (id: string) => void
  deleteTask: (id: string) => void
  clearCompletedTasks: () => number

  // habits
  addHabit: (input: HabitInput) => Habit
  updateHabit: (id: string, patch: Partial<HabitInput>) => void
  toggleHabitDay: (id: string, date: ISODate) => boolean
  archiveHabit: (id: string, archived: boolean) => void
  deleteHabit: (id: string) => void

  // goals
  addGoal: (input: GoalInput) => Goal
  updateGoal: (id: string, patch: Partial<GoalInput>) => void
  toggleMilestone: (goalId: string, milestoneId: string) => void
  addMilestone: (goalId: string, title: string) => void
  removeMilestone: (goalId: string, milestoneId: string) => void
  setGoalPercent: (goalId: string, percent: number) => void
  setGoalAmount: (goalId: string, current: number) => void
  setGoalStatus: (goalId: string, status: Goal['status']) => void
  deleteGoal: (id: string) => void

  // events
  addEvent: (input: EventInput) => CalendarEvent
  updateEvent: (id: string, patch: Partial<EventInput>) => void
  deleteEvent: (id: string) => void

  // notes
  addNote: (input?: Partial<Pick<Note, 'title' | 'body' | 'tags' | 'pinned'>>) => Note
  updateNote: (id: string, patch: Partial<Pick<Note, 'title' | 'body' | 'tags' | 'pinned'>>) => void
  deleteNote: (id: string) => void

  // settings
  updateSettings: (patch: Partial<Omit<Settings, 'widgets'>>) => void
  setWidgets: (widgets: WidgetPref[]) => void

  // whole data set
  replaceAll: (data: AppData) => void
  resetToDemo: () => void
  clearDemo: () => void
  wipeAll: () => void
  _hydrate: (data: AppData) => void
  _setPersist: (p: Partial<PersistState>) => void
}

const now = () => new Date().toISOString()
const touch = (d: AppData): AppData => ({ ...d, meta: { ...d.meta, updatedAt: now() } })

export function buildDemoData(settings?: Settings): AppData {
  const s = settings ?? defaultSettings()
  return {
    version: 1,
    ...createDemoData(todayISO(), s.weekStart),
    settings: s,
    meta: { seeded: true, updatedAt: now() },
  }
}

export const useStore = create<Store>((set, get) => {
  /** Apply a change to the data set and stamp it as modified. */
  const mutate = (fn: (d: AppData) => AppData) => set((s) => ({ data: touch(fn(s.data)) }))

  return {
    data: emptyData(),
    ready: false,
    persist: { status: 'idle', lastSavedAt: null, error: null },

    /* ---------- tasks ---------- */
    addTask: (input) => {
      const task: Task = {
        id: uid(),
        title: input.title.trim(),
        description: input.description.trim(),
        priority: input.priority,
        category: input.category,
        dueDate: input.dueDate,
        dueTime: input.dueDate ? input.dueTime : null,
        completed: false,
        completedAt: null,
        createdAt: now(),
      }
      mutate((d) => ({ ...d, tasks: [task, ...d.tasks] }))
      return task
    },
    updateTask: (id, patch) =>
      mutate((d) => ({
        ...d,
        tasks: d.tasks.map((t) => {
          if (t.id !== id) return t
          const next = { ...t, ...patch }
          next.title = next.title.trim()
          next.description = next.description.trim()
          if (!next.dueDate) next.dueTime = null
          return next
        }),
      })),
    toggleTask: (id) =>
      mutate((d) => ({
        ...d,
        tasks: d.tasks.map((t) =>
          t.id === id ? { ...t, completed: !t.completed, completedAt: t.completed ? null : now() } : t,
        ),
      })),
    deleteTask: (id) => mutate((d) => ({ ...d, tasks: d.tasks.filter((t) => t.id !== id) })),
    clearCompletedTasks: () => {
      const count = get().data.tasks.filter((t) => t.completed).length
      if (count) mutate((d) => ({ ...d, tasks: d.tasks.filter((t) => !t.completed) }))
      return count
    },

    /* ---------- habits ---------- */
    addHabit: (input) => {
      const habit: Habit = {
        id: uid(),
        name: input.name.trim(),
        icon: input.icon,
        frequency: input.frequency,
        targetPerWeek: input.frequency === 'daily' ? 7 : input.targetPerWeek,
        createdAt: now(),
        archived: false,
        completions: [],
      }
      mutate((d) => ({ ...d, habits: [...d.habits, habit] }))
      return habit
    },
    updateHabit: (id, patch) =>
      mutate((d) => ({
        ...d,
        habits: d.habits.map((h) => {
          if (h.id !== id) return h
          const next = { ...h, ...patch }
          next.name = next.name.trim()
          if (next.frequency === 'daily') next.targetPerWeek = 7
          return next
        }),
      })),
    toggleHabitDay: (id, date) => {
      // Future days cannot be ticked off.
      if (date > todayISO()) return false
      mutate((d) => ({
        ...d,
        habits: d.habits.map((h) => {
          if (h.id !== id) return h
          const has = h.completions.includes(date)
          return { ...h, completions: has ? h.completions.filter((x) => x !== date) : [...h.completions, date].sort() }
        }),
      }))
      return true
    },
    archiveHabit: (id, archived) =>
      mutate((d) => ({ ...d, habits: d.habits.map((h) => (h.id === id ? { ...h, archived } : h)) })),
    deleteHabit: (id) => mutate((d) => ({ ...d, habits: d.habits.filter((h) => h.id !== id) })),

    /* ---------- goals ---------- */
    addGoal: (input) => {
      const goal: Goal = {
        id: uid(),
        title: input.title.trim(),
        description: input.description.trim(),
        category: input.category,
        targetDate: input.targetDate,
        mode: input.mode,
        milestones: input.milestones
          .map((m) => ({ id: m.id ?? uid(), title: m.title.trim(), done: !!m.done }))
          .filter((m) => m.title),
        percent: input.percent,
        targetAmount: input.targetAmount,
        currentAmount: input.currentAmount,
        status: 'active',
        createdAt: now(),
        completedAt: null,
      }
      mutate((d) => ({ ...d, goals: [goal, ...d.goals] }))
      return goal
    },
    updateGoal: (id, patch) =>
      mutate((d) => ({
        ...d,
        goals: d.goals.map((g) => {
          if (g.id !== id) return g
          const { milestones, ...rest } = patch
          const next: Goal = { ...g, ...rest }
          next.title = next.title.trim()
          next.description = next.description.trim()
          if (milestones) {
            next.milestones = milestones
              .map((m): Milestone => ({ id: m.id ?? uid(), title: m.title.trim(), done: !!m.done }))
              .filter((m) => m.title)
          }
          return next
        }),
      })),
    toggleMilestone: (goalId, milestoneId) =>
      mutate((d) => ({
        ...d,
        goals: d.goals.map((g) =>
          g.id === goalId
            ? { ...g, milestones: g.milestones.map((m) => (m.id === milestoneId ? { ...m, done: !m.done } : m)) }
            : g,
        ),
      })),
    addMilestone: (goalId, title) => {
      const t = title.trim()
      if (!t) return
      mutate((d) => ({
        ...d,
        goals: d.goals.map((g) => (g.id === goalId ? { ...g, milestones: [...g.milestones, { id: uid(), title: t.slice(0, 200), done: false }] } : g)),
      }))
    },
    removeMilestone: (goalId, milestoneId) =>
      mutate((d) => ({
        ...d,
        goals: d.goals.map((g) => (g.id === goalId ? { ...g, milestones: g.milestones.filter((m) => m.id !== milestoneId) } : g)),
      })),
    setGoalPercent: (goalId, percent) =>
      mutate((d) => ({
        ...d,
        goals: d.goals.map((g) => (g.id === goalId ? { ...g, percent: Math.min(100, Math.max(0, Math.round(percent))) } : g)),
      })),
    setGoalAmount: (goalId, current) =>
      mutate((d) => ({
        ...d,
        goals: d.goals.map((g) => (g.id === goalId ? { ...g, currentAmount: Math.max(0, current) } : g)),
      })),
    setGoalStatus: (goalId, status) =>
      mutate((d) => ({
        ...d,
        goals: d.goals.map((g) =>
          g.id === goalId ? { ...g, status, completedAt: status === 'completed' ? now() : null } : g,
        ),
      })),
    deleteGoal: (id) => mutate((d) => ({ ...d, goals: d.goals.filter((g) => g.id !== id) })),

    /* ---------- events ---------- */
    addEvent: (input) => {
      const ev: CalendarEvent = {
        id: uid(),
        title: input.title.trim(),
        description: input.description.trim(),
        date: input.date,
        allDay: input.allDay,
        startTime: input.startTime,
        endTime: input.endTime,
        location: input.location.trim(),
      }
      mutate((d) => ({ ...d, events: [...d.events, ev] }))
      return ev
    },
    updateEvent: (id, patch) =>
      mutate((d) => ({
        ...d,
        events: d.events.map((e) => {
          if (e.id !== id) return e
          const next = { ...e, ...patch }
          next.title = next.title.trim()
          next.description = next.description.trim()
          next.location = next.location.trim()
          return next
        }),
      })),
    deleteEvent: (id) => mutate((d) => ({ ...d, events: d.events.filter((e) => e.id !== id) })),

    /* ---------- notes ---------- */
    addNote: (input = {}) => {
      const stamp = now()
      const note: Note = {
        id: uid(),
        title: input.title ?? '',
        body: input.body ?? '',
        tags: input.tags ?? [],
        pinned: input.pinned ?? false,
        createdAt: stamp,
        updatedAt: stamp,
      }
      mutate((d) => ({ ...d, notes: [note, ...d.notes] }))
      return note
    },
    updateNote: (id, patch) =>
      mutate((d) => ({
        ...d,
        notes: d.notes.map((n) => {
          if (n.id !== id) return n
          const next = { ...n, ...patch }
          if (patch.tags) next.tags = [...new Set(patch.tags.map(normalizeTag).filter(Boolean))].slice(0, 20)
          // Pinning is organisation, not editing: it should not change "last edited".
          const contentChanged = patch.title !== undefined || patch.body !== undefined || patch.tags !== undefined
          if (contentChanged) next.updatedAt = now()
          return next
        }),
      })),
    deleteNote: (id) => mutate((d) => ({ ...d, notes: d.notes.filter((n) => n.id !== id) })),

    /* ---------- settings ---------- */
    updateSettings: (patch) => mutate((d) => ({ ...d, settings: { ...d.settings, ...patch } })),
    setWidgets: (widgets) => mutate((d) => ({ ...d, settings: { ...d.settings, widgets } })),

    /* ---------- whole data set ---------- */
    replaceAll: (data) => set({ data: touch(data) }),
    resetToDemo: () => {
      const settings = get().data.settings
      set({ data: buildDemoData(settings) })
    },
    clearDemo: () =>
      mutate((d) => ({
        ...d,
        tasks: d.tasks.filter((t) => !t.demo),
        habits: d.habits.filter((h) => !h.demo),
        goals: d.goals.filter((g) => !g.demo),
        events: d.events.filter((e) => !e.demo),
        notes: d.notes.filter((n) => !n.demo),
        meta: { ...d.meta, seeded: true },
      })),
    wipeAll: () => {
      const settings = get().data.settings
      set({ data: touch({ ...emptyData(), settings }) })
    },

    _hydrate: (data) => set({ data, ready: true }),
    _setPersist: (p) => set((s) => ({ persist: { ...s.persist, ...p } })),
  }
})

/** True when any sample data is still present. */
export function hasDemoData(d: AppData): boolean {
  return [d.tasks, d.habits, d.goals, d.events, d.notes].some((list) => list.some((x) => (x as { demo?: boolean }).demo))
}
