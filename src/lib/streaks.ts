import type { Habit, ISODate } from '../types'
import { addDays, diffDays, parseISODate, startOfWeek, toISODate } from './dates'

type WeekStart = 0 | 1

export function completionSet(h: Habit): Set<ISODate> {
  return new Set(h.completions)
}

export function countInWeek(set: Set<ISODate>, weekStartDate: ISODate): number {
  let n = 0
  for (let i = 0; i < 7; i++) if (set.has(addDays(weekStartDate, i))) n++
  return n
}

export function weeklyTarget(h: Habit): number {
  return Math.min(7, Math.max(1, Math.round(h.targetPerWeek || 1)))
}

/**
 * Current streak.
 *  - Daily: consecutive days ending today. If today is not done *yet*, the streak is still alive
 *    (it only breaks once a whole day is missed), so we count back from yesterday.
 *  - Weekly: consecutive weeks that reached the weekly target. The current week counts if it
 *    already reached the target; otherwise it is still in progress and does not break the streak.
 */
export function currentStreak(h: Habit, today: ISODate, weekStart: WeekStart): number {
  const set = completionSet(h)
  if (set.size === 0) return 0

  if (h.frequency === 'daily') {
    let cursor = set.has(today) ? today : addDays(today, -1)
    let n = 0
    while (set.has(cursor)) {
      n++
      cursor = addDays(cursor, -1)
    }
    return n
  }

  const target = weeklyTarget(h)
  let ws = startOfWeek(today, weekStart)
  let n = 0
  if (countInWeek(set, ws) >= target) n = 1
  ws = addDays(ws, -7)
  // Bounded by the oldest completion so the loop always terminates.
  const oldest = [...set].sort()[0]
  while (ws >= startOfWeek(oldest, weekStart) && countInWeek(set, ws) >= target) {
    n++
    ws = addDays(ws, -7)
  }
  return n
}

/** Longest run ever (days for daily habits, weeks for weekly habits). */
export function bestStreak(h: Habit, weekStart: WeekStart): number {
  const set = completionSet(h)
  if (set.size === 0) return 0

  if (h.frequency === 'daily') {
    const days = [...set].sort()
    let best = 1
    let run = 1
    for (let i = 1; i < days.length; i++) {
      run = diffDays(days[i - 1], days[i]) === 1 ? run + 1 : 1
      best = Math.max(best, run)
    }
    return best
  }

  const target = weeklyTarget(h)
  const counts = new Map<ISODate, number>()
  for (const d of set) {
    const ws = startOfWeek(d, weekStart)
    counts.set(ws, (counts.get(ws) ?? 0) + 1)
  }
  const met = [...counts.entries()].filter(([, c]) => c >= target).map(([ws]) => ws).sort()
  if (met.length === 0) return 0
  let best = 1
  let run = 1
  for (let i = 1; i < met.length; i++) {
    run = diffDays(met[i - 1], met[i]) === 7 ? run + 1 : 1
    best = Math.max(best, run)
  }
  return best
}

export function isDoneOn(h: Habit, date: ISODate): boolean {
  return h.completions.includes(date)
}

/** Completed days in the week containing `today` (for "2/3 this week"). */
export function weekProgress(h: Habit, today: ISODate, weekStart: WeekStart): { done: number; target: number } {
  const set = completionSet(h)
  const done = countInWeek(set, startOfWeek(today, weekStart))
  return { done, target: h.frequency === 'daily' ? 7 : weeklyTarget(h) }
}

/**
 * Is this habit something the user still has to do today?
 * Daily habits: always. Weekly habits: until the weekly target is reached (or if it was done today).
 */
export function isDueToday(h: Habit, today: ISODate, weekStart: WeekStart): boolean {
  if (h.archived) return false
  if (h.frequency === 'daily') return true
  if (isDoneOn(h, today)) return true
  const { done, target } = weekProgress(h, today, weekStart)
  return done < target
}

function firstTrackedDate(h: Habit): ISODate {
  const created = toISODate(new Date(h.createdAt))
  const earliest = h.completions.length ? [...h.completions].sort()[0] : created
  return earliest < created ? earliest : created
}

/**
 * Completion rate over a window. The period still in progress (today / this week) is left out
 * unless it is already satisfied, so the rate never drops just because the day is not over.
 * Returns null when there is nothing to measure yet.
 */
export function completionRate(
  h: Habit,
  today: ISODate,
  weekStart: WeekStart,
  windowDays = 30,
): { done: number; expected: number; rate: number | null } {
  const set = completionSet(h)
  const first = firstTrackedDate(h)
  const windowStart = addDays(today, -(windowDays - 1))
  const start = first > windowStart ? first : windowStart

  if (h.frequency === 'daily') {
    const end = set.has(today) ? today : addDays(today, -1)
    if (end < start) return { done: 0, expected: 0, rate: null }
    const expected = diffDays(start, end) + 1
    let done = 0
    for (let i = 0; i < expected; i++) if (set.has(addDays(start, i))) done++
    return { done, expected, rate: done / expected }
  }

  const target = weeklyTarget(h)
  const currentWeek = startOfWeek(today, weekStart)
  let done = 0
  let weeks = 0
  for (let ws = startOfWeek(start, weekStart); ws <= currentWeek; ws = addDays(ws, 7)) {
    const c = countInWeek(set, ws)
    if (ws === currentWeek && c < target) continue
    done += Math.min(c, target)
    weeks++
  }
  if (weeks === 0) return { done: 0, expected: 0, rate: null }
  const expected = weeks * target
  return { done, expected, rate: done / expected }
}

/** Convenience for tests and callers that only have a Date. */
export function todayOf(d: Date): ISODate {
  return toISODate(d)
}

export { parseISODate }
