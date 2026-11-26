import type { CalendarEvent, ISODate, Task } from '../types'

/** Events and tasks merged into one chronological list for a day. */
export type TimelineEntry =
  | { kind: 'event'; key: string; sort: string; event: CalendarEvent }
  | { kind: 'task'; key: string; sort: string; task: Task }

export interface DayBucket {
  events: CalendarEvent[]
  tasks: Task[]
}

export function indexByDate(events: CalendarEvent[], tasks: Task[]): Map<ISODate, DayBucket> {
  const map = new Map<ISODate, DayBucket>()
  const bucket = (d: ISODate) => {
    let b = map.get(d)
    if (!b) map.set(d, (b = { events: [], tasks: [] }))
    return b
  }
  events.forEach((e) => bucket(e.date).events.push(e))
  tasks.forEach((t) => t.dueDate && bucket(t.dueDate).tasks.push(t))
  return map
}

/**
 * Order within a day: all-day events, then everything with a time (events and tasks interleaved),
 * then tasks without a time. On a tie an event comes before a task.
 */
export function entriesFor(bucket: DayBucket | undefined): TimelineEntry[] {
  if (!bucket) return []
  const out: TimelineEntry[] = [
    ...bucket.events.map((event): TimelineEntry => ({
      kind: 'event',
      key: 'e' + event.id,
      sort: (event.allDay ? '0' : '1') + (event.allDay ? '00:00' : event.startTime) + '0' + event.title.toLowerCase(),
      event,
    })),
    ...bucket.tasks.map((task): TimelineEntry => ({
      kind: 'task',
      key: 't' + task.id,
      sort: (task.dueTime ? '1' + task.dueTime : '299:99') + '1' + task.title.toLowerCase(),
      task,
    })),
  ]
  return out.sort((a, b) => a.sort.localeCompare(b.sort))
}

/** The next events from "now": later days, plus today's events that have not ended yet. */
export function upcomingEvents(events: CalendarEvent[], today: ISODate, nowTime: string, limit: number): CalendarEvent[] {
  return events
    .filter((e) => e.date > today || (e.date === today && (e.allDay || e.endTime >= nowTime)))
    .sort((a, b) => (a.date + (a.allDay ? '00:00' : a.startTime)).localeCompare(b.date + (b.allDay ? '00:00' : b.startTime)))
    .slice(0, limit)
}
