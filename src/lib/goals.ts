import type { Goal, ISODate } from '../types'
import { diffDays } from './dates'
import { clamp } from './format'

/** The single source of truth for a goal's progress percentage (0-100). */
export function goalProgress(g: Goal): number {
  if (g.status === 'completed') return 100
  switch (g.mode) {
    case 'steps':
      return g.milestones.length === 0 ? 0 : Math.round((g.milestones.filter((m) => m.done).length / g.milestones.length) * 100)
    case 'amount':
      return g.targetAmount > 0 ? clamp(Math.round((g.currentAmount / g.targetAmount) * 100), 0, 100) : 0
    case 'percent':
    default:
      return clamp(Math.round(g.percent), 0, 100)
  }
}

export function milestoneCounts(g: Goal): { done: number; total: number } {
  return { done: g.milestones.filter((m) => m.done).length, total: g.milestones.length }
}

export function isGoalOverdue(g: Goal, today: ISODate): boolean {
  return g.status === 'active' && !!g.targetDate && g.targetDate < today
}

export function daysLeft(g: Goal, today: ISODate): number | null {
  return g.targetDate ? diffDays(today, g.targetDate) : null
}
