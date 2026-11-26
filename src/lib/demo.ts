import type { AppData, CalendarEvent, Category, Goal, Habit, ISODate, Note, Priority, Task } from '../types'
import { addDays, startOfWeek, toISODate } from './dates'
import { uid } from './ids'

/**
 * Sample data for first launch. Dates are relative to "today" so the app always looks alive.
 * Everything is flagged `demo: true` so it can be removed without touching the user's own items.
 */

function rng(seed: number) {
  // mulberry32: small deterministic PRNG so demo history looks the same on every device.
  let t = seed >>> 0
  return () => {
    t += 0x6d2b79f5
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r)
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

function stampAt(date: ISODate, time: string): string {
  const [y, m, d] = date.split('-').map(Number)
  const [hh, mm] = time.split(':').map(Number)
  return new Date(y, m - 1, d, hh, mm).toISOString()
}

type DemoParts = Pick<AppData, 'tasks' | 'habits' | 'goals' | 'events' | 'notes'>

export function createDemoData(today: ISODate, weekStart: 0 | 1 = 1): DemoParts {
  const rand = rng(20261126)
  const d = (n: number) => addDays(today, n)

  /* ---------- tasks ---------- */
  const mk = (
    title: string,
    category: Category,
    priority: Priority,
    dueDate: ISODate | null,
    dueTime: string | null,
    extra: Partial<Task> = {},
  ): Task => ({
    id: uid(),
    title,
    description: '',
    category,
    priority,
    dueDate,
    dueTime,
    completed: false,
    completedAt: null,
    createdAt: stampAt(d(-6), '09:00'),
    demo: true,
    ...extra,
  })

  const tasks: Task[] = [
    mk('Plan the day', 'personal', 'low', today, '07:00', {
      completed: true,
      completedAt: stampAt(today, '06:40'),
    }),
    mk('Review the project brief', 'work', 'high', today, '10:00', {
      description: 'Read through the scope and note open questions before the team stand-up.',
    }),
    mk('Book a dentist appointment', 'health', 'medium', today, '12:30'),
    mk('Reply to Sofie about Saturday', 'personal', 'low', today, null),
    mk('Pay the electricity bill', 'finance', 'high', d(-2), null, { description: 'Due date has passed - pay it online and keep the receipt.' }),
    mk('Prepare the quarterly report', 'work', 'high', d(2), '15:00'),
    mk('Finish chapter 4 of the TypeScript course', 'learning', 'medium', d(3), null),
    mk('Renew gym membership', 'finance', 'low', d(4), null),
    mk("Buy a birthday gift for Mum", 'personal', 'medium', d(6), null),
    mk('Annual budget review', 'finance', 'medium', d(10), null),
    mk('Sort the photo library', 'other', 'low', null, null),
  ]

  // A few weeks of finished work so statistics have something real to show.
  const doneTitles: [string, Category][] = [
    ['Send invoice to client', 'finance'], ['Weekly grocery run', 'personal'], ['Update CV', 'work'],
    ['Book flights', 'personal'], ['Read the React docs', 'learning'], ['Annual health check', 'health'],
    ['Clean the inbox', 'work'], ['Call the insurance company', 'finance'], ['Prepare slides', 'work'],
    ['Meal prep for the week', 'health'], ['Practice Spanish', 'learning'], ['Fix the bike tyre', 'other'],
    ['Plan weekend trip', 'personal'], ['Write retro notes', 'work'], ['Renew passport photos', 'other'],
    ['Stretch routine', 'health'], ['Backup laptop', 'other'], ['Watch the design talk', 'learning'],
    ['Organise receipts', 'finance'], ['Team 1:1 prep', 'work'], ['Order contact lenses', 'health'],
    ['Water the plants', 'personal'], ['Submit expense report', 'work'], ['Finish online module 2', 'learning'],
  ]
  const perWeek = [2, 4, 3, 5, 3, 4, 2, 3] // oldest -> newest (before this week)
  let idx = 0
  const thisWeek = startOfWeek(today, weekStart)
  perWeek.forEach((count, i) => {
    const weekStartDate = addDays(thisWeek, -7 * (perWeek.length - i))
    for (let c = 0; c < count && idx < doneTitles.length; c++, idx++) {
      const day = addDays(weekStartDate, Math.floor(rand() * 7))
      const [title, category] = doneTitles[idx]
      tasks.push(
        mk(title, category, (['low', 'medium', 'high'] as const)[Math.floor(rand() * 3)], day, null, {
          completed: true,
          completedAt: stampAt(day, `${String(8 + Math.floor(rand() * 10)).padStart(2, '0')}:${rand() < 0.5 ? '15' : '40'}`),
          createdAt: stampAt(addDays(day, -3), '09:00'),
        }),
      )
    }
  })
  // Two finished earlier this week so "completed this week" is not empty.
  const earlier = [addDays(thisWeek, 0), addDays(thisWeek, 0)].filter((x) => x < today)
  earlier.forEach((day, i) => {
    tasks.push(
      mk(i === 0 ? 'Tidy the desk' : 'Weekly planning', i === 0 ? 'personal' : 'work', 'medium', day, null, {
        completed: true,
        completedAt: stampAt(day, '11:20'),
      }),
    )
  })

  /* ---------- habits ---------- */
  const created = stampAt(d(-75), '08:00')
  const dailyHistory = (p: number, streak: number): ISODate[] => {
    const out: ISODate[] = []
    for (let off = -1; off >= -75; off--) {
      if (off >= -streak) out.push(d(off))
      else if (off === -(streak + 1)) continue // guarantee the streak is exactly `streak`
      else if (rand() < p) out.push(d(off))
    }
    return out
  }
  const weeklyHistory = (target: number): ISODate[] => {
    const out: ISODate[] = []
    for (let w = 1; w <= 10; w++) {
      const ws = addDays(thisWeek, -7 * w)
      const count = w <= 3 ? target : Math.max(1, target + Math.round(rand() * 2 - 1.5))
      const days = [0, 1, 2, 3, 4, 5, 6].sort(() => rand() - 0.5).slice(0, count)
      days.forEach((o) => out.push(addDays(ws, o)))
    }
    // This week so far (excluding today, which is left for the user to tick).
    for (let o = 0; o < 7; o++) {
      const day = addDays(thisWeek, o)
      if (day < today && rand() < 0.35) out.push(day)
    }
    return out.sort()
  }

  const habit = (name: string, icon: string, frequency: Habit['frequency'], targetPerWeek: number, completions: ISODate[]): Habit => ({
    id: uid(),
    name,
    icon,
    frequency,
    targetPerWeek,
    createdAt: created,
    archived: false,
    completions: [...new Set(completions)].sort(),
    demo: true,
  })

  const habits: Habit[] = [
    habit('Exercise', 'exercise', 'weekly', 4, weeklyHistory(4)),
    habit('Read 20 pages', 'read', 'daily', 7, dailyHistory(0.7, 12)),
    habit('Drink 2 L of water', 'water', 'daily', 7, dailyHistory(0.75, 5)),
    habit('Walk 20 minutes', 'walk', 'daily', 7, dailyHistory(0.6, 3)),
    habit('Learn something new', 'learn', 'daily', 7, dailyHistory(0.5, 2)),
    habit('Wake up early', 'wake', 'daily', 7, dailyHistory(0.45, 1)),
  ]

  /* ---------- goals ---------- */
  const ms = (titles: string[], doneCount: number) => titles.map((title, i) => ({ id: uid(), title, done: i < doneCount }))
  const goal = (g: Partial<Goal> & Pick<Goal, 'title' | 'category'>): Goal => ({
    id: uid(),
    description: '',
    targetDate: null,
    mode: 'steps',
    milestones: [],
    percent: 0,
    targetAmount: 0,
    currentAmount: 0,
    status: 'active',
    createdAt: stampAt(d(-40), '09:00'),
    completedAt: null,
    demo: true,
    ...g,
  })

  const goals: Goal[] = [
    goal({
      title: 'Run a half marathon',
      description: 'Build up slowly, stay injury-free and finish the race in one piece.',
      category: 'health',
      targetDate: d(90),
      milestones: ms(['Run 5 km without stopping', 'Run 10 km', 'Follow a 12-week training plan', 'Sign up for a race', 'Run 15 km'], 2),
    }),
    goal({
      title: 'Save for the summer trip',
      description: 'Flights, a place to stay and some room for fun.',
      category: 'finance',
      targetDate: d(120),
      mode: 'amount',
      targetAmount: 3000,
      currentAmount: 1250,
      milestones: ms(['Set up a savings pot', 'Reach 1,000', 'Book flights', 'Reach the full amount'], 2),
    }),
    goal({
      title: 'Finish the TypeScript course',
      category: 'learning',
      targetDate: d(45),
      mode: 'percent',
      percent: 35,
    }),
    goal({
      title: 'Read 12 books this year',
      category: 'personal',
      targetDate: d(35),
      milestones: ms(['3 books by March', '6 books by June', '9 books by September', '12 books by December'], 3),
    }),
    goal({
      title: 'Launch my personal website',
      category: 'work',
      targetDate: d(-18),
      status: 'completed',
      completedAt: stampAt(d(-21), '16:30'),
      createdAt: stampAt(d(-70), '09:00'),
      milestones: ms(['Pick a domain', 'Write the about page', 'Publish the portfolio'], 3),
    }),
  ]

  /* ---------- events ---------- */
  const ev = (title: string, date: ISODate, startTime: string, endTime: string, extra: Partial<CalendarEvent> = {}): CalendarEvent => ({
    id: uid(),
    title,
    description: '',
    date,
    allDay: false,
    startTime,
    endTime,
    location: '',
    demo: true,
    ...extra,
  })

  const events: CalendarEvent[] = [
    ev('Team stand-up', today, '09:30', '09:45', { location: 'Video call' }),
    ev('Lunch with Sofie', today, '12:00', '13:00', { location: 'Café Central' }),
    ev('Dentist check-up', d(1), '15:00', '15:45', { description: 'Bring the insurance card.' }),
    ev('Yoga class', d(2), '18:00', '19:00', { location: 'Studio 4' }),
    ev('Quarterly planning', d(3), '10:00', '12:00', { location: 'Meeting room B' }),
    ev('Weekend hike', d(5), '09:00', '17:00', { allDay: true, description: 'Pack lunch and check the weather.' }),
    ev("Mum's birthday dinner", d(6), '19:00', '21:30', { location: 'Restaurant Nord' }),
    ev('Product demo', d(8), '14:00', '15:00'),
    ev('Haircut', d(9), '17:30', '18:15'),
    ev('Book club', d(-3), '19:30', '21:00'),
  ]

  /* ---------- notes ---------- */
  const note = (title: string, body: string, tags: string[], pinned = false, ageDays = 2): Note => ({
    id: uid(),
    title,
    body,
    tags,
    pinned,
    createdAt: stampAt(d(-ageDays), '20:00'),
    updatedAt: stampAt(d(-ageDays), '20:10'),
    demo: true,
  })

  const notes: Note[] = [
    note(
      'Welcome to LIFE OS',
      [
        'This is sample data so you can look around. Remove it any time from Settings → Data, then start with your own.',
        '',
        'Quick add: type a task the way you would say it.',
        '  "Call the dentist tomorrow 3pm !high #health"',
        'sets the date, time, priority and category for you.',
        '',
        'Everything is stored on this device. Use Settings → Export to keep a backup.',
      ].join('\n'),
      ['start-here'],
      true,
      1,
    ),
    note('Reading list', 'Atomic Habits\nDeep Work\nThe Pragmatic Programmer\nA Philosophy of Software Design', ['books', 'learning'], false, 5),
    note('Trip ideas: Portugal', 'Lisbon for 3 nights, then the coast.\nCheck train times to Porto.\nBook a table for the first evening.', ['travel'], false, 9),
  ]

  return { tasks, habits, goals, events, notes }
}

export function demoDate(): ISODate {
  return toISODate(new Date())
}
