import type { ISODate } from '../types'

/** All date logic works on local calendar days as "YYYY-MM-DD" strings (no timezone drift). */

export const pad = (n: number) => String(n).padStart(2, '0')

export function toISODate(d: Date): ISODate {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function parseISODate(s: ISODate): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function isValidISODate(s: unknown): s is ISODate {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false
  const d = parseISODate(s)
  return toISODate(d) === s
}

export function isValidTime(s: unknown): s is string {
  return typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s)
}

export function todayISO(now: Date = new Date()): ISODate {
  return toISODate(now)
}

export function addDays(s: ISODate, n: number): ISODate {
  const d = parseISODate(s)
  d.setDate(d.getDate() + n)
  return toISODate(d)
}

/** Whole days from a to b (b - a). DST-safe. */
export function diffDays(a: ISODate, b: ISODate): number {
  const [ay, am, ad] = a.split('-').map(Number)
  const [by, bm, bd] = b.split('-').map(Number)
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86_400_000)
}

export function startOfWeek(s: ISODate, weekStart: 0 | 1): ISODate {
  const d = parseISODate(s)
  const diff = (d.getDay() - weekStart + 7) % 7
  return addDays(s, -diff)
}

export function weekDays(s: ISODate, weekStart: 0 | 1): ISODate[] {
  const start = startOfWeek(s, weekStart)
  return Array.from({ length: 7 }, (_, i) => addDays(start, i))
}

export function startOfMonth(s: ISODate): ISODate {
  return s.slice(0, 8) + '01'
}

export function addMonths(s: ISODate, n: number): ISODate {
  const d = parseISODate(startOfMonth(s))
  d.setMonth(d.getMonth() + n)
  return toISODate(d)
}

export function daysInMonth(s: ISODate): number {
  const d = parseISODate(s)
  return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
}

/** 6 rows x 7 columns covering the month, starting on the user's first weekday. */
export function monthGrid(s: ISODate, weekStart: 0 | 1): ISODate[] {
  const first = startOfMonth(s)
  const start = startOfWeek(first, weekStart)
  return Array.from({ length: 42 }, (_, i) => addDays(start, i))
}

export function sameMonth(a: ISODate, b: ISODate): boolean {
  return a.slice(0, 7) === b.slice(0, 7)
}

/** Local date of an ISO timestamp. */
export function dateOfTimestamp(ts: string): ISODate {
  return toISODate(new Date(ts))
}

/* ---------- formatting ---------- */

const hour12 = (() => {
  try {
    return new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).resolvedOptions().hour12 ?? false
  } catch {
    return false
  }
})()

export function formatTime(t: string | null | undefined): string {
  if (!t || !isValidTime(t)) return ''
  const [h, m] = t.split(':').map(Number)
  const d = new Date(2000, 0, 1, h, m)
  return new Intl.DateTimeFormat('en-US', {
    hour: hour12 ? 'numeric' : '2-digit',
    minute: '2-digit',
    hourCycle: hour12 ? 'h12' : 'h23',
  }).format(d)
}

export function formatDateLong(s: ISODate): string {
  return new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' }).format(parseISODate(s))
}

export function formatDateShort(s: ISODate): string {
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(parseISODate(s))
}

export function formatMonthYear(s: ISODate): string {
  return new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(parseISODate(s))
}

export function weekdayShort(s: ISODate): string {
  return new Intl.DateTimeFormat('en-US', { weekday: 'short' }).format(parseISODate(s))
}

export function weekdayLetter(s: ISODate): string {
  return weekdayShort(s).slice(0, 1)
}

export function relativeDay(s: ISODate, today: ISODate): string {
  const diff = diffDays(today, s)
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Tomorrow'
  if (diff === -1) return 'Yesterday'
  if (diff > 1 && diff < 7) return weekdayShort(s)
  const sameYear = s.slice(0, 4) === today.slice(0, 4)
  return sameYear
    ? formatDateShort(s)
    : new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(parseISODate(s))
}

/** "in 12 days", "due today", "3 days overdue" */
export function dueLabel(s: ISODate, today: ISODate): string {
  const diff = diffDays(today, s)
  if (diff === 0) return 'Due today'
  if (diff === 1) return 'Due tomorrow'
  if (diff === -1) return '1 day overdue'
  if (diff < 0) return `${-diff} days overdue`
  if (diff < 31) return `${diff} days left`
  const months = Math.round(diff / 30)
  return `${months} month${months === 1 ? '' : 's'} left`
}

export function greeting(now: Date = new Date()): string {
  const h = now.getHours()
  if (h < 5) return 'Good night'
  if (h < 12) return 'Good morning'
  if (h < 18) return 'Good afternoon'
  return 'Good evening'
}

export function minutesSinceMidnight(t: string): number {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}

export function nowMinutes(now: Date = new Date()): number {
  return now.getHours() * 60 + now.getMinutes()
}

export function formatClockStamp(ts: number): string {
  return formatTime(`${pad(new Date(ts).getHours())}:${pad(new Date(ts).getMinutes())}`)
}
