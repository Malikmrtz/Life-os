import type { Category, ISODate, Priority, Task } from '../types'
import { dateOfTimestamp } from './dates'

export type TaskTab = 'today' | 'upcoming' | 'overdue' | 'completed'
export type TaskSort = 'due' | 'priority' | 'newest' | 'title'

export const PRIORITY_WEIGHT: Record<Priority, number> = { low: 1, medium: 2, high: 3 }

export function isOverdue(t: Task, today: ISODate): boolean {
  return !t.completed && !!t.dueDate && t.dueDate < today
}

export function isDueToday(t: Task, today: ISODate): boolean {
  return !t.completed && t.dueDate === today
}

export function isUpcoming(t: Task, today: ISODate): boolean {
  return !t.completed && (!t.dueDate || t.dueDate > today)
}

export function completedOn(t: Task): ISODate | null {
  return t.completed && t.completedAt ? dateOfTimestamp(t.completedAt) : null
}

export function inTab(t: Task, tab: TaskTab, today: ISODate): boolean {
  switch (tab) {
    case 'today':
      // What needs doing today: due today, plus anything finished today (shown as done).
      return isDueToday(t, today) || completedOn(t) === today
    case 'upcoming':
      return isUpcoming(t, today)
    case 'overdue':
      return isOverdue(t, today)
    case 'completed':
      return t.completed
  }
}

function dueKey(t: Task): string {
  // Tasks without a date sort last; tasks without a time sort after timed ones on the same day.
  return (t.dueDate ?? '9999-12-31') + 'T' + (t.dueTime ?? '99:99')
}

export function sortTasks(tasks: Task[], sort: TaskSort): Task[] {
  const arr = [...tasks]
  switch (sort) {
    case 'due':
      return arr.sort((a, b) => dueKey(a).localeCompare(dueKey(b)) || PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority])
    case 'priority':
      return arr.sort((a, b) => PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority] || dueKey(a).localeCompare(dueKey(b)))
    case 'newest':
      return arr.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    case 'title':
      return arr.sort((a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base' }))
  }
}

export interface TaskFilter {
  category: Category | 'all'
  priority: Priority | 'all'
  query: string
}

export function filterTasks(tasks: Task[], f: TaskFilter): Task[] {
  const q = f.query.trim().toLowerCase()
  return tasks.filter(
    (t) =>
      (f.category === 'all' || t.category === f.category) &&
      (f.priority === 'all' || t.priority === f.priority) &&
      (!q || t.title.toLowerCase().includes(q) || t.description.toLowerCase().includes(q)),
  )
}

/** What should I do first? Overdue and high priority beat everything; earlier time breaks ties. */
export function focusTask(tasks: Task[], today: ISODate): Task | null {
  const candidates = tasks.filter((t) => isOverdue(t, today) || isDueToday(t, today))
  if (candidates.length === 0) return null
  const score = (t: Task) => PRIORITY_WEIGHT[t.priority] * 10 + (isOverdue(t, today) ? 15 : 0)
  return [...candidates].sort((a, b) => score(b) - score(a) || dueKey(a).localeCompare(dueKey(b)))[0]
}

/** Tasks that make up "today" for progress: due today, overdue and unfinished, or finished today. */
export function todaysTasks(tasks: Task[], today: ISODate): Task[] {
  return tasks.filter((t) => t.dueDate === today || isOverdue(t, today) || completedOn(t) === today)
}
