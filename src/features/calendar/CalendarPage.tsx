import { useMemo, useState } from 'react'
import { CalendarPlus, ChevronLeft, ChevronRight, MapPin, Plus } from 'lucide-react'
import { Button, IconButton } from '../../components/ui/Button'
import { Card, EmptyState, PageHeader } from '../../components/ui/Card'
import { Checkbox } from '../../components/ui/Checkbox'
import { Segmented } from '../../components/ui/Fields'
import { DayNumber, MonthGrid } from '../../components/MonthGrid'
import { useStore } from '../../store/useStore'
import { ui } from '../../store/useUI'
import {
  addDays,
  addMonths,
  formatDateLong,
  formatDateShort,
  formatMonthYear,
  formatTime,
  relativeDay,
  sameMonth,
  startOfMonth,
  weekDays,
  weekdayShort,
  parseISODate,
} from '../../lib/dates'
import { entriesFor, indexByDate, type DayBucket, type TimelineEntry } from '../../lib/timeline'
import { PRIORITY_META } from '../../lib/meta'
import { isOverdue } from '../../lib/tasks'
import { useToday } from '../../lib/useNow'
import type { ISODate } from '../../types'

type View = 'month' | 'week' | 'agenda'
const AGENDA_DAYS = 30

function dayHeading(d: ISODate, today: ISODate) {
  const rel = relativeDay(d, today)
  return rel === 'Today' || rel === 'Tomorrow' || rel === 'Yesterday' ? `${rel}, ${formatDateShort(d)}` : formatDateLong(d)
}

function Entry({ entry, today, compact }: { entry: TimelineEntry; today: ISODate; compact?: boolean }) {
  if (entry.kind === 'event') {
    const e = entry.event
    return (
      <button
        type="button"
        onClick={() => ui.openEvent(e.id)}
        className="flex w-full items-stretch gap-3 rounded-tile px-2.5 py-2 text-left hover:bg-elevated/60"
        aria-label={`Event: ${e.title}, ${e.allDay ? 'all day' : `${formatTime(e.startTime)} to ${formatTime(e.endTime)}`}`}
      >
        <span className="w-1 shrink-0 rounded-full bg-accent" aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[14.5px] font-medium">{e.title}</span>
          <span className="tnum mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted">
            <span>{e.allDay ? 'All day' : `${formatTime(e.startTime)} to ${formatTime(e.endTime)}`}</span>
            {e.location && !compact && (
              <span className="inline-flex min-w-0 items-center gap-1">
                <MapPin size={11} aria-hidden />
                <span className="truncate">{e.location}</span>
              </span>
            )}
          </span>
        </span>
      </button>
    )
  }
  const t = entry.task
  const overdue = isOverdue(t, today)
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => ui.openTask(t.id)}
      onKeyDown={(ev) => {
        if (ev.target === ev.currentTarget && (ev.key === 'Enter' || ev.key === ' ')) {
          ev.preventDefault()
          ui.openTask(t.id)
        }
      }}
      className="flex w-full cursor-pointer items-center gap-3 rounded-tile px-2.5 py-1.5 text-left hover:bg-elevated/60"
    >
      <Checkbox
        size={20}
        color="#D6B77A"
        checked={t.completed}
        label={t.completed ? `Mark "${t.title}" as not done` : `Mark "${t.title}" as done`}
        onChange={() => useStore.getState().toggleTask(t.id)}
      />
      <span className="min-w-0 flex-1 pl-1">
        <span className={`block truncate text-[14.5px] ${t.completed ? 'text-muted line-through' : ''}`}>{t.title}</span>
        <span className="mt-0.5 flex items-center gap-2 text-xs text-muted">
          <span>Task{t.dueTime ? `, ${formatTime(t.dueTime)}` : ''}</span>
          <span className="inline-flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: PRIORITY_META[t.priority].color }} aria-hidden />
            {PRIORITY_META[t.priority].label}
          </span>
          {overdue && <span className="font-medium text-danger">Overdue</span>}
        </span>
      </span>
    </div>
  )
}

function Entries({ bucket, today, compact }: { bucket: DayBucket | undefined; today: ISODate; compact?: boolean }) {
  const list = entriesFor(bucket)
  return (
    <ul>
      {list.map((e) => (
        <li key={e.key}>
          <Entry entry={e} today={today} compact={compact} />
        </li>
      ))}
    </ul>
  )
}

export function CalendarPage() {
  const events = useStore((s) => s.data.events)
  const tasks = useStore((s) => s.data.tasks)
  const weekStart = useStore((s) => s.data.settings.weekStart)
  const today = useToday()

  const [view, setView] = useState<View>('month')
  const [cursor, setCursor] = useState<ISODate>(today)
  const [selected, setSelected] = useState<ISODate>(today)

  const index = useMemo(() => indexByDate(events, tasks), [events, tasks])
  const week = weekDays(cursor, weekStart)

  const move = (dir: -1 | 1) => {
    if (view === 'month') {
      const next = addMonths(startOfMonth(cursor), dir)
      setCursor(next)
      setSelected(sameMonth(next, today) ? today : next)
    } else {
      const next = addDays(cursor, dir * 7)
      setCursor(next)
      setSelected(next)
    }
  }
  const goToday = () => {
    setCursor(today)
    setSelected(today)
  }

  const title = view === 'month' ? formatMonthYear(cursor) : view === 'week' ? `${formatDateShort(week[0])} to ${formatDateShort(week[6])}` : `Next ${AGENDA_DAYS} days`

  const agenda = useMemo(() => {
    if (view !== 'agenda') return { overdue: [], days: [] as { date: ISODate; bucket: DayBucket }[] }
    const overdue = tasks.filter((t) => isOverdue(t, today)).sort((a, b) => (a.dueDate! + (a.dueTime ?? '')).localeCompare(b.dueDate! + (b.dueTime ?? '')))
    const days: { date: ISODate; bucket: DayBucket }[] = []
    for (let i = 0; i < AGENDA_DAYS; i++) {
      const date = addDays(today, i)
      const bucket = index.get(date)
      if (bucket && bucket.events.length + bucket.tasks.length > 0) days.push({ date, bucket })
    }
    return { overdue, days }
  }, [view, tasks, index, today])

  return (
    <div>
      <PageHeader
        title="Calendar"
        subtitle="Events and tasks, together"
        action={
          <Button variant="primary" icon={<Plus size={18} aria-hidden />} onClick={() => ui.openEvent(undefined, view === 'agenda' ? today : selected)}>
            New event
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Segmented<View>
          label="Calendar view"
          fit
          value={view}
          onChange={(v) => {
            setView(v)
            setCursor(selected)
          }}
          options={[
            { value: 'month', label: 'Month' },
            { value: 'week', label: 'Week' },
            { value: 'agenda', label: 'Agenda' },
          ]}
        />
        {view !== 'agenda' && (
          <div className="flex items-center gap-1">
            <h2 className="mr-1 min-w-[8ch] text-right text-[15px] font-semibold" aria-live="polite">
              {title}
            </h2>
            <IconButton label={view === 'month' ? 'Previous month' : 'Previous week'} size="sm" onClick={() => move(-1)}>
              <ChevronLeft size={19} aria-hidden />
            </IconButton>
            <Button size="sm" variant="secondary" onClick={goToday}>
              Today
            </Button>
            <IconButton label={view === 'month' ? 'Next month' : 'Next week'} size="sm" onClick={() => move(1)}>
              <ChevronRight size={19} aria-hidden />
            </IconButton>
          </div>
        )}
      </div>

      {view === 'month' && (
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <Card className="p-3 sm:p-4">
            <MonthGrid
              month={cursor}
              weekStart={weekStart}
              today={today}
              selected={selected}
              onSelect={(d) => {
                setSelected(d)
                if (!sameMonth(d, cursor)) setCursor(d)
              }}
              labelFor={(d) => {
                const b = index.get(d)
                const n = (b?.events.length ?? 0) + (b?.tasks.length ?? 0)
                return `${formatDateLong(d)}${n ? `, ${n} ${n === 1 ? 'item' : 'items'}` : ''}`
              }}
              renderCell={(d, info) => {
                const b = index.get(d)
                const items = entriesFor(b)
                return (
                  <>
                    <DayNumber day={d} isToday={info.isToday} />
                    <span className="mt-1.5 flex gap-0.5 sm:hidden" aria-hidden>
                      {items.slice(0, 4).map((e) => (
                        <span key={e.key} className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: e.kind === 'event' ? 'rgb(var(--accent))' : '#D6B77A' }} />
                      ))}
                    </span>
                    <span className="mt-1 hidden w-full space-y-0.5 px-1 sm:block" aria-hidden>
                      {items.slice(0, 2).map((e) => (
                        <span
                          key={e.key}
                          className={`block truncate rounded px-1 py-px text-left text-[10px] leading-4 ${e.kind === 'event' ? 'bg-accent/15 text-accent' : 'bg-gold/15 text-gold'}`}
                        >
                          {e.kind === 'event' ? e.event.title : e.task.title}
                        </span>
                      ))}
                      {items.length > 2 && <span className="block px-1 text-left text-[10px] text-muted">+{items.length - 2} more</span>}
                    </span>
                  </>
                )
              }}
            />
            <p className="mt-3 flex items-center gap-4 px-1 text-xs text-muted" aria-hidden>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-accent" /> Event
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-gold" /> Task
              </span>
            </p>
          </Card>

          <Card>
            <div className="mb-2 flex items-start justify-between gap-3">
              <div>
                <h2 className="text-[15px] font-semibold">{formatDateLong(selected)}</h2>
                <p className="text-xs text-muted">{relativeDay(selected, today)}</p>
              </div>
              <div className="flex gap-1.5">
                <IconButton label="Add event on this day" size="sm" className="border border-line" onClick={() => ui.openEvent(undefined, selected)}>
                  <CalendarPlus size={17} aria-hidden />
                </IconButton>
                <IconButton label="Add task on this day" size="sm" className="border border-line" onClick={() => ui.openTask(undefined, { dueDate: selected })}>
                  <Plus size={17} aria-hidden />
                </IconButton>
              </div>
            </div>
            {entriesFor(index.get(selected)).length === 0 ? (
              <EmptyState compact title="Nothing planned" message="Add an event or a task for this day." />
            ) : (
              <div className="-mx-1">
                <Entries bucket={index.get(selected)} today={today} />
              </div>
            )}
          </Card>
        </div>
      )}

      {view === 'week' && (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-7">
          {week.map((d) => {
            const isToday = d === today
            const has = entriesFor(index.get(d)).length > 0
            return (
              <Card key={d} className={`p-3 ${isToday ? 'border-accent/50' : ''}`}>
                <div className="mb-1.5 flex items-center justify-between">
                  <h3 className="flex items-baseline gap-1.5 text-[13px] font-semibold">
                    <span className={isToday ? 'text-accent' : 'text-muted'}>{weekdayShort(d)}</span>
                    <span className="tnum text-[17px]">{parseISODate(d).getDate()}</span>
                  </h3>
                  <IconButton label={`Add event on ${formatDateLong(d)}`} size="sm" onClick={() => ui.openEvent(undefined, d)}>
                    <Plus size={16} aria-hidden />
                  </IconButton>
                </div>
                {has ? (
                  <div className="-mx-1.5">
                    <Entries bucket={index.get(d)} today={today} compact />
                  </div>
                ) : (
                  <p className="px-1 py-2 text-xs text-muted">Free</p>
                )}
              </Card>
            )
          })}
        </div>
      )}

      {view === 'agenda' && (
        <div className="space-y-5">
          {agenda.overdue.length > 0 && (
            <section>
              <h2 className="mb-1.5 px-1 text-[13px] font-semibold text-danger">Overdue</h2>
              <Card className="p-1.5">
                <ul>
                  {agenda.overdue.map((t) => (
                    <li key={t.id}>
                      <Entry entry={{ kind: 'task', key: 't' + t.id, sort: '', task: t }} today={today} />
                      <p className="-mt-1 mb-1 pl-[3.2rem] text-xs text-muted">Was due {t.dueDate ? relativeDay(t.dueDate, today).toLowerCase() : ''}</p>
                    </li>
                  ))}
                </ul>
              </Card>
            </section>
          )}
          {agenda.days.map(({ date, bucket }) => (
            <section key={date}>
              <h2 className="mb-1.5 px-1 text-[13px] font-semibold text-muted">{dayHeading(date, today)}</h2>
              <Card className="p-1.5">
                <Entries bucket={bucket} today={today} />
              </Card>
            </section>
          ))}
          {agenda.overdue.length === 0 && agenda.days.length === 0 && (
            <Card>
              <EmptyState
                icon={<CalendarPlus size={20} aria-hidden />}
                title="Nothing in the next 30 days"
                message="Events and tasks with a date will appear here."
                action={
                  <Button variant="primary" onClick={() => ui.openEvent(undefined, today)}>
                    Add an event
                  </Button>
                }
              />
            </Card>
          )}
        </div>
      )}
    </div>
  )
}
