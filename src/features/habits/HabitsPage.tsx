import { useMemo, useState } from 'react'
import { ArchiveRestore, Check, ChevronLeft, ChevronRight, Flame, Plus, Sprout } from 'lucide-react'
import { Button, IconButton } from '../../components/ui/Button'
import { Card, EmptyState, PageHeader, SectionHeader } from '../../components/ui/Card'
import { ProgressBar, ProgressRing } from '../../components/ui/Progress'
import { Select } from '../../components/ui/Fields'
import { Heatmap } from '../../components/Heatmap'
import { useStore } from '../../store/useStore'
import { ui } from '../../store/useUI'
import { habitIcon } from '../../lib/meta'
import { completionSet, countInWeek, currentStreak, isDueToday, weeklyTarget } from '../../lib/streaks'
import { habitStats, overallHabitRate } from '../../lib/stats'
import { addDays, formatDateLong, formatDateShort, parseISODate, weekDays, weekdayLetter } from '../../lib/dates'
import { pct } from '../../lib/format'
import { tap } from '../../lib/haptics'
import { useToday } from '../../lib/useNow'
import type { Habit } from '../../types'

function HabitCard({ habit, days, today, weekStart, isCurrentWeek }: { habit: Habit; days: string[]; today: string; weekStart: 0 | 1; isCurrentWeek: boolean }) {
  const Icon = habitIcon(habit.icon)
  const set = completionSet(habit)
  const streak = currentStreak(habit, today, weekStart)
  const done = countInWeek(set, days[0])
  const target = habit.frequency === 'daily' ? 7 : weeklyTarget(habit)
  const unit = habit.frequency === 'daily' ? 'day' : 'week'

  return (
    <Card className="p-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => ui.openHabitDetail(habit.id)}
          className="flex min-w-0 flex-1 items-center gap-3 text-left"
          aria-label={`${habit.name}, open history and details`}
        >
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-accent/12 text-accent">
            <Icon size={20} aria-hidden />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[15px] font-semibold">{habit.name}</span>
            <span className="block text-xs text-muted">{habit.frequency === 'daily' ? 'Every day' : `${habit.targetPerWeek} days a week`}</span>
          </span>
        </button>
        <div
          className={`flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[13px] font-semibold ${streak > 0 ? 'bg-gold/15 text-gold' : 'bg-elevated text-muted'}`}
          aria-label={`Current streak: ${streak} ${unit}${streak === 1 ? '' : 's'}`}
        >
          <Flame size={14} aria-hidden />
          <span className="tnum">{streak}</span>
        </div>
      </div>

      <div className="mt-3.5 grid grid-cols-7 gap-1.5">
        {days.map((d) => {
          const isDone = set.has(d)
          const future = d > today
          const isToday = d === today
          return (
            <button
              key={d}
              type="button"
              aria-pressed={isDone}
              disabled={future}
              aria-label={`${habit.name}, ${formatDateLong(d)}: ${isDone ? 'done' : 'not done'}`}
              onClick={() => {
                if (useStore.getState().toggleHabitDay(habit.id, d) && !isDone) tap()
              }}
              className={`flex h-14 flex-col items-center justify-center gap-0.5 rounded-xl border text-center transition active:scale-95 ${
                isDone
                  ? 'border-transparent bg-accent text-[#0E1A13]'
                  : isToday
                    ? 'border-accent/60 bg-bg text-ink'
                    : 'border-line bg-bg text-muted hover:border-line-strong'
              } ${future ? 'opacity-35' : ''}`}
            >
              <span className={`text-[10px] font-medium ${isDone ? 'text-[#0E1A13]/70' : 'text-muted'}`} aria-hidden>
                {weekdayLetter(d)}
              </span>
              {isDone ? <Check size={17} strokeWidth={3} aria-hidden /> : <span className="tnum text-[14px] font-medium">{parseISODate(d).getDate()}</span>}
            </button>
          )
        })}
      </div>

      <div className="mt-3 flex items-center gap-3">
        <ProgressBar value={(Math.min(done, target) / target) * 100} height={5} label={`${habit.name} weekly progress`} />
        <p className="tnum shrink-0 text-xs text-muted">
          {done}/{target} {isCurrentWeek ? 'this week' : 'that week'}
        </p>
      </div>
    </Card>
  )
}

export function HabitsPage() {
  const habits = useStore((s) => s.data.habits)
  const weekStart = useStore((s) => s.data.settings.weekStart)
  const today = useToday()
  const [offset, setOffset] = useState(0) // weeks back from this week
  const [heatFor, setHeatFor] = useState<string>('all')

  const active = useMemo(() => habits.filter((h) => !h.archived), [habits])
  const archived = useMemo(() => habits.filter((h) => h.archived), [habits])

  const days = weekDays(addDays(today, offset * 7), weekStart)
  const weekLabel = offset === 0 ? 'This week' : offset === -1 ? 'Last week' : `${formatDateShort(days[0])} to ${formatDateShort(days[6])}`

  const due = active.filter((h) => isDueToday(h, today, weekStart))
  const doneToday = due.filter((h) => h.completions.includes(today)).length
  const stats = useMemo(() => habitStats(habits, today, weekStart, 30), [habits, today, weekStart])
  const rate = overallHabitRate(stats)
  const topStreak = stats.reduce<(typeof stats)[number] | null>((best, s) => (s.streak > (best?.streak ?? 0) ? s : best), null)

  const heat = useMemo(() => {
    const list = heatFor === 'all' ? active : active.filter((h) => h.id === heatFor)
    const perDay = new Map<string, number>()
    list.forEach((h) => h.completions.forEach((d) => perDay.set(d, (perDay.get(d) ?? 0) + 1)))
    return { total: list.length, perDay }
  }, [active, heatFor])

  if (habits.length === 0) {
    return (
      <div>
        <PageHeader title="Habits" subtitle="Small things, done often" />
        <Card>
          <EmptyState
            icon={<Sprout size={20} aria-hidden />}
            title="No habits yet"
            message="Track things like exercise, reading or drinking water, and watch your streaks grow."
            action={
              <Button variant="primary" icon={<Plus size={18} aria-hidden />} onClick={() => ui.openHabit()}>
                Add your first habit
              </Button>
            }
          />
        </Card>
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        title="Habits"
        subtitle={`${active.length} active${archived.length ? `, ${archived.length} archived` : ''}`}
        action={
          <Button variant="primary" icon={<Plus size={18} aria-hidden />} onClick={() => ui.openHabit()}>
            New habit
          </Button>
        }
      />

      {active.length > 0 && (
        <Card className="mb-4">
          <div className="flex items-center gap-5">
            <ProgressRing value={due.length ? (doneToday / due.length) * 100 : 0} size={88} stroke={8}>
              <span className="tnum text-xl font-semibold">
                {doneToday}/{due.length}
              </span>
            </ProgressRing>
            <dl className="grid min-w-0 flex-1 gap-3 text-sm">
              <div>
                <dt className="text-xs text-muted">Done today</dt>
                <dd className="font-medium">{due.length === 0 ? 'Nothing due' : doneToday === due.length ? 'All done' : `${due.length - doneToday} to go`}</dd>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <dt className="text-xs text-muted">Longest streak now</dt>
                  <dd className="truncate font-medium">
                    {topStreak ? (
                      <>
                        <span className="tnum">{topStreak.streak}</span> {topStreak.habit.frequency === 'daily' ? 'd' : 'wk'}, {topStreak.habit.name}
                      </>
                    ) : (
                      'None yet'
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Last 30 days</dt>
                  <dd className="tnum font-medium">{rate === null ? 'Not enough data' : pct(rate * 100)}</dd>
                </div>
              </div>
            </dl>
          </div>
        </Card>
      )}

      {active.length > 0 && (
        <>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-[15px] font-semibold">{weekLabel}</h2>
            <div className="flex items-center gap-1">
              {offset !== 0 && (
                <Button size="sm" variant="ghost" onClick={() => setOffset(0)}>
                  Today
                </Button>
              )}
              <IconButton label="Previous week" size="sm" onClick={() => setOffset((o) => o - 1)}>
                <ChevronLeft size={19} aria-hidden />
              </IconButton>
              <IconButton label="Next week" size="sm" disabled={offset >= 0} onClick={() => setOffset((o) => Math.min(0, o + 1))}>
                <ChevronRight size={19} aria-hidden />
              </IconButton>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {active.map((h) => (
              <HabitCard key={h.id} habit={h} days={days} today={today} weekStart={weekStart} isCurrentWeek={offset === 0} />
            ))}
          </div>

          <Card className="mt-5">
            <SectionHeader
              title="Consistency, last 12 weeks"
              subtitle={heatFor === 'all' ? 'Share of your habits completed each day' : 'Days this habit was completed'}
            />
            <div className="mb-4 max-w-xs">
              <Select aria-label="Habit shown in the grid" value={heatFor} onChange={(e) => setHeatFor(e.target.value)}>
                <option value="all">All habits</option>
                {active.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name}
                  </option>
                ))}
              </Select>
            </div>
            <Heatmap
              weeks={12}
              weekStart={weekStart}
              today={today}
              getValue={(d) => (heat.total ? (heat.perDay.get(d) ?? 0) / heat.total : 0)}
              getLabel={(d) => {
                const n = heat.perDay.get(d) ?? 0
                return heatFor === 'all' ? `${formatDateLong(d)}: ${n} of ${heat.total} habits` : `${formatDateLong(d)}: ${n ? 'done' : 'not done'}`
              }}
            />
          </Card>
        </>
      )}

      {archived.length > 0 && (
        <details className="surface mt-5 p-4 sm:p-5">
          <summary className="cursor-pointer select-none text-[15px] font-semibold">Archived ({archived.length})</summary>
          <p className="mt-1 text-[13px] text-muted">Archived habits keep their history but stay out of your daily list.</p>
          <ul className="mt-3 divide-y divide-line/60">
            {archived.map((h) => {
              const Icon = habitIcon(h.icon)
              return (
                <li key={h.id} className="flex items-center gap-3 py-2.5">
                  <button type="button" className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={() => ui.openHabitDetail(h.id)}>
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-elevated text-muted">
                      <Icon size={17} aria-hidden />
                    </span>
                    <span className="truncate text-sm">{h.name}</span>
                  </button>
                  <Button
                    size="sm"
                    icon={<ArchiveRestore size={15} aria-hidden />}
                    onClick={() => {
                      useStore.getState().archiveHabit(h.id, false)
                      ui.toast(`${h.name} restored`, { tone: 'success' })
                    }}
                  >
                    Restore
                  </Button>
                </li>
              )
            })}
          </ul>
        </details>
      )}
    </div>
  )
}
