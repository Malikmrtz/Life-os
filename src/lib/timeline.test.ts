import { describe, expect, it } from 'vitest'
import { entriesFor, indexByDate, upcomingEvents } from './timeline'
import type { CalendarEvent, Task } from '../types'

const ev = (id: string, date: string, startTime: string, endTime: string, allDay = false): CalendarEvent => ({
  id, title: id, description: '', date, allDay, startTime, endTime, location: '',
})
const task = (id: string, dueDate: string | null, dueTime: string | null): Task => ({
  id, title: id, description: '', priority: 'medium', category: 'other', dueDate, dueTime,
  completed: false, completedAt: null, createdAt: '2026-01-01T00:00:00.000Z',
})

describe('timeline', () => {
  it('groups events and dated tasks by day and ignores undated tasks', () => {
    const map = indexByDate([ev('a', '2026-11-26', '09:00', '10:00')], [task('t1', '2026-11-26', null), task('t2', null, null)])
    expect(map.size).toBe(1)
    expect(map.get('2026-11-26')!.tasks.map((t) => t.id)).toEqual(['t1'])
  })

  it('orders all-day first, then timed items interleaved, then untimed tasks', () => {
    const map = indexByDate(
      [ev('lunch', '2026-11-26', '12:00', '13:00'), ev('holiday', '2026-11-26', '00:00', '23:59', true), ev('standup', '2026-11-26', '09:00', '09:15')],
      [task('call', '2026-11-26', '10:30'), task('someday', '2026-11-26', null)],
    )
    expect(entriesFor(map.get('2026-11-26')).map((e) => e.key)).toEqual(['eholiday', 'estandup', 'tcall', 'elunch', 'tsomeday'])
  })

  it('puts an event before a task at the same time', () => {
    const map = indexByDate([ev('meet', '2026-11-26', '10:00', '11:00')], [task('prep', '2026-11-26', '10:00')])
    expect(entriesFor(map.get('2026-11-26')).map((e) => e.key)).toEqual(['emeet', 'tprep'])
  })

  it('upcomingEvents skips finished events today and keeps order', () => {
    const list = [
      ev('past', '2026-11-26', '08:00', '09:00'),
      ev('later', '2026-11-26', '15:00', '16:00'),
      ev('tomorrow', '2026-11-27', '09:00', '10:00'),
      ev('yesterday', '2026-11-25', '09:00', '10:00'),
      ev('allday', '2026-11-26', '00:00', '23:59', true),
    ]
    expect(upcomingEvents(list, '2026-11-26', '13:00', 10).map((e) => e.id)).toEqual(['allday', 'later', 'tomorrow'])
    expect(upcomingEvents(list, '2026-11-26', '13:00', 2).map((e) => e.id)).toEqual(['allday', 'later'])
  })
})
