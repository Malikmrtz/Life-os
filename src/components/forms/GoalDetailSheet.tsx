import { useEffect, useState } from 'react'
import { CheckCircle2, Pencil, Plus, RotateCcw, X } from 'lucide-react'
import { Sheet } from '../ui/Sheet'
import { Button, IconButton } from '../ui/Button'
import { Pill } from '../ui/Card'
import { Checkbox } from '../ui/Checkbox'
import { TextInput } from '../ui/Fields'
import { ProgressBar, ProgressRing } from '../ui/Progress'
import { useStore } from '../../store/useStore'
import { ui, useUI } from '../../store/useUI'
import { CATEGORY_META } from '../../lib/meta'
import { dueLabel, formatDateLong } from '../../lib/dates'
import { formatMoney } from '../../lib/format'
import { goalProgress, isGoalOverdue, milestoneCounts } from '../../lib/goals'
import { useToday } from '../../lib/useNow'

export function GoalDetailSheet({ open, id }: { open: boolean; id: string }) {
  const close = useUI((s) => s.closeSheet)
  const goal = useStore((s) => s.data.goals.find((g) => g.id === id))
  const currency = useStore((s) => s.data.settings.currency)
  const today = useToday()
  const [newStep, setNewStep] = useState('')
  const [amount, setAmount] = useState('')
  const [amountError, setAmountError] = useState('')

  useEffect(() => {
    if (open && !goal) close()
  }, [open, goal, close])

  useEffect(() => {
    if (goal) setAmount(String(goal.currentAmount))
  }, [goal?.currentAmount]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!goal) return null
  const progress = goalProgress(goal)
  const cat = CATEGORY_META[goal.category]
  const counts = milestoneCounts(goal)
  const completed = goal.status === 'completed'
  const overdue = isGoalOverdue(goal, today)
  const allStepsDone = counts.total > 0 && counts.done === counts.total
  const store = useStore.getState

  const addStep = () => {
    if (!newStep.trim()) return
    store().addMilestone(goal.id, newStep)
    setNewStep('')
  }

  const saveAmount = () => {
    const n = Number(amount)
    if (amount.trim() === '' || !Number.isFinite(n) || n < 0) {
      setAmountError('Enter an amount of 0 or more.')
      return
    }
    setAmountError('')
    store().setGoalAmount(goal.id, n)
    ui.toast('Amount updated', { tone: 'success' })
  }

  return (
    <Sheet
      open={open}
      onClose={close}
      size="lg"
      title={goal.title}
      actions={
        <IconButton label="Edit goal" size="sm" onClick={() => ui.openGoal(goal.id)}>
          <Pencil size={18} aria-hidden />
        </IconButton>
      }
      footer={
        completed ? (
          <Button
            full
            icon={<RotateCcw size={17} aria-hidden />}
            onClick={() => {
              store().setGoalStatus(goal.id, 'active')
              ui.toast('Goal reopened', { tone: 'info' })
            }}
          >
            Reopen goal
          </Button>
        ) : (
          <Button
            variant={allStepsDone || progress >= 100 ? 'primary' : 'secondary'}
            size="lg"
            full
            icon={<CheckCircle2 size={18} aria-hidden />}
            onClick={() => {
              store().setGoalStatus(goal.id, 'completed')
              ui.toast('Goal completed. Well done.', { tone: 'success' })
              close()
            }}
          >
            Mark as completed
          </Button>
        )
      }
    >
      <div className="flex items-center gap-4">
        <ProgressRing value={progress} size={84} stroke={8} color={cat.color}>
          <span className="tnum text-lg font-semibold">{progress}%</span>
        </ProgressRing>
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Pill color={cat.color}>
              <cat.Icon size={11} aria-hidden />
              {cat.label}
            </Pill>
            {completed && <Pill color="#A3E6B2">Completed</Pill>}
          </div>
          {goal.targetDate && !completed && (
            <p className={`text-sm ${overdue ? 'font-medium text-danger' : 'text-muted'}`}>
              {formatDateLong(goal.targetDate)} · {dueLabel(goal.targetDate, today).replace('Due ', '')}
            </p>
          )}
          {completed && goal.completedAt && <p className="text-sm text-muted">Finished {formatDateLong(goal.completedAt.slice(0, 10))}</p>}
        </div>
      </div>

      {goal.description && <p className="mt-4 text-sm leading-relaxed text-muted">{goal.description}</p>}

      {goal.mode === 'amount' && !completed && (
        <section className="mt-5 rounded-tile border border-line bg-bg p-3.5">
          <div className="mb-2 flex items-baseline justify-between">
            <span className="text-sm font-medium">Amount</span>
            <span className="tnum text-sm text-muted">
              {formatMoney(goal.currentAmount, currency)} of {formatMoney(goal.targetAmount, currency)}
            </span>
          </div>
          <div className="flex gap-2">
            <TextInput
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              aria-label={`Amount so far in ${currency}`}
              aria-invalid={!!amountError}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && saveAmount()}
            />
            <Button onClick={saveAmount}>Update</Button>
          </div>
          {amountError && (
            <p role="alert" className="mt-1.5 text-[13px] text-danger">
              {amountError}
            </p>
          )}
        </section>
      )}

      {goal.mode === 'percent' && !completed && (
        <section className="mt-5 rounded-tile border border-line bg-bg p-3.5">
          <div className="mb-3 flex items-baseline justify-between">
            <label htmlFor="goal-percent" className="text-sm font-medium">
              Progress
            </label>
            <span className="tnum text-sm text-muted">{goal.percent}%</span>
          </div>
          <input
            id="goal-percent"
            type="range"
            min={0}
            max={100}
            step={1}
            value={goal.percent}
            onChange={(e) => store().setGoalPercent(goal.id, Number(e.target.value))}
            className="h-2 w-full cursor-pointer accent-[rgb(var(--accent))]"
          />
        </section>
      )}

      <section className="mt-5">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-sm font-semibold">Steps</h3>
          {counts.total > 0 && (
            <span className="tnum text-xs text-muted">
              {counts.done} of {counts.total} done
            </span>
          )}
        </div>
        {counts.total > 0 && (
          <div className="mb-2">
            <ProgressBar value={(counts.done / counts.total) * 100} color={cat.color} label="Steps completed" />
          </div>
        )}
        <ul>
          {goal.milestones.map((m) => (
            <li key={m.id} className="flex items-center gap-3 rounded-xl px-1 py-2">
              <Checkbox
                checked={m.done}
                color={cat.color}
                size={22}
                label={m.done ? `Mark "${m.title}" as not done` : `Mark "${m.title}" as done`}
                onChange={() => store().toggleMilestone(goal.id, m.id)}
              />
              <span className={`min-w-0 flex-1 pl-1 text-[15px] ${m.done ? 'text-muted line-through' : 'text-ink'}`}>{m.title}</span>
              <IconButton
                label={`Remove step "${m.title}"`}
                size="sm"
                onClick={() => {
                  ui.confirm({
                    title: 'Remove this step?',
                    message: `"${m.title}" will be removed from the goal.`,
                    confirmLabel: 'Remove step',
                    tone: 'danger',
                    onConfirm: () => store().removeMilestone(goal.id, m.id),
                  })
                }}
              >
                <X size={16} aria-hidden />
              </IconButton>
            </li>
          ))}
        </ul>
        {counts.total === 0 && <p className="mb-2 text-[13px] text-muted">Break this goal into smaller steps to see it move forward.</p>}
        {!completed && (
          <form
            className="mt-2 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              addStep()
            }}
          >
            <TextInput aria-label="New step" value={newStep} maxLength={200} onChange={(e) => setNewStep(e.target.value)} placeholder="Add a step" autoComplete="off" enterKeyHint="done" />
            <Button type="submit" aria-label="Add step" disabled={!newStep.trim()} icon={<Plus size={18} aria-hidden />} />
          </form>
        )}
      </section>
    </Sheet>
  )
}
