import type { AppData, ISODate } from '../types'
import { diffDays, formatTime, minutesSinceMidnight, nowMinutes, todayISO } from './dates'
import { goalProgress } from './goals'
import { currentStreak } from './streaks'
import { isDueToday, isOverdue } from './tasks'
import type { SheetState } from '../store/useUI'

export interface AppAlert {
  id: string
  tone: 'warn' | 'info'
  title: string
  detail?: string
  to?: string
  sheet?: SheetState
}

/** Everything here is derived from the real state of your data; there is nothing to dismiss because acting on it clears it. */
export function computeAlerts(data: AppData, now: Date): AppAlert[] {
  const today: ISODate = todayISO(now)
  const minutes = nowMinutes(now)
  const alerts: AppAlert[] = []

  const overdue = data.tasks.filter((t) => isOverdue(t, today))
  if (overdue.length) {
    alerts.push({
      id: 'overdue',
      tone: 'warn',
      title: overdue.length === 1 ? '1 task is overdue' : `${overdue.length} tasks are overdue`,
      detail: overdue[0].title + (overdue.length > 1 ? ` and ${overdue.length - 1} more` : ''),
      to: '/tasks?tab=overdue',
    })
  }

  data.events
    .filter((e) => e.date === today && !e.allDay)
    .forEach((e) => {
      const until = minutesSinceMidnight(e.startTime) - minutes
      if (until >= 0 && until <= 90) {
        alerts.push({
          id: 'event-' + e.id,
          tone: 'info',
          title: until === 0 ? `${e.title} is starting now` : `${e.title} starts in ${until} min`,
          detail: `${formatTime(e.startTime)}${e.location ? ' · ' + e.location : ''}`,
          sheet: { kind: 'event', id: e.id },
        })
      }
    })

  data.tasks
    .filter((t) => isDueToday(t, today) && t.dueTime)
    .forEach((t) => {
      const until = minutesSinceMidnight(t.dueTime!) - minutes
      if (until >= -30 && until <= 60) {
        alerts.push({
          id: 'task-' + t.id,
          tone: until < 0 ? 'warn' : 'info',
          title: until < 0 ? `${t.title} was due at ${formatTime(t.dueTime)}` : `${t.title} is due at ${formatTime(t.dueTime)}`,
          sheet: { kind: 'task', id: t.id },
        })
      }
    })

  // After 17:00, flag long daily streaks that are still open for today.
  if (minutes >= 17 * 60) {
    data.habits
      .filter((h) => !h.archived && h.frequency === 'daily' && !h.completions.includes(today))
      .forEach((h) => {
        const streak = currentStreak(h, today, data.settings.weekStart)
        if (streak >= 3) {
          alerts.push({
            id: 'streak-' + h.id,
            tone: 'warn',
            title: `Keep your ${streak}-day streak going`,
            detail: `${h.name} is not done yet today.`,
            to: '/habits',
          })
        }
      })
  }

  data.goals
    .filter((g) => g.status === 'active' && g.targetDate)
    .forEach((g) => {
      const left = diffDays(today, g.targetDate!)
      if (left >= 0 && left <= 7) {
        alerts.push({
          id: 'goal-' + g.id,
          tone: left <= 2 ? 'warn' : 'info',
          title: left === 0 ? `${g.title} is due today` : `${g.title} is due in ${left} day${left === 1 ? '' : 's'}`,
          detail: `${goalProgress(g)}% complete`,
          sheet: { kind: 'goalDetail', id: g.id },
        })
      }
    })

  return alerts
}
