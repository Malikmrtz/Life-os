import { useMemo } from 'react'
import { CalendarClock, CheckCheck, ChevronRight, Flame, SquareCheckBig } from 'lucide-react'
import { Card } from '../../../components/ui/Card'
import { ProgressRing } from '../../../components/ui/Progress'
import { useStore } from '../../../store/useStore'
import { ui } from '../../../store/useUI'
import { activityByDay, dailyOverview, lastNDays, weekTotals } from '../../../lib/stats'
import { focusTask } from '../../../lib/tasks'
import { pad, todayISO, weekdayLetter } from '../../../lib/dates'
import { plural } from '../../../lib/format'
import { useNow } from '../../../lib/useNow'

export function OverviewWidget() {
  const data = useStore((s) => s.data)
  const now = useNow()
  const today = todayISO(now)
  const weekStart = data.settings.weekStart
  const nowTime = `${pad(now.getHours())}:${pad(now.getMinutes())}`

  const overview = useMemo(() => dailyOverview(data, today, weekStart, nowTime), [data, today, weekStart, nowTime])
  const focus = useMemo(() => focusTask(data.tasks, today), [data.tasks, today])
  const activity = useMemo(() => activityByDay(data), [data])
  const week = useMemo(() => weekTotals(data, today, weekStart), [data, today, weekStart])

  const days = lastNDays(today, 7)
  const counts = days.map((d) => activity.get(d) ?? 0)
  const max = Math.max(1, ...counts)

  const left = overview.tasksTotal - overview.tasksDone + (overview.habitsTotal - overview.habitsDone)
  const headline =
    overview.percent === null ? 'Nothing planned for today' : overview.percent === 100 ? 'Everything is done for today' : `${plural(left, 'thing')} left today`

  return (
    <Card>
      <div className="flex items-center gap-5">
        <ProgressRing value={overview.percent ?? 0} size={116} stroke={10}>
          <div className="text-center">
            <p className="tnum text-[28px] font-semibold leading-none tracking-tight">{overview.percent === null ? '–' : `${overview.percent}%`}</p>
            <p className="mt-1 text-[11px] text-muted">of today</p>
          </div>
        </ProgressRing>
        <div className="min-w-0 flex-1">
          <h2 className="text-[17px] font-semibold leading-snug">{headline}</h2>
          <dl className="mt-3 space-y-2 text-[13.5px]">
            <div className="flex items-center gap-2.5">
              <SquareCheckBig size={16} className="shrink-0 text-accent" aria-hidden />
              <dt className="text-muted">Tasks</dt>
              <dd className="tnum ml-auto font-medium">{overview.tasksTotal ? `${overview.tasksDone} of ${overview.tasksTotal}` : 'None due'}</dd>
            </div>
            <div className="flex items-center gap-2.5">
              <Flame size={16} className="shrink-0 text-gold" aria-hidden />
              <dt className="text-muted">Habits</dt>
              <dd className="tnum ml-auto font-medium">{overview.habitsTotal ? `${overview.habitsDone} of ${overview.habitsTotal}` : 'None'}</dd>
            </div>
            <div className="flex items-center gap-2.5">
              <CalendarClock size={16} className="shrink-0 text-muted" aria-hidden />
              <dt className="text-muted">Events</dt>
              <dd className="tnum ml-auto font-medium">
                {overview.eventsTotal === 0 ? 'None today' : overview.eventsLeft === 0 ? 'All done' : `${overview.eventsLeft} to go`}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      <div className="mt-5 border-t border-line pt-4">
        {focus ? (
          <button
            type="button"
            onClick={() => ui.openTask(focus.id)}
            className="-mx-2 flex w-[calc(100%+1rem)] items-center gap-3 rounded-tile px-2 py-1.5 text-left transition-colors hover:bg-elevated/60"
          >
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted">Focus first</p>
              <p className="mt-0.5 truncate text-[15px] font-medium">{focus.title}</p>
            </div>
            <ChevronRight size={18} className="shrink-0 text-muted" aria-hidden />
          </button>
        ) : (
          <p className="flex items-center gap-2 text-sm text-muted">
            <CheckCheck size={16} className="text-accent" aria-hidden />
            {overview.percent === 100 ? 'You are clear. Enjoy the rest of your day.' : 'Nothing urgent. Add a task to plan your day.'}
          </p>
        )}
      </div>

      <div className="mt-4 border-t border-line pt-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs text-muted">Activity, last 7 days</p>
            <p className="mt-0.5 text-[13px]">
              <span className="tnum font-medium">{week.tasks}</span> <span className="text-muted">{week.tasks === 1 ? 'task' : 'tasks'} and</span>{' '}
              <span className="tnum font-medium">{week.habits}</span> <span className="text-muted">habit {week.habits === 1 ? 'check-in' : 'check-ins'} this week</span>
            </p>
          </div>
        </div>
        <ol className="mt-3 grid grid-cols-7 gap-2" aria-label="Actions completed per day">
          {days.map((d, i) => (
            <li key={d} className="flex flex-col items-center gap-1.5" aria-label={`${d}: ${counts[i]} ${counts[i] === 1 ? 'action' : 'actions'}`}>
              <div className="flex h-12 w-full items-end">
                <div
                  className="w-full rounded-[5px]"
                  style={{
                    height: `${Math.max(8, (counts[i] / max) * 100)}%`,
                    backgroundColor: i === days.length - 1 ? 'rgb(var(--accent))' : counts[i] ? 'rgb(var(--accent) / 0.4)' : '#243129',
                  }}
                />
              </div>
              <span className={`text-[11px] ${i === days.length - 1 ? 'font-semibold text-ink' : 'text-muted'}`}>{weekdayLetter(d)}</span>
            </li>
          ))}
        </ol>
      </div>
    </Card>
  )
}
