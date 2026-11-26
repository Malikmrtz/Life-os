import { useMemo, useState } from 'react'
import { CalendarDays, Check, Plus, Target, Trophy } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Card, EmptyState, PageHeader, Pill } from '../../components/ui/Card'
import { Checkbox } from '../../components/ui/Checkbox'
import { Segmented } from '../../components/ui/Fields'
import { ProgressBar } from '../../components/ui/Progress'
import { useStore } from '../../store/useStore'
import { ui } from '../../store/useUI'
import { CATEGORY_META } from '../../lib/meta'
import { goalProgress, isGoalOverdue, milestoneCounts } from '../../lib/goals'
import { dateOfTimestamp, dueLabel, formatDateShort } from '../../lib/dates'
import { formatMoney, plural } from '../../lib/format'
import { useToday } from '../../lib/useNow'
import type { Goal } from '../../types'

const PREVIEW_STEPS = 3

function GoalCard({ goal, today, currency }: { goal: Goal; today: string; currency: string }) {
  const cat = CATEGORY_META[goal.category]
  const progress = goalProgress(goal)
  const counts = milestoneCounts(goal)
  const overdue = isGoalOverdue(goal, today)
  const pending = goal.milestones.filter((m) => !m.done)
  const shownSteps = pending.slice(0, PREVIEW_STEPS)
  const stepsAllDone = goal.mode === 'steps' && counts.total > 0 && counts.done === counts.total

  return (
    <Card className="p-0">
      <button type="button" onClick={() => ui.openGoalDetail(goal.id)} className="block w-full rounded-card p-4 text-left sm:p-5" aria-label={`${goal.title}, ${progress}% complete, open details`}>
        <div className="flex items-center justify-between gap-3">
          <Pill color={cat.color}>
            <cat.Icon size={11} aria-hidden />
            {cat.label}
          </Pill>
          <span className={`inline-flex items-center gap-1 text-xs ${overdue ? 'font-medium text-danger' : 'text-muted'}`}>
            <CalendarDays size={12} aria-hidden />
            {goal.targetDate ? dueLabel(goal.targetDate, today) : 'No deadline'}
          </span>
        </div>
        <h2 className="mt-3 text-[17px] font-semibold leading-snug">{goal.title}</h2>
        {goal.description && <p className="mt-1 line-clamp-2 text-[13.5px] leading-relaxed text-muted">{goal.description}</p>}
        <div className="mt-4 flex items-center gap-3">
          <ProgressBar value={progress} color={cat.color} height={8} label={`${goal.title} progress`} />
          <span className="tnum w-11 shrink-0 text-right text-[15px] font-semibold">{progress}%</span>
        </div>
        <p className="tnum mt-2 text-xs text-muted">
          {goal.mode === 'amount'
            ? `${formatMoney(goal.currentAmount, currency)} of ${formatMoney(goal.targetAmount, currency)}`
            : counts.total > 0
              ? `${counts.done} of ${plural(counts.total, 'milestone')} done`
              : 'No milestones yet'}
        </p>
      </button>

      {(shownSteps.length > 0 || stepsAllDone) && (
        <div className="border-t border-line px-4 pb-3 pt-2 sm:px-5">
          {shownSteps.length > 0 && (
            <ul>
              {shownSteps.map((m) => (
                <li key={m.id} className="flex items-center gap-3 py-1.5">
                  <Checkbox
                    size={22}
                    color={cat.color}
                    checked={m.done}
                    label={`Mark "${m.title}" as done`}
                    onChange={() => useStore.getState().toggleMilestone(goal.id, m.id)}
                  />
                  <span className="min-w-0 flex-1 truncate pl-1.5 text-sm">{m.title}</span>
                </li>
              ))}
            </ul>
          )}
          {pending.length > PREVIEW_STEPS && (
            <button type="button" onClick={() => ui.openGoalDetail(goal.id)} className="mt-0.5 rounded-lg px-1 py-1.5 text-[13px] font-medium text-accent">
              {pending.length - PREVIEW_STEPS} more {pending.length - PREVIEW_STEPS === 1 ? 'step' : 'steps'}
            </button>
          )}
          {stepsAllDone && (
            <div className="flex items-center justify-between gap-3 py-1.5">
              <p className="text-[13px] text-muted">Every milestone is done.</p>
              <Button
                size="sm"
                variant="primary"
                icon={<Check size={15} aria-hidden />}
                onClick={() => {
                  useStore.getState().setGoalStatus(goal.id, 'completed')
                  ui.toast('Goal completed. Well done.', { tone: 'success' })
                }}
              >
                Mark complete
              </Button>
            </div>
          )}
        </div>
      )}
    </Card>
  )
}

export function GoalsPage() {
  const goals = useStore((s) => s.data.goals)
  const currency = useStore((s) => s.data.settings.currency)
  const today = useToday()
  const [tab, setTab] = useState<'active' | 'completed'>('active')

  const active = useMemo(
    () => goals.filter((g) => g.status === 'active').sort((a, b) => (a.targetDate ?? '9999').localeCompare(b.targetDate ?? '9999')),
    [goals],
  )
  const completed = useMemo(
    () => goals.filter((g) => g.status === 'completed').sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? '')),
    [goals],
  )

  return (
    <div>
      <PageHeader
        title="Goals"
        subtitle={goals.length === 0 ? 'Aim at something' : `${active.length} active, ${completed.length} completed`}
        action={
          <Button variant="primary" icon={<Plus size={18} aria-hidden />} onClick={() => ui.openGoal()}>
            New goal
          </Button>
        }
      />

      <div className="mb-4 max-w-sm">
        <Segmented
          label="Goal lists"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'active', label: 'Active', count: active.length },
            { value: 'completed', label: 'History', ariaLabel: 'Completed goals', count: completed.length },
          ]}
        />
      </div>

      {tab === 'active' ? (
        active.length === 0 ? (
          <Card>
            <EmptyState
              icon={<Target size={20} aria-hidden />}
              title="No active goals"
              message="A goal can be a number to reach or a list of steps to finish."
              action={
                <Button variant="primary" icon={<Plus size={18} aria-hidden />} onClick={() => ui.openGoal()}>
                  Add a goal
                </Button>
              }
            />
          </Card>
        ) : (
          <div className="grid grid-cols-1 items-start gap-3 md:grid-cols-2">
            {active.map((g) => (
              <GoalCard key={g.id} goal={g} today={today} currency={currency} />
            ))}
          </div>
        )
      ) : completed.length === 0 ? (
        <Card>
          <EmptyState icon={<Trophy size={20} aria-hidden />} title="Nothing completed yet" message="Finished goals are kept here as a record of what you achieved." />
        </Card>
      ) : (
        <Card className="p-1.5 sm:p-2">
          <ul className="divide-y divide-line/60">
            {completed.map((g) => {
              const cat = CATEGORY_META[g.category]
              return (
                <li key={g.id}>
                  <button type="button" onClick={() => ui.openGoalDetail(g.id)} className="flex w-full items-center gap-3.5 rounded-tile px-3 py-3.5 text-left hover:bg-elevated/60">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-[#0E1A13]" style={{ backgroundColor: cat.color }}>
                      <Check size={18} strokeWidth={3} aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-medium">{g.title}</span>
                      <span className="block text-xs text-muted">
                        {cat.label}, completed {g.completedAt ? formatDateShort(dateOfTimestamp(g.completedAt)) : ''}
                      </span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </Card>
      )}
    </div>
  )
}
