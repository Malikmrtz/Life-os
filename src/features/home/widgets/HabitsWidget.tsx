import { useMemo } from 'react'
import { Flame, Plus, Sprout } from 'lucide-react'
import { Card, EmptyState, SectionHeader } from '../../../components/ui/Card'
import { Button } from '../../../components/ui/Button'
import { Checkbox } from '../../../components/ui/Checkbox'
import { useStore } from '../../../store/useStore'
import { ui } from '../../../store/useUI'
import { habitIcon } from '../../../lib/meta'
import { currentStreak, weekProgress } from '../../../lib/streaks'
import { weekDays } from '../../../lib/dates'
import { tap } from '../../../lib/haptics'
import { useToday } from '../../../lib/useNow'
import type { Habit } from '../../../types'

function HabitRow({ habit, today, weekStart }: { habit: Habit; today: string; weekStart: 0 | 1 }) {
  const Icon = habitIcon(habit.icon)
  const done = habit.completions.includes(today)
  const streak = currentStreak(habit, today, weekStart)
  const progress = weekProgress(habit, today, weekStart)
  const unit = habit.frequency === 'daily' ? 'day' : 'week'
  const days = weekDays(today, weekStart)
  const set = new Set(habit.completions)

  return (
    <li className="flex items-center gap-3 rounded-tile px-2 py-2.5 hover:bg-elevated/40">
      <button
        type="button"
        onClick={() => ui.openHabitDetail(habit.id)}
        className="flex min-w-0 flex-1 items-center gap-3 text-left"
        aria-label={`${habit.name}, open details`}
      >
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent/12 text-accent">
          <Icon size={19} aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-medium">{habit.name}</span>
          <span className="mt-0.5 flex items-center gap-2 text-xs text-muted">
            <span className={`inline-flex items-center gap-1 ${streak > 0 ? 'text-gold' : ''}`}>
              <Flame size={12} aria-hidden />
              {streak > 0 ? `${streak} ${unit}${streak === 1 ? '' : 's'}` : 'No streak yet'}
            </span>
            <span className="tnum">
              {progress.done}/{progress.target} this week
            </span>
          </span>
          <span className="mt-1.5 flex gap-1" aria-hidden>
            {days.map((d) => (
              <span
                key={d}
                className={`h-1.5 w-5 rounded-full ${
                  set.has(d) ? 'bg-accent' : d === today ? 'bg-line-strong' : d > today ? 'bg-elevated/50' : 'bg-elevated'
                }`}
              />
            ))}
          </span>
        </span>
      </button>
      <Checkbox
        size={28}
        checked={done}
        label={done ? `Undo ${habit.name} today` : `Mark ${habit.name} done today`}
        onChange={() => {
          if (useStore.getState().toggleHabitDay(habit.id, today) && !done) tap()
        }}
      />
    </li>
  )
}

export function HabitsWidget() {
  const habits = useStore((s) => s.data.habits)
  const weekStart = useStore((s) => s.data.settings.weekStart)
  const today = useToday()
  const active = useMemo(() => habits.filter((h) => !h.archived), [habits])
  const doneCount = active.filter((h) => h.completions.includes(today)).length

  return (
    <Card>
      <SectionHeader title="Habits" subtitle={active.length ? `${doneCount} of ${active.length} done today` : undefined} to="/habits" toLabel="All habits" />
      {active.length === 0 ? (
        <EmptyState
          compact
          icon={<Sprout size={20} aria-hidden />}
          title="No habits yet"
          message="Start with something small you can do every day."
          action={
            <Button size="sm" variant="primary" icon={<Plus size={16} aria-hidden />} onClick={() => ui.openHabit()}>
              Add habit
            </Button>
          }
        />
      ) : (
        <ul className="-mx-1">
          {active.slice(0, 6).map((h) => (
            <HabitRow key={h.id} habit={h} today={today} weekStart={weekStart} />
          ))}
        </ul>
      )}
    </Card>
  )
}
