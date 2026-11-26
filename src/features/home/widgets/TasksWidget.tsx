import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ListChecks } from 'lucide-react'
import { Card, EmptyState, SectionHeader } from '../../../components/ui/Card'
import { TaskRow } from '../../../components/TaskRow'
import { QuickAdd } from '../../../components/QuickAdd'
import { useStore } from '../../../store/useStore'
import { completedOn, isDueToday, isOverdue, sortTasks } from '../../../lib/tasks'
import { useToday } from '../../../lib/useNow'

const LIMIT = 6

export function TasksWidget() {
  const tasks = useStore((s) => s.data.tasks)
  const today = useToday()

  const { pending, done } = useMemo(() => {
    const pending = sortTasks(tasks.filter((t) => isOverdue(t, today) || isDueToday(t, today)), 'due')
    const done = tasks.filter((t) => completedOn(t) === today).sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''))
    return { pending, done }
  }, [tasks, today])

  const rows = [...pending, ...done]
  const shown = rows.slice(0, LIMIT)
  const hidden = rows.length - shown.length

  return (
    <Card>
      <SectionHeader
        title="Today's tasks"
        subtitle={rows.length ? `${pending.length} to do, ${done.length} done` : undefined}
        to="/tasks"
        toLabel="All tasks"
      />
      <QuickAdd defaultDate={today} />
      <div className="mt-3 -mx-1">
        {shown.length === 0 ? (
          <EmptyState compact icon={<ListChecks size={20} aria-hidden />} title="Nothing due today" message="Add a task above to plan your day." />
        ) : (
          <ul>
            {shown.map((t) => (
              <li key={t.id}>
                <TaskRow task={t} today={today} compact />
              </li>
            ))}
          </ul>
        )}
        {hidden > 0 && (
          <Link to="/tasks?tab=today" className="mt-1 block rounded-tile px-3 py-2 text-[13px] font-medium text-accent hover:bg-elevated/60">
            {hidden} more today
          </Link>
        )}
      </div>
    </Card>
  )
}
