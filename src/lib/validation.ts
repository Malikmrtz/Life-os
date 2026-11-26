import type { GoalMode, HabitFrequency } from '../types'
import { isValidISODate, isValidTime } from './dates'

export type Errors = Record<string, string>

export function validateTask(v: { title: string; description: string; dueDate: string | null; dueTime: string | null }): Errors {
  const e: Errors = {}
  const title = v.title.trim()
  if (!title) e.title = 'Give the task a title.'
  else if (title.length > 200) e.title = 'Keep the title under 200 characters.'
  if (v.description.length > 4000) e.description = 'Keep the description under 4,000 characters.'
  if (v.dueDate && !isValidISODate(v.dueDate)) e.dueDate = 'Pick a valid date.'
  if (v.dueTime && !v.dueDate) e.dueTime = 'Choose a date before setting a time.'
  if (v.dueTime && !isValidTime(v.dueTime)) e.dueTime = 'Pick a valid time.'
  return e
}

export function validateHabit(v: { name: string; frequency: HabitFrequency; targetPerWeek: number }): Errors {
  const e: Errors = {}
  const name = v.name.trim()
  if (!name) e.name = 'Give the habit a name.'
  else if (name.length > 80) e.name = 'Keep the name under 80 characters.'
  if (v.frequency === 'weekly' && (!Number.isInteger(v.targetPerWeek) || v.targetPerWeek < 1 || v.targetPerWeek > 7)) {
    e.targetPerWeek = 'Choose between 1 and 7 days per week.'
  }
  return e
}

export function validateGoal(v: {
  title: string
  description: string
  targetDate: string | null
  mode: GoalMode
  percent: number
  targetAmount: number
  currentAmount: number
  milestones: { title: string }[]
}): Errors {
  const e: Errors = {}
  const title = v.title.trim()
  if (!title) e.title = 'Give the goal a title.'
  else if (title.length > 200) e.title = 'Keep the title under 200 characters.'
  if (v.description.length > 4000) e.description = 'Keep the description under 4,000 characters.'
  if (v.targetDate && !isValidISODate(v.targetDate)) e.targetDate = 'Pick a valid date.'
  if (v.mode === 'steps' && v.milestones.filter((m) => m.title.trim()).length === 0) {
    e.milestones = 'Add at least one step, or track by percentage or amount instead.'
  }
  if (v.mode === 'percent' && (!Number.isFinite(v.percent) || v.percent < 0 || v.percent > 100)) {
    e.percent = 'Enter a percentage between 0 and 100.'
  }
  if (v.mode === 'amount') {
    if (!Number.isFinite(v.targetAmount) || v.targetAmount <= 0) e.targetAmount = 'Enter a target amount above 0.'
    if (!Number.isFinite(v.currentAmount) || v.currentAmount < 0) e.currentAmount = 'Enter an amount of 0 or more.'
  }
  return e
}

export function validateEvent(v: { title: string; date: string; allDay: boolean; startTime: string; endTime: string }): Errors {
  const e: Errors = {}
  const title = v.title.trim()
  if (!title) e.title = 'Give the event a title.'
  else if (title.length > 200) e.title = 'Keep the title under 200 characters.'
  if (!isValidISODate(v.date)) e.date = 'Pick a valid date.'
  if (!v.allDay) {
    if (!isValidTime(v.startTime)) e.startTime = 'Pick a start time.'
    if (!isValidTime(v.endTime)) e.endTime = 'Pick an end time.'
    else if (isValidTime(v.startTime) && v.endTime <= v.startTime) e.endTime = 'End time must be after the start time.'
  }
  return e
}
