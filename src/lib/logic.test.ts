import { describe, expect, it } from 'vitest'
import type { AppData, Goal, Habit, Task } from '../types'
import { addDays, diffDays, monthGrid, startOfWeek, toISODate } from './dates'
import { createDemoData } from './demo'
import { goalProgress } from './goals'
import { parseQuickTask } from './quickAdd'
import { sanitizeAppData, emptyData } from './sanitize'
import { dailyOverview, goalSummary, tasksCompletedPerWeek, activityByDay } from './stats'
import { bestStreak, completionRate, currentStreak, isDueToday } from './streaks'
import { filterTasks, focusTask, inTab, sortTasks } from './tasks'
import { validateEvent, validateGoal, validateTask } from './validation'

// Thursday, 26 November 2026
const TODAY = '2026-11-26'

const habit = (over: Partial<Habit>): Habit => ({
  id: 'h',
  name: 'Test',
  icon: 'target',
  frequency: 'daily',
  targetPerWeek: 7,
  createdAt: '2026-01-01T08:00:00.000Z',
  archived: false,
  completions: [],
  ...over,
})

const task = (over: Partial<Task>): Task => ({
  id: Math.random().toString(),
  title: 't',
  description: '',
  priority: 'medium',
  category: 'personal',
  dueDate: null,
  dueTime: null,
  completed: false,
  completedAt: null,
  createdAt: '2026-11-01T09:00:00.000Z',
  ...over,
})

describe('dates', () => {
  it('computes week starts for Monday and Sunday weeks', () => {
    expect(startOfWeek(TODAY, 1)).toBe('2026-11-23')
    expect(startOfWeek(TODAY, 0)).toBe('2026-11-22')
    expect(startOfWeek('2026-11-22', 1)).toBe('2026-11-16') // Sunday belongs to the previous Monday-week
  })
  it('diffs days across a DST change', () => {
    expect(diffDays('2026-03-28', '2026-03-30')).toBe(2)
    expect(diffDays('2026-10-24', '2026-10-26')).toBe(2)
  })
  it('builds a 6x7 month grid starting on the right weekday', () => {
    const g = monthGrid('2026-11-15', 1)
    expect(g).toHaveLength(42)
    expect(g[0]).toBe('2026-10-26')
    expect(g).toContain('2026-11-30')
  })
  it('adds days over month and year boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })
})

describe('daily streaks', () => {
  it('counts consecutive days ending today', () => {
    const h = habit({ completions: ['2026-11-24', '2026-11-25', '2026-11-26'] })
    expect(currentStreak(h, TODAY, 1)).toBe(3)
  })
  it('keeps the streak alive when today is not done yet', () => {
    const h = habit({ completions: ['2026-11-23', '2026-11-24', '2026-11-25'] })
    expect(currentStreak(h, TODAY, 1)).toBe(3)
  })
  it('breaks the streak after a missed day', () => {
    const h = habit({ completions: ['2026-11-22', '2026-11-23', '2026-11-24'] })
    expect(currentStreak(h, TODAY, 1)).toBe(0)
  })
  it('stops at a gap', () => {
    const h = habit({ completions: ['2026-11-20', '2026-11-22', '2026-11-25', '2026-11-26'] })
    expect(currentStreak(h, TODAY, 1)).toBe(2)
  })
  it('finds the best streak anywhere in history', () => {
    const h = habit({ completions: ['2026-10-01', '2026-10-02', '2026-10-03', '2026-10-04', '2026-11-25'] })
    expect(bestStreak(h, 1)).toBe(4)
  })
  it('handles an empty habit', () => {
    expect(currentStreak(habit({}), TODAY, 1)).toBe(0)
    expect(bestStreak(habit({}), 1)).toBe(0)
  })
})

describe('weekly streaks', () => {
  // Monday weeks: 16-22 Nov, 9-15 Nov, 2-8 Nov, current 23-29 Nov
  const h = habit({
    frequency: 'weekly',
    targetPerWeek: 3,
    completions: ['2026-11-02', '2026-11-04', '2026-11-06', '2026-11-09', '2026-11-11', '2026-11-13', '2026-11-16', '2026-11-18', '2026-11-20'],
  })
  it('counts consecutive weeks that met the target; an unfinished current week does not break it', () => {
    expect(currentStreak(h, TODAY, 1)).toBe(3)
  })
  it('adds the current week once its target is met', () => {
    const done = { ...h, completions: [...h.completions, '2026-11-23', '2026-11-24', '2026-11-26'] }
    expect(currentStreak(done, TODAY, 1)).toBe(4)
  })
  it('breaks when a full week was missed', () => {
    const broken = habit({ frequency: 'weekly', targetPerWeek: 3, completions: ['2026-11-02', '2026-11-04', '2026-11-06', '2026-11-16', '2026-11-18', '2026-11-20'] })
    expect(currentStreak(broken, TODAY, 1)).toBe(1)
    expect(bestStreak(broken, 1)).toBe(1)
  })
  it('best streak counts weeks', () => {
    expect(bestStreak(h, 1)).toBe(3)
  })
})

describe('completion rate', () => {
  it('ignores a day still in progress', () => {
    const h = habit({
      createdAt: new Date(2026, 10, 20, 8).toISOString(),
      completions: ['2026-11-20', '2026-11-21', '2026-11-22', '2026-11-23', '2026-11-24', '2026-11-25'],
    })
    const r = completionRate(h, TODAY, 1)
    expect(r.expected).toBe(6)
    expect(r.rate).toBe(1)
  })
  it('counts a missed day against the rate', () => {
    const h = habit({
      createdAt: new Date(2026, 10, 20, 8).toISOString(),
      completions: ['2026-11-20', '2026-11-22', '2026-11-23', '2026-11-25'],
    })
    expect(completionRate(h, TODAY, 1)).toMatchObject({ done: 4, expected: 6 })
  })
  it('is null when nothing can be measured yet', () => {
    const h = habit({ createdAt: new Date(2026, 10, 26, 7).toISOString() })
    expect(completionRate(h, TODAY, 1).rate).toBeNull()
  })
  it('measures weekly habits against their target', () => {
    const h = habit({
      frequency: 'weekly',
      targetPerWeek: 2,
      createdAt: new Date(2026, 10, 9, 8).toISOString(),
      completions: ['2026-11-09', '2026-11-10', '2026-11-16'],
    })
    // Week 9-15: 2/2, week 16-22: 1/2, current week not met -> excluded
    expect(completionRate(h, TODAY, 1)).toMatchObject({ done: 3, expected: 4 })
  })
  it('weekly habits stop being "due today" once the target is met', () => {
    const h = habit({ frequency: 'weekly', targetPerWeek: 2, completions: ['2026-11-23', '2026-11-24'] })
    expect(isDueToday(h, TODAY, 1)).toBe(false)
    expect(isDueToday({ ...h, completions: ['2026-11-23'] }, TODAY, 1)).toBe(true)
  })
})

describe('tasks', () => {
  const tasks = [
    task({ title: 'overdue', dueDate: '2026-11-24', priority: 'low' }),
    task({ title: 'today high', dueDate: TODAY, priority: 'high', dueTime: '14:00' }),
    task({ title: 'today early', dueDate: TODAY, priority: 'medium', dueTime: '08:00' }),
    task({ title: 'later', dueDate: '2026-11-30' }),
    task({ title: 'someday' }),
    task({ title: 'done today', dueDate: '2026-11-20', completed: true, completedAt: new Date(2026, 10, 26, 8).toISOString() }),
    task({ title: 'done before', dueDate: '2026-11-10', completed: true, completedAt: new Date(2026, 10, 10, 8).toISOString() }),
  ]
  it('splits tasks into tabs', () => {
    const names = (tab: Parameters<typeof inTab>[1]) => tasks.filter((t) => inTab(t, tab, TODAY)).map((t) => t.title)
    expect(names('today')).toEqual(['today high', 'today early', 'done today'])
    expect(names('overdue')).toEqual(['overdue'])
    expect(names('upcoming')).toEqual(['later', 'someday'])
    expect(names('completed')).toEqual(['done today', 'done before'])
  })
  it('sorts by due date with timed tasks first, undated last', () => {
    expect(sortTasks(tasks.filter((t) => !t.completed), 'due').map((t) => t.title)).toEqual(['overdue', 'today early', 'today high', 'later', 'someday'])
  })
  it('sorts by priority', () => {
    expect(sortTasks(tasks.filter((t) => !t.completed), 'priority')[0].title).toBe('today high')
  })
  it('filters by category, priority and text', () => {
    const t = [task({ title: 'Buy milk', category: 'personal' }), task({ title: 'Report', category: 'work', priority: 'high' })]
    expect(filterTasks(t, { category: 'work', priority: 'all', query: '' })).toHaveLength(1)
    expect(filterTasks(t, { category: 'all', priority: 'high', query: '' })).toHaveLength(1)
    expect(filterTasks(t, { category: 'all', priority: 'all', query: 'MILK' })).toHaveLength(1)
  })
  it('suggests an overdue or high-priority task as the focus', () => {
    // High priority due today outranks a low-priority overdue task...
    expect(focusTask(tasks, TODAY)?.title).toBe('today high')
    // ...but at equal priority, overdue wins.
    const equal = [task({ title: 'due today', dueDate: TODAY, priority: 'medium' }), task({ title: 'overdue medium', dueDate: '2026-11-20', priority: 'medium' })]
    expect(focusTask(equal, TODAY)?.title).toBe('overdue medium')
    expect(focusTask([], TODAY)).toBeNull()
  })
})

describe('quick add parser', () => {
  it('parses priority, category, date and time together', () => {
    const r = parseQuickTask('Call the dentist tomorrow 3pm !high #health', TODAY)
    expect(r).toMatchObject({ title: 'Call the dentist', priority: 'high', category: 'health', dueDate: '2026-11-27', dueTime: '15:00' })
  })
  it('understands 24-hour times and defaults the date to today', () => {
    expect(parseQuickTask('Standup at 09:15', TODAY)).toMatchObject({ title: 'Standup', dueTime: '09:15', dueDate: TODAY })
  })
  it('handles 12am and 12pm', () => {
    expect(parseQuickTask('x 12am', TODAY).dueTime).toBe('00:00')
    expect(parseQuickTask('x 12pm', TODAY).dueTime).toBe('12:00')
  })
  it('resolves weekdays to the next occurrence', () => {
    expect(parseQuickTask('Gym on friday', TODAY).dueDate).toBe('2026-11-27')
    expect(parseQuickTask('Review next thursday', TODAY).dueDate).toBe('2026-12-03')
  })
  it('supports "in N days" and ISO dates', () => {
    expect(parseQuickTask('Pay rent in 3 days', TODAY).dueDate).toBe('2026-11-29')
    expect(parseQuickTask('Trip prep 2026-12-24', TODAY).dueDate).toBe('2026-12-24')
  })
  it('leaves ordinary words alone', () => {
    const r = parseQuickTask('Read 3 chapters of the sun cream book', TODAY)
    expect(r.title).toBe('Read 3 chapters of the sun cream book')
    expect(r.dueDate).toBeUndefined()
  })
  it('keeps unknown #tags in the title', () => {
    expect(parseQuickTask('Fix #1234 bug', TODAY).title).toBe('Fix #1234 bug')
  })
  it('returns an empty title when only tokens are given', () => {
    expect(parseQuickTask('!high tomorrow', TODAY).title).toBe('')
  })
})

describe('goals', () => {
  const base: Goal = {
    id: 'g', title: 'g', description: '', category: 'personal', targetDate: null, mode: 'steps', milestones: [],
    percent: 0, targetAmount: 0, currentAmount: 0, status: 'active', createdAt: '', completedAt: null,
  }
  it('derives progress from the selected mode', () => {
    const steps = { ...base, milestones: [{ id: '1', title: 'a', done: true }, { id: '2', title: 'b', done: false }, { id: '3', title: 'c', done: false }, { id: '4', title: 'd', done: true }] }
    expect(goalProgress(steps)).toBe(50)
    expect(goalProgress({ ...base, mode: 'percent', percent: 135 })).toBe(100)
    expect(goalProgress({ ...base, mode: 'amount', targetAmount: 3000, currentAmount: 1250 })).toBe(42)
    expect(goalProgress({ ...base, mode: 'amount', targetAmount: 0, currentAmount: 10 })).toBe(0)
    expect(goalProgress({ ...base, status: 'completed' })).toBe(100)
  })
  it('summarises goals', () => {
    const s = goalSummary([{ ...base, targetDate: '2026-11-01' }, { ...base, status: 'completed' }], TODAY)
    expect(s).toMatchObject({ active: 1, completed: 1, overdue: 1, completionRate: 0.5 })
  })
})

describe('validation', () => {
  it('rejects blank task titles and bad times', () => {
    expect(validateTask({ title: '   ', description: '', dueDate: null, dueTime: null }).title).toBeTruthy()
    expect(validateTask({ title: 'ok', description: '', dueDate: null, dueTime: '10:00' }).dueTime).toBeTruthy()
    expect(validateTask({ title: 'ok', description: '', dueDate: '2026-02-30', dueTime: null }).dueDate).toBeTruthy()
    expect(validateTask({ title: 'ok', description: '', dueDate: '2026-11-26', dueTime: '10:00' })).toEqual({})
  })
  it('requires end after start for timed events', () => {
    expect(validateEvent({ title: 'x', date: TODAY, allDay: false, startTime: '10:00', endTime: '09:00' }).endTime).toBeTruthy()
    expect(validateEvent({ title: 'x', date: TODAY, allDay: true, startTime: '10:00', endTime: '09:00' })).toEqual({})
  })
  it('validates goal modes', () => {
    const g = { title: 'x', description: '', targetDate: null, mode: 'steps' as const, percent: 0, targetAmount: 0, currentAmount: 0, milestones: [] as { title: string }[] }
    expect(validateGoal(g).milestones).toBeTruthy()
    expect(validateGoal({ ...g, mode: 'amount' }).targetAmount).toBeTruthy()
    expect(validateGoal({ ...g, mode: 'percent', percent: 50 })).toEqual({})
  })
})

describe('import / sanitising', () => {
  it('round-trips demo data', () => {
    const data: AppData = { ...emptyData(), ...createDemoData(TODAY) }
    const { data: out, warnings } = sanitizeAppData(JSON.parse(JSON.stringify(data)))
    expect(warnings).toEqual([])
    expect(out.tasks).toHaveLength(data.tasks.length)
    expect(out.habits[0].completions.length).toBe(data.habits[0].completions.length)
    expect(out.goals).toHaveLength(data.goals.length)
  })
  it('rejects files that are not LIFE OS data', () => {
    expect(() => sanitizeAppData(null)).toThrow()
    expect(() => sanitizeAppData({ hello: 'world' })).toThrow()
    expect(() => sanitizeAppData([1, 2])).toThrow()
  })
  it('drops broken entries and reports them', () => {
    const { data, warnings } = sanitizeAppData({
      tasks: [{ title: 'Good' }, { title: '' }, 'junk', { title: 'Bad date', dueDate: 'nope' }],
      habits: [{ name: 'H', completions: ['2026-11-01', 'bad', '2026-11-01'] }],
      settings: { accent: 'neon', weekStart: 0 },
    })
    expect(data.tasks.map((t) => t.title)).toEqual(['Good', 'Bad date'])
    expect(data.tasks[1].dueDate).toBeNull()
    expect(data.habits[0].completions).toEqual(['2026-11-01'])
    expect(data.settings.accent).toBe('mint')
    expect(data.settings.weekStart).toBe(0)
    expect(warnings.join(' ')).toMatch(/2 invalid task entries/)
  })
  it('keeps all dashboard widgets even if the file lists only some', () => {
    const { data } = sanitizeAppData({ tasks: [], settings: { widgets: [{ id: 'goals', visible: false }] } })
    expect(data.settings.widgets).toHaveLength(6)
    expect(data.settings.widgets[0]).toEqual({ id: 'goals', visible: false })
  })
  it('gives duplicate ids new ids', () => {
    const { data } = sanitizeAppData({ tasks: [{ id: 'a', title: 'one' }, { id: 'a', title: 'two' }] })
    expect(new Set(data.tasks.map((t) => t.id)).size).toBe(2)
  })
})

describe('statistics from stored data', () => {
  const data: AppData = {
    ...emptyData(),
    ...createDemoData(TODAY, 1),
  }
  it('daily overview only counts what is planned for today', () => {
    const o = dailyOverview(data, TODAY, 1, '08:00')
    expect(o.tasksTotal).toBeGreaterThan(0)
    expect(o.percent).toBe(Math.round(((o.tasksDone + o.habitsDone) / (o.tasksTotal + o.habitsTotal)) * 100))
  })
  it('reports null instead of 0% when nothing is planned', () => {
    expect(dailyOverview(emptyData(), TODAY, 1, '08:00').percent).toBeNull()
  })
  it('buckets completed tasks per week and matches the stored total', () => {
    const weeks = tasksCompletedPerWeek(data, TODAY, 1, 12)
    const inRange = data.tasks.filter((t) => t.completed && t.completedAt && toISODate(new Date(t.completedAt)) >= weeks[0].start).length
    expect(weeks.reduce((s, w) => s + w.count, 0)).toBe(inRange)
    expect(weeks).toHaveLength(12)
  })
  it('demo habits have the streaks they were built with', () => {
    expect(currentStreak(data.habits[1], TODAY, 1)).toBe(12) // Read: 12-day streak
    expect(currentStreak(data.habits[2], TODAY, 1)).toBe(5) // Water: 5-day streak
  })
  it('activity map includes habit check-ins', () => {
    const map = activityByDay(data)
    const total = [...map.values()].reduce((a, b) => a + b, 0)
    expect(total).toBeGreaterThan(data.habits.reduce((s, h) => s + h.completions.length, 0))
  })
})
