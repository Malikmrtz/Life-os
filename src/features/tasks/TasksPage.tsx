import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CheckCheck, CircleCheck, ListChecks, Plus, Search, Trash2, X } from 'lucide-react'
import { Button, IconButton } from '../../components/ui/Button'
import { Card, EmptyState, PageHeader } from '../../components/ui/Card'
import { Segmented, Select } from '../../components/ui/Fields'
import { TaskRow } from '../../components/TaskRow'
import { QuickAdd } from '../../components/QuickAdd'
import { useStore } from '../../store/useStore'
import { ui } from '../../store/useUI'
import { filterTasks, inTab, isDueToday, isOverdue, sortTasks, type TaskSort, type TaskTab } from '../../lib/tasks'
import { formatDateLong, formatDateShort, relativeDay } from '../../lib/dates'
import { CATEGORY_META, PRIORITY_META } from '../../lib/meta'
import { useToday } from '../../lib/useNow'
import { plural } from '../../lib/format'
import { CATEGORIES, PRIORITIES, type Category, type Priority, type Task } from '../../types'

const TABS: TaskTab[] = ['today', 'upcoming', 'overdue', 'completed']

const EMPTY: Record<TaskTab, { title: string; message: string }> = {
  today: { title: 'Nothing due today', message: 'Add a task above, or enjoy the free time.' },
  upcoming: { title: 'No upcoming tasks', message: 'Tasks with a later date, or no date, show up here.' },
  overdue: { title: 'Nothing overdue', message: 'You are on top of everything.' },
  completed: { title: 'No completed tasks yet', message: 'Tick a task off and it lands here.' },
}

export function TasksPage() {
  const tasks = useStore((s) => s.data.tasks)
  const today = useToday()
  const [params, setParams] = useSearchParams()
  const requested = params.get('tab')
  const tab: TaskTab = TABS.includes(requested as TaskTab) ? (requested as TaskTab) : 'today'

  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<Category | 'all'>('all')
  const [priority, setPriority] = useState<Priority | 'all'>('all')
  const [sort, setSort] = useState<TaskSort>('due')

  const counts = useMemo(
    () => ({
      today: tasks.filter((t) => isDueToday(t, today)).length,
      upcoming: tasks.filter((t) => inTab(t, 'upcoming', today)).length,
      overdue: tasks.filter((t) => isOverdue(t, today)).length,
      completed: tasks.filter((t) => t.completed).length,
    }),
    [tasks, today],
  )
  const open = tasks.filter((t) => !t.completed).length

  const filtersActive = !!query.trim() || category !== 'all' || priority !== 'all'

  const groups = useMemo(() => {
    const filtered = filterTasks(
      tasks.filter((t) => inTab(t, tab, today)),
      { category, priority, query },
    )
    let sorted: Task[]
    if (tab === 'completed') sorted = [...filtered].sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''))
    else sorted = sortTasks(filtered, sort)
    // Finished-today tasks sink to the bottom of the Today list.
    if (tab === 'today') sorted = [...sorted.filter((t) => !t.completed), ...sorted.filter((t) => t.completed)]

    const byDay = sort === 'due' && (tab === 'upcoming' || tab === 'overdue')
    if (!byDay) return [{ key: 'all', label: '', tasks: sorted }]
    const out: { key: string; label: string; tasks: Task[] }[] = []
    sorted.forEach((t) => {
      const key = t.dueDate ?? 'none'
      let g = out[out.length - 1]
      if (!g || g.key !== key) out.push((g = { key, label: groupLabel(t.dueDate, today), tasks: [] }))
      g.tasks.push(t)
    })
    return out
  }, [tasks, tab, today, category, priority, query, sort])

  const total = groups.reduce((n, g) => n + g.tasks.length, 0)
  const grouped = groups.length > 0 && groups[0].label !== ''

  const setTab = (t: TaskTab) => setParams(t === 'today' ? {} : { tab: t }, { replace: true })
  const clearFilters = () => {
    setQuery('')
    setCategory('all')
    setPriority('all')
  }

  return (
    <div>
      <PageHeader
        title="Tasks"
        subtitle={open === 0 ? 'Nothing open right now' : `${open} open`}
        action={
          <Button variant="primary" icon={<Plus size={18} aria-hidden />} onClick={() => ui.openTask()}>
            New task
          </Button>
        }
      />

      <Card className="mb-4">
        <QuickAdd defaultDate={tab === 'upcoming' ? null : today} />
      </Card>

      <div className="mb-3">
        <Segmented<TaskTab>
          label="Task lists"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'today', label: 'Today', count: counts.today },
            { value: 'upcoming', label: 'Upcoming', count: counts.upcoming },
            { value: 'overdue', label: 'Overdue', count: counts.overdue },
            { value: 'completed', label: 'Done', ariaLabel: 'Completed', count: counts.completed },
          ]}
        />
      </div>

      <div className="mb-4 space-y-2">
        <div className="relative">
          <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
          <input
            type="search"
            aria-label="Search tasks"
            className="field pl-10 pr-10"
            placeholder="Search tasks"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <IconButton label="Clear search" size="sm" className="absolute right-1.5 top-1/2 -translate-y-1/2" onClick={() => setQuery('')}>
              <X size={16} aria-hidden />
            </IconButton>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <Select aria-label="Filter by category" value={category} onChange={(e) => setCategory(e.target.value as Category | 'all')}>
            <option value="all">All categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {CATEGORY_META[c].label}
              </option>
            ))}
          </Select>
          <Select aria-label="Filter by priority" value={priority} onChange={(e) => setPriority(e.target.value as Priority | 'all')}>
            <option value="all">All priorities</option>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {PRIORITY_META[p].label} priority
              </option>
            ))}
          </Select>
          <Select
            aria-label="Sort tasks"
            className="col-span-2 sm:col-span-1"
            value={sort}
            onChange={(e) => setSort(e.target.value as TaskSort)}
            disabled={tab === 'completed'}
          >
            <option value="due">Sort: due date</option>
            <option value="priority">Sort: priority</option>
            <option value="newest">Sort: newest</option>
            <option value="title">Sort: title</option>
          </Select>
        </div>
      </div>

      {tab === 'completed' && counts.completed > 0 && (
        <div className="mb-3 flex justify-end">
          <Button
            size="sm"
            variant="danger"
            icon={<Trash2 size={15} aria-hidden />}
            onClick={() =>
              ui.confirm({
                title: 'Clear completed tasks?',
                message: `This permanently deletes ${plural(counts.completed, 'completed task')}. Your statistics for tasks completed will change too.`,
                confirmLabel: 'Delete completed',
                tone: 'danger',
                onConfirm: () => {
                  const n = useStore.getState().clearCompletedTasks()
                  ui.toast(`${plural(n, 'task')} deleted`, { tone: 'success' })
                },
              })
            }
          >
            Clear completed
          </Button>
        </div>
      )}

      {total === 0 ? (
        <Card>
          {filtersActive ? (
            <EmptyState
              icon={<Search size={20} aria-hidden />}
              title="No tasks match"
              message="Try a different search or clear the filters."
              action={
                <Button size="sm" onClick={clearFilters}>
                  Clear filters
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={tab === 'completed' ? <CircleCheck size={20} aria-hidden /> : tab === 'overdue' ? <CheckCheck size={20} aria-hidden /> : <ListChecks size={20} aria-hidden />}
              title={EMPTY[tab].title}
              message={EMPTY[tab].message}
            />
          )}
        </Card>
      ) : (
        <div className="space-y-5">
          {groups.map((g) => (
            <section key={g.key} aria-label={g.label || undefined}>
              {g.label && (
                <h2 className="mb-1.5 flex items-baseline justify-between px-1 text-[13px] font-semibold text-muted">
                  {g.label}
                  <span className="tnum text-xs font-normal">{g.tasks.length}</span>
                </h2>
              )}
              <Card className="p-1.5 sm:p-2">
                <ul className="divide-y divide-line/60">
                  {g.tasks.map((t) => (
                    <li key={t.id}>
                      <TaskRow task={t} today={today} showDate={!grouped && tab !== 'today'} />
                    </li>
                  ))}
                </ul>
              </Card>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}

function groupLabel(date: string | null, today: string): string {
  if (!date) return 'No date'
  const rel = relativeDay(date, today)
  return rel === 'Today' || rel === 'Tomorrow' || rel === 'Yesterday' ? `${rel}, ${formatDateShort(date)}` : formatDateLong(date)
}
