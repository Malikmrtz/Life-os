import { useEffect, useMemo, useState } from 'react'
import { Archive, ArchiveRestore, ChevronLeft, ChevronRight, Pencil } from 'lucide-react'
import { Sheet } from '../ui/Sheet'
import { Button, IconButton } from '../ui/Button'
import { DayNumber, MonthGrid } from '../MonthGrid'
import { useStore } from '../../store/useStore'
import { ui, useUI } from '../../store/useUI'
import { habitIcon } from '../../lib/meta'
import { addMonths, formatDateLong, formatMonthYear, startOfMonth } from '../../lib/dates'
import { bestStreak, completionRate, currentStreak, weekProgress } from '../../lib/streaks'
import { pct } from '../../lib/format'
import { useToday } from '../../lib/useNow'

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-tile border border-line bg-bg px-3.5 py-3">
      <p className="text-xs text-muted">{label}</p>
      <p className="tnum mt-1 text-xl font-semibold text-ink">{value}</p>
      {sub && <p className="mt-0.5 text-[11px] text-muted">{sub}</p>}
    </div>
  )
}

export function HabitDetailSheet({ open, id }: { open: boolean; id: string }) {
  const close = useUI((s) => s.closeSheet)
  const habit = useStore((s) => s.data.habits.find((h) => h.id === id))
  const weekStart = useStore((s) => s.data.settings.weekStart)
  const today = useToday()
  const [month, setMonth] = useState(startOfMonth(today))

  useEffect(() => {
    if (open && !habit) close()
  }, [open, habit, close])

  const stats = useMemo(() => {
    if (!habit) return null
    return {
      streak: currentStreak(habit, today, weekStart),
      best: bestStreak(habit, weekStart),
      rate: completionRate(habit, today, weekStart, 30),
      week: weekProgress(habit, today, weekStart),
    }
  }, [habit, today, weekStart])

  if (!habit || !stats) return null
  const Icon = habitIcon(habit.icon)
  const unit = habit.frequency === 'daily' ? 'day' : 'week'
  const set = new Set(habit.completions)

  return (
    <Sheet
      open={open}
      onClose={close}
      size="lg"
      title={habit.name}
      description={habit.frequency === 'daily' ? 'Every day' : `${habit.targetPerWeek} days a week`}
      actions={
        <IconButton label="Edit habit" size="sm" onClick={() => ui.openHabit(habit.id)}>
          <Pencil size={18} aria-hidden />
        </IconButton>
      }
      footer={
        <Button
          full
          icon={habit.archived ? <ArchiveRestore size={17} aria-hidden /> : <Archive size={17} aria-hidden />}
          onClick={() => {
            const next = !habit.archived
            useStore.getState().archiveHabit(habit.id, next)
            ui.toast(next ? 'Habit archived. Its history is kept.' : 'Habit restored', { tone: 'info' })
            if (next) close()
          }}
        >
          {habit.archived ? 'Restore habit' : 'Archive habit'}
        </Button>
      }
    >
      <div className="mb-4 flex items-center gap-3">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-accent/15 text-accent">
          <Icon size={24} aria-hidden />
        </span>
        <p className="text-sm text-muted">
          {habit.frequency === 'weekly'
            ? `${stats.week.done} of ${stats.week.target} days done this week`
            : `${stats.week.done} of 7 days done this week`}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <Stat label="Current streak" value={`${stats.streak} ${unit}${stats.streak === 1 ? '' : 's'}`} />
        <Stat label="Best streak" value={`${stats.best} ${unit}${stats.best === 1 ? '' : 's'}`} />
        <Stat
          label="Last 30 days"
          value={stats.rate.rate === null ? 'No data yet' : pct(stats.rate.rate * 100)}
          sub={stats.rate.rate === null ? undefined : `${stats.rate.done} of ${stats.rate.expected} ${habit.frequency === 'daily' ? 'days' : 'check-ins'}`}
        />
        <Stat label="Total check-ins" value={String(habit.completions.length)} />
      </div>

      <div className="mt-5">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-sm font-semibold">{formatMonthYear(month)}</h3>
          <div className="-mr-2 flex">
            <IconButton label="Previous month" size="sm" onClick={() => setMonth(addMonths(month, -1))}>
              <ChevronLeft size={18} aria-hidden />
            </IconButton>
            <IconButton label="Next month" size="sm" onClick={() => setMonth(addMonths(month, 1))} disabled={month >= startOfMonth(today)}>
              <ChevronRight size={18} aria-hidden />
            </IconButton>
          </div>
        </div>
        <MonthGrid
          dense
          month={month}
          weekStart={weekStart}
          today={today}
          isDisabled={(d) => d > today}
          labelFor={(d) => `${formatDateLong(d)}${set.has(d) ? ', done' : ', not done'}`}
          onSelect={(d) => useStore.getState().toggleHabitDay(habit.id, d)}
          renderCell={(d, info) =>
            set.has(d) ? (
              <span className="tnum grid h-8 w-8 place-items-center rounded-full bg-accent text-[13px] font-semibold text-[#0E1A13]">{Number(d.slice(8))}</span>
            ) : (
              <DayNumber day={d} isToday={info.isToday} />
            )
          }
        />
        <p className="mt-2 text-xs text-muted">Tap a day to mark it done or undo it.</p>
      </div>
    </Sheet>
  )
}
