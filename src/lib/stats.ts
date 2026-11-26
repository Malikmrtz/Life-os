import type { AppData, Goal, Habit, ISODate } from '../types'
import { addDays, addMonths, dateOfTimestamp, diffDays, formatDateShort, startOfMonth, startOfWeek, toISODate } from './dates'
import { goalProgress, isGoalOverdue } from './goals'
import { completionRate, currentStreak, isDueToday, bestStreak } from './streaks'
import { completedOn, todaysTasks } from './tasks'

type WeekStart = 0 | 1

/** Every number on the statistics page and the dashboard is computed here from stored data. */

export interface DailyOverview {
  tasksDone: number
  tasksTotal: number
  habitsDone: number
  habitsTotal: number
  eventsLeft: number
  eventsTotal: number
  percent: number | null // null = nothing planned today
}

export function dailyOverview(data: AppData, today: ISODate, weekStart: WeekStart, nowTime: string): DailyOverview {
  const tasks = todaysTasks(data.tasks, today)
  const tasksDone = tasks.filter((t) => t.completed).length

  const habits = data.habits.filter((h) => isDueToday(h, today, weekStart))
  const habitsDone = habits.filter((h) => h.completions.includes(today)).length

  const todaysEvents = data.events.filter((e) => e.date === today)
  const eventsLeft = todaysEvents.filter((e) => e.allDay || e.endTime > nowTime).length

  const total = tasks.length + habits.length
  const done = tasksDone + habitsDone
  return {
    tasksDone,
    tasksTotal: tasks.length,
    habitsDone,
    habitsTotal: habits.length,
    eventsLeft,
    eventsTotal: todaysEvents.length,
    percent: total === 0 ? null : Math.round((done / total) * 100),
  }
}

/** Actions per day (tasks completed + habit check-ins + goals completed + notes written). */
export function activityByDay(data: AppData): Map<ISODate, number> {
  const map = new Map<ISODate, number>()
  const bump = (d: ISODate) => map.set(d, (map.get(d) ?? 0) + 1)
  data.tasks.forEach((t) => {
    const d = completedOn(t)
    if (d) bump(d)
  })
  data.habits.forEach((h) => h.completions.forEach(bump))
  data.goals.forEach((g) => g.completedAt && bump(dateOfTimestamp(g.completedAt)))
  data.notes.forEach((n) => bump(dateOfTimestamp(n.createdAt)))
  return map
}

export function lastNDays(today: ISODate, n: number): ISODate[] {
  return Array.from({ length: n }, (_, i) => addDays(today, -(n - 1 - i)))
}

export interface WeekBucket {
  start: ISODate
  label: string
  count: number
}

export function tasksCompletedPerWeek(data: AppData, today: ISODate, weekStart: WeekStart, weeks = 8): WeekBucket[] {
  const currentWeek = startOfWeek(today, weekStart)
  const buckets: WeekBucket[] = Array.from({ length: weeks }, (_, i) => {
    const start = addDays(currentWeek, -7 * (weeks - 1 - i))
    return { start, label: formatDateShort(start), count: 0 }
  })
  data.tasks.forEach((t) => {
    const d = completedOn(t)
    if (!d) return
    const idx = Math.floor(diffDays(buckets[0].start, d) / 7)
    if (idx >= 0 && idx < weeks) buckets[idx].count++
  })
  return buckets
}

export interface MonthBucket {
  start: ISODate
  label: string
  tasks: number
  habits: number
}

export function monthlyProductivity(data: AppData, today: ISODate, months = 6): MonthBucket[] {
  const first = startOfMonth(today)
  const buckets: MonthBucket[] = Array.from({ length: months }, (_, i) => {
    const start = addMonths(first, -(months - 1 - i))
    return {
      start,
      label: new Intl.DateTimeFormat('en-US', { month: 'short' }).format(new Date(start + 'T00:00:00')),
      tasks: 0,
      habits: 0,
    }
  })
  const find = (d: ISODate) => buckets.find((b) => b.start.slice(0, 7) === d.slice(0, 7))
  data.tasks.forEach((t) => {
    const d = completedOn(t)
    if (d) {
      const b = find(d)
      if (b) b.tasks++
    }
  })
  data.habits.forEach((h) =>
    h.completions.forEach((d) => {
      const b = find(d)
      if (b) b.habits++
    }),
  )
  return buckets
}

export interface HabitStat {
  habit: Habit
  rate: number | null
  done: number
  expected: number
  streak: number
  best: number
}

export function habitStats(habits: Habit[], today: ISODate, weekStart: WeekStart, windowDays = 30): HabitStat[] {
  return habits
    .filter((h) => !h.archived)
    .map((habit) => {
      const r = completionRate(habit, today, weekStart, windowDays)
      return {
        habit,
        rate: r.rate,
        done: r.done,
        expected: r.expected,
        streak: currentStreak(habit, today, weekStart),
        best: bestStreak(habit, weekStart),
      }
    })
}

export function overallHabitRate(stats: HabitStat[]): number | null {
  const expected = stats.reduce((s, x) => s + x.expected, 0)
  if (expected === 0) return null
  return stats.reduce((s, x) => s + x.done, 0) / expected
}

export interface GoalSummary {
  active: number
  completed: number
  overdue: number
  averageProgress: number
  completionRate: number | null // completed / all
}

export function goalSummary(goals: Goal[], today: ISODate): GoalSummary {
  const active = goals.filter((g) => g.status === 'active')
  const completed = goals.length - active.length
  return {
    active: active.length,
    completed,
    overdue: active.filter((g) => isGoalOverdue(g, today)).length,
    averageProgress: active.length ? Math.round(active.reduce((s, g) => s + goalProgress(g), 0) / active.length) : 0,
    completionRate: goals.length ? completed / goals.length : null,
  }
}

export interface ActivityItem {
  id: string
  kind: 'task' | 'habit' | 'goal' | 'note'
  title: string
  date: ISODate
  at: number // sort key (ms); date-only items sort to noon
}

export function recentActivity(data: AppData, limit = 12): ActivityItem[] {
  const items: ActivityItem[] = []
  data.tasks.forEach((t) => {
    if (t.completed && t.completedAt) {
      items.push({ id: 't' + t.id, kind: 'task', title: t.title, date: dateOfTimestamp(t.completedAt), at: Date.parse(t.completedAt) })
    }
  })
  data.habits.forEach((h) =>
    h.completions.slice(-14).forEach((d) => {
      items.push({ id: `h${h.id}${d}`, kind: 'habit', title: h.name, date: d, at: Date.parse(d + 'T12:00:00') })
    }),
  )
  data.goals.forEach((g) => {
    if (g.completedAt) items.push({ id: 'g' + g.id, kind: 'goal', title: g.title, date: dateOfTimestamp(g.completedAt), at: Date.parse(g.completedAt) })
  })
  data.notes.forEach((n) => items.push({ id: 'n' + n.id, kind: 'note', title: n.title || 'Untitled note', date: dateOfTimestamp(n.createdAt), at: Date.parse(n.createdAt) }))
  return items.sort((a, b) => b.at - a.at).slice(0, limit)
}

export function weekTotals(data: AppData, today: ISODate, weekStart: WeekStart) {
  const start = startOfWeek(today, weekStart)
  const end = addDays(start, 6)
  const inWeek = (d: ISODate | null) => !!d && d >= start && d <= end
  return {
    tasks: data.tasks.filter((t) => inWeek(completedOn(t))).length,
    habits: data.habits.reduce((s, h) => s + h.completions.filter((d) => inWeek(d)).length, 0),
  }
}

export { toISODate }
