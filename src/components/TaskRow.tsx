import { memo } from 'react'
import { Clock } from 'lucide-react'
import { Checkbox } from './ui/Checkbox'
import { Pill } from './ui/Card'
import { CATEGORY_META, PRIORITY_META } from '../lib/meta'
import { dueLabel, formatTime, relativeDay } from '../lib/dates'
import { isOverdue } from '../lib/tasks'
import { useStore } from '../store/useStore'
import { ui } from '../store/useUI'
import type { ISODate, Task } from '../types'

interface TaskRowProps {
  task: Task
  today: ISODate
  /** Show the due date next to the time (lists that are not grouped by day). */
  showDate?: boolean
  compact?: boolean
}

export const TaskRow = memo(function TaskRow({ task, today, showDate, compact }: TaskRowProps) {
  const overdue = isOverdue(task, today)
  const cat = CATEGORY_META[task.category]
  const pri = PRIORITY_META[task.priority]

  const when = [
    task.dueDate && (showDate || overdue) ? (overdue ? dueLabel(task.dueDate, today) : relativeDay(task.dueDate, today)) : null,
    task.dueTime ? formatTime(task.dueTime) : null,
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => ui.openTask(task.id)}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault()
          ui.openTask(task.id)
        }
      }}
      className={`group flex w-full cursor-pointer items-start gap-3 rounded-tile text-left transition-colors hover:bg-elevated/60 ${
        compact ? 'px-2 py-2.5' : 'px-3 py-3'
      }`}
    >
      <div className="pt-0.5">
        <Checkbox
          checked={task.completed}
          onChange={() => useStore.getState().toggleTask(task.id)}
          label={task.completed ? `Mark "${task.title}" as not done` : `Mark "${task.title}" as done`}
        />
      </div>
      <div className="min-w-0 flex-1">
        <p className={`text-[15px] leading-snug ${task.completed ? 'text-muted line-through decoration-muted/60' : 'text-ink'}`}>{task.title}</p>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
          <Pill color={pri.color}>
            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: pri.color }} />
            {pri.label}
          </Pill>
          <Pill color={cat.color}>
            <cat.Icon size={11} aria-hidden />
            {cat.label}
          </Pill>
          {when && (
            <span className={`inline-flex items-center gap-1 text-xs ${overdue && !task.completed ? 'font-medium text-danger' : 'text-muted'}`}>
              <Clock size={12} aria-hidden />
              {when}
            </span>
          )}
        </div>
      </div>
    </div>
  )
})
