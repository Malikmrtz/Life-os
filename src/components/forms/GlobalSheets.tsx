import { useRef } from 'react'
import { useUI, type SheetState } from '../../store/useUI'
import { TaskSheet } from './TaskSheet'
import { HabitSheet } from './HabitSheet'
import { HabitDetailSheet } from './HabitDetailSheet'
import { GoalSheet } from './GoalSheet'
import { GoalDetailSheet } from './GoalDetailSheet'
import { EventSheet } from './EventSheet'
import { CustomizeSheet } from './CustomizeSheet'
import { NotificationsSheet } from './NotificationsSheet'

/**
 * One place that renders whichever sheet is open. Each open gets a new `seq`, so a form's
 * state always starts fresh from the item it was opened for. While closing, the last sheet
 * is kept mounted so its exit animation can finish.
 */
export function GlobalSheets() {
  const sheet = useUI((s) => s.sheet)
  const seq = useUI((s) => s.seq)
  const last = useRef<{ sheet: SheetState; seq: number } | null>(null)
  if (sheet) last.current = { sheet, seq }

  const shown = last.current
  if (!shown) return null
  const open = !!sheet
  const s = shown.sheet
  const key = `${shown.seq}`

  switch (s.kind) {
    case 'task':
      return <TaskSheet key={key} open={open} id={s.id} defaults={s.defaults} />
    case 'habit':
      return <HabitSheet key={key} open={open} id={s.id} />
    case 'habitDetail':
      return <HabitDetailSheet key={key} open={open} id={s.id} />
    case 'goal':
      return <GoalSheet key={key} open={open} id={s.id} />
    case 'goalDetail':
      return <GoalDetailSheet key={key} open={open} id={s.id} />
    case 'event':
      return <EventSheet key={key} open={open} id={s.id} date={s.date} />
    case 'customize':
      return <CustomizeSheet key={key} open={open} />
    case 'notifications':
      return <NotificationsSheet key={key} open={open} />
  }
}
