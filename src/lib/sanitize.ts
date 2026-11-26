import {
  CATEGORIES,
  DEFAULT_WIDGETS,
  PRIORITIES,
  type AccentKey,
  type AppData,
  type CalendarEvent,
  type Category,
  type Goal,
  type Habit,
  type Milestone,
  type Note,
  type Priority,
  type Settings,
  type Task,
  type WidgetId,
  type WidgetPref,
} from '../types'
import { isValidISODate, isValidTime } from './dates'
import { guessCurrency, normalizeTag } from './format'
import { uid } from './ids'

/**
 * Turns anything (saved data, an imported file) into a valid AppData.
 * Unknown or broken entries are dropped and reported in `warnings` rather than crashing the app.
 */

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)

const str = (v: unknown, max: number, fallback = ''): string => (typeof v === 'string' ? v.slice(0, max) : fallback)
const bool = (v: unknown, fallback = false): boolean => (typeof v === 'boolean' ? v : fallback)
const num = (v: unknown, fallback = 0): number => (typeof v === 'number' && Number.isFinite(v) ? v : fallback)
const oneOf = <T extends string>(v: unknown, allowed: readonly T[], fallback: T): T =>
  typeof v === 'string' && (allowed as readonly string[]).includes(v) ? (v as T) : fallback
const isoDateOrNull = (v: unknown) => (isValidISODate(v) ? v : null)
const timeOrNull = (v: unknown) => (isValidTime(v) ? v : null)
const timestamp = (v: unknown, fallback: string): string =>
  typeof v === 'string' && !Number.isNaN(Date.parse(v)) ? v : fallback

export const ACCENT_KEYS: AccentKey[] = ['mint', 'gold', 'sky', 'rose', 'lilac']

export function defaultSettings(): Settings {
  return {
    name: '',
    accent: 'mint',
    currency: guessCurrency(),
    weekStart: 1,
    widgets: DEFAULT_WIDGETS.map((w) => ({ ...w })),
  }
}

export function emptyData(): AppData {
  return {
    version: 1,
    tasks: [],
    habits: [],
    goals: [],
    events: [],
    notes: [],
    settings: defaultSettings(),
    meta: { seeded: true, updatedAt: new Date().toISOString() },
  }
}

function list<T>(raw: unknown, name: string, warnings: string[], map: (o: Obj) => T | null): T[] {
  if (raw === undefined) return []
  if (!Array.isArray(raw)) {
    warnings.push(`"${name}" was not a list and was skipped.`)
    return []
  }
  const out: T[] = []
  let dropped = 0
  raw.forEach((item) => {
    const mapped = isObj(item) ? map(item) : null
    if (mapped) out.push(mapped)
    else dropped++
  })
  if (dropped) warnings.push(`Skipped ${dropped} invalid ${name} ${dropped === 1 ? 'entry' : 'entries'}.`)
  return out
}

function uniqueIds<T extends { id: string }>(items: T[]): T[] {
  const seen = new Set<string>()
  return items.map((it) => {
    if (seen.has(it.id)) return { ...it, id: uid() }
    seen.add(it.id)
    return it
  })
}

export function sanitizeAppData(raw: unknown): { data: AppData; warnings: string[] } {
  if (!isObj(raw)) throw new Error('This file does not contain LIFE OS data.')
  const looksRight = ['tasks', 'habits', 'goals', 'events', 'notes', 'settings'].some((k) => k in raw)
  if (!looksRight) throw new Error('This file does not look like a LIFE OS backup (no tasks, habits, goals, events or notes found).')

  const warnings: string[] = []
  const now = new Date().toISOString()

  const tasks = list<Task>(raw.tasks, 'task', warnings, (o) => {
    const title = str(o.title, 200).trim()
    if (!title) return null
    const completed = bool(o.completed)
    return {
      id: str(o.id, 80) || uid(),
      title,
      description: str(o.description, 4000),
      priority: oneOf<Priority>(o.priority, PRIORITIES, 'medium'),
      category: oneOf<Category>(o.category, CATEGORIES, 'other'),
      dueDate: isoDateOrNull(o.dueDate),
      dueTime: isValidISODate(o.dueDate) ? timeOrNull(o.dueTime) : null,
      completed,
      completedAt: completed ? timestamp(o.completedAt, now) : null,
      createdAt: timestamp(o.createdAt, now),
      ...(o.demo === true ? { demo: true } : {}),
    }
  })

  const habits = list<Habit>(raw.habits, 'habit', warnings, (o) => {
    const name = str(o.name, 80).trim()
    if (!name) return null
    const completions = Array.isArray(o.completions) ? [...new Set(o.completions.filter(isValidISODate))].sort() : []
    return {
      id: str(o.id, 80) || uid(),
      name,
      icon: str(o.icon, 30, 'target'),
      frequency: oneOf(o.frequency, ['daily', 'weekly'] as const, 'daily'),
      targetPerWeek: Math.min(7, Math.max(1, Math.round(num(o.targetPerWeek, 3)))),
      createdAt: timestamp(o.createdAt, now),
      archived: bool(o.archived),
      completions,
      ...(o.demo === true ? { demo: true } : {}),
    }
  })

  const goals = list<Goal>(raw.goals, 'goal', warnings, (o) => {
    const title = str(o.title, 200).trim()
    if (!title) return null
    const milestones: Milestone[] = Array.isArray(o.milestones)
      ? o.milestones
          .filter(isObj)
          .map((m) => ({ id: str(m.id, 80) || uid(), title: str(m.title, 200).trim(), done: bool(m.done) }))
          .filter((m) => m.title)
      : []
    const status = oneOf(o.status, ['active', 'completed'] as const, 'active')
    return {
      id: str(o.id, 80) || uid(),
      title,
      description: str(o.description, 4000),
      category: oneOf<Category>(o.category, CATEGORIES, 'personal'),
      targetDate: isoDateOrNull(o.targetDate),
      mode: oneOf(o.mode, ['steps', 'percent', 'amount'] as const, 'steps'),
      milestones: uniqueIds(milestones),
      percent: Math.min(100, Math.max(0, num(o.percent))),
      targetAmount: Math.max(0, num(o.targetAmount)),
      currentAmount: Math.max(0, num(o.currentAmount)),
      status,
      createdAt: timestamp(o.createdAt, now),
      completedAt: status === 'completed' ? timestamp(o.completedAt, now) : null,
      ...(o.demo === true ? { demo: true } : {}),
    }
  })

  const events = list<CalendarEvent>(raw.events, 'event', warnings, (o) => {
    const title = str(o.title, 200).trim()
    if (!title || !isValidISODate(o.date)) return null
    const allDay = bool(o.allDay)
    let startTime = isValidTime(o.startTime) ? o.startTime : '09:00'
    let endTime = isValidTime(o.endTime) ? o.endTime : '10:00'
    if (!allDay && endTime <= startTime) {
      startTime = '09:00'
      endTime = '10:00'
    }
    return {
      id: str(o.id, 80) || uid(),
      title,
      description: str(o.description, 4000),
      date: o.date,
      allDay,
      startTime,
      endTime,
      location: str(o.location, 200),
      ...(o.demo === true ? { demo: true } : {}),
    }
  })

  const notes = list<Note>(raw.notes, 'note', warnings, (o) => {
    const title = str(o.title, 200)
    const body = str(o.body, 100_000)
    if (!title.trim() && !body.trim()) return null
    const tags = Array.isArray(o.tags)
      ? [...new Set(o.tags.filter((t): t is string => typeof t === 'string').map(normalizeTag).filter(Boolean))].slice(0, 20)
      : []
    const createdAt = timestamp(o.createdAt, now)
    return {
      id: str(o.id, 80) || uid(),
      title,
      body,
      tags,
      pinned: bool(o.pinned),
      createdAt,
      updatedAt: timestamp(o.updatedAt, createdAt),
      ...(o.demo === true ? { demo: true } : {}),
    }
  })

  const s = isObj(raw.settings) ? raw.settings : {}
  const base = defaultSettings()
  const widgetPrefs: WidgetPref[] = []
  const known = new Set<WidgetId>(DEFAULT_WIDGETS.map((w) => w.id))
  if (Array.isArray(s.widgets)) {
    for (const w of s.widgets) {
      if (isObj(w) && typeof w.id === 'string' && known.has(w.id as WidgetId) && !widgetPrefs.some((p) => p.id === w.id)) {
        widgetPrefs.push({ id: w.id as WidgetId, visible: bool(w.visible, true) })
      }
    }
  }
  // Any widget missing from the saved list (e.g. added in a newer version) is appended, visible.
  for (const w of DEFAULT_WIDGETS) if (!widgetPrefs.some((p) => p.id === w.id)) widgetPrefs.push({ ...w })

  const settings: Settings = {
    name: str(s.name, 40).trim(),
    accent: oneOf<AccentKey>(s.accent, ACCENT_KEYS, base.accent),
    currency: /^[A-Z]{3}$/.test(str(s.currency, 3)) ? str(s.currency, 3) : base.currency,
    weekStart: s.weekStart === 0 ? 0 : 1,
    widgets: widgetPrefs,
  }

  const meta = isObj(raw.meta) ? raw.meta : {}
  return {
    data: {
      version: 1,
      tasks: uniqueIds(tasks),
      habits: uniqueIds(habits),
      goals: uniqueIds(goals),
      events: uniqueIds(events),
      notes: uniqueIds(notes),
      settings,
      meta: { seeded: bool(meta.seeded, true), updatedAt: timestamp(meta.updatedAt, now) },
    },
    warnings,
  }
}
