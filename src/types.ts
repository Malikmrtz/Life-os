export type ISODate = string // "YYYY-MM-DD", always the user's local calendar day
export type ISODateTime = string // full ISO timestamp

export type Priority = 'low' | 'medium' | 'high'
export type Category = 'personal' | 'work' | 'health' | 'finance' | 'learning' | 'other'

export const PRIORITIES: Priority[] = ['low', 'medium', 'high']
export const CATEGORIES: Category[] = ['personal', 'work', 'health', 'finance', 'learning', 'other']

export interface Task {
  id: string
  title: string
  description: string
  priority: Priority
  category: Category
  dueDate: ISODate | null
  dueTime: string | null // "HH:mm"
  completed: boolean
  completedAt: ISODateTime | null
  createdAt: ISODateTime
  demo?: boolean
}

export type HabitFrequency = 'daily' | 'weekly'

export interface Habit {
  id: string
  name: string
  icon: string // key of HABIT_ICONS
  frequency: HabitFrequency
  /** For weekly habits: how many days per week count as a "met" week (1-7). Daily habits ignore it. */
  targetPerWeek: number
  createdAt: ISODateTime
  archived: boolean
  /** Every day (YYYY-MM-DD) the habit was completed. */
  completions: ISODate[]
  demo?: boolean
}

export interface Milestone {
  id: string
  title: string
  done: boolean
}

/** How a goal's progress percentage is produced. */
export type GoalMode = 'steps' | 'percent' | 'amount'

export interface Goal {
  id: string
  title: string
  description: string
  category: Category
  targetDate: ISODate | null
  mode: GoalMode
  milestones: Milestone[]
  percent: number // used when mode === 'percent'
  targetAmount: number // used when mode === 'amount'
  currentAmount: number
  status: 'active' | 'completed'
  createdAt: ISODateTime
  completedAt: ISODateTime | null
  demo?: boolean
}

export interface CalendarEvent {
  id: string
  title: string
  description: string
  date: ISODate
  allDay: boolean
  startTime: string // "HH:mm"
  endTime: string // "HH:mm"
  location: string
  demo?: boolean
}

export interface Note {
  id: string
  title: string
  body: string
  tags: string[]
  pinned: boolean
  createdAt: ISODateTime
  updatedAt: ISODateTime
  demo?: boolean
}

export type WidgetId = 'overview' | 'tasks' | 'habits' | 'events' | 'goals' | 'quick'
export interface WidgetPref {
  id: WidgetId
  visible: boolean
}
export const DEFAULT_WIDGETS: WidgetPref[] = [
  { id: 'overview', visible: true },
  { id: 'tasks', visible: true },
  { id: 'habits', visible: true },
  { id: 'events', visible: true },
  { id: 'goals', visible: true },
  { id: 'quick', visible: true },
]

export type AccentKey = 'mint' | 'gold' | 'sky' | 'rose' | 'lilac'

export interface Settings {
  name: string
  accent: AccentKey
  currency: string // ISO 4217 code
  weekStart: 0 | 1 // 0 = Sunday, 1 = Monday
  widgets: WidgetPref[]
}

export interface AppMeta {
  /** True once the demo data has been offered, so removing it never brings it back. */
  seeded: boolean
  updatedAt: ISODateTime
}

export interface AppData {
  version: 1
  tasks: Task[]
  habits: Habit[]
  goals: Goal[]
  events: CalendarEvent[]
  notes: Note[]
  settings: Settings
  meta: AppMeta
}
