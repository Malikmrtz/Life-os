import { useEffect, useState } from 'react'
import { Plus, Trash2, X } from 'lucide-react'
import { Sheet } from '../ui/Sheet'
import { Button, IconButton } from '../ui/Button'
import { ChipGroup, Field, Segmented, TextArea, TextInput } from '../ui/Fields'
import { useStore } from '../../store/useStore'
import { ui, useUI } from '../../store/useUI'
import { CATEGORY_META } from '../../lib/meta'
import { CATEGORIES, type Category, type GoalMode } from '../../types'
import { validateGoal, type Errors } from '../../lib/validation'
import { uid } from '../../lib/ids'
import { useSubmitLock } from '../../lib/useSubmitLock'

interface DraftStep {
  id: string
  title: string
  done: boolean
}

export function GoalSheet({ open, id }: { open: boolean; id?: string }) {
  const close = useUI((s) => s.closeSheet)
  const existing = useStore((s) => (id ? s.data.goals.find((g) => g.id === id) : undefined))
  const currency = useStore((s) => s.data.settings.currency)
  const { submitting, run } = useSubmitLock()

  const [title, setTitle] = useState(existing?.title ?? '')
  const [description, setDescription] = useState(existing?.description ?? '')
  const [category, setCategory] = useState<Category>(existing?.category ?? 'personal')
  const [targetDate, setTargetDate] = useState(existing?.targetDate ?? '')
  const [mode, setMode] = useState<GoalMode>(existing?.mode ?? 'steps')
  const [percent, setPercent] = useState(String(existing?.percent ?? 0))
  const [targetAmount, setTargetAmount] = useState(existing && existing.targetAmount ? String(existing.targetAmount) : '')
  const [currentAmount, setCurrentAmount] = useState(existing ? String(existing.currentAmount) : '0')
  const [steps, setSteps] = useState<DraftStep[]>(existing?.milestones.map((m) => ({ ...m })) ?? [])
  const [errors, setErrors] = useState<Errors>({})
  const isEdit = !!id

  useEffect(() => {
    if (open && id && !existing) close()
  }, [open, id, existing, close])

  const submit = () =>
    run(() => {
      const values = {
        title,
        description,
        targetDate: targetDate || null,
        mode,
        percent: Number(percent),
        targetAmount: Number(targetAmount),
        currentAmount: Number(currentAmount),
        milestones: steps,
      }
      const e = validateGoal({ ...values, percent: percent === '' ? NaN : values.percent, targetAmount: targetAmount === '' ? NaN : values.targetAmount, currentAmount: currentAmount === '' ? 0 : values.currentAmount })
      setErrors(e)
      if (Object.keys(e).length) return false
      const input = {
        ...values,
        category,
        percent: mode === 'percent' ? values.percent : (existing?.percent ?? 0),
        targetAmount: mode === 'amount' ? values.targetAmount : (existing?.targetAmount ?? 0),
        currentAmount: mode === 'amount' ? values.currentAmount : (existing?.currentAmount ?? 0),
      }
      const store = useStore.getState()
      if (isEdit && id) {
        store.updateGoal(id, input)
        ui.toast('Goal updated', { tone: 'success' })
      } else {
        store.addGoal(input)
        ui.toast('Goal added', { tone: 'success' })
      }
      close()
    })

  const remove = () => {
    if (!existing) return
    ui.confirm({
      title: 'Delete this goal?',
      message: `"${existing.title}" and its steps will be deleted for good.`,
      confirmLabel: 'Delete goal',
      tone: 'danger',
      onConfirm: () => {
        useStore.getState().deleteGoal(existing.id)
        useUI.setState({ sheet: null, stack: [] })
        ui.toast('Goal deleted', { tone: 'info' })
      },
    })
  }

  const updateStep = (stepId: string, patch: Partial<DraftStep>) => setSteps((s) => s.map((x) => (x.id === stepId ? { ...x, ...patch } : x)))

  return (
    <Sheet
      open={open}
      onClose={close}
      size="lg"
      title={isEdit ? 'Edit goal' : 'New goal'}
      actions={
        isEdit ? (
          <IconButton label="Delete goal" size="sm" onClick={remove} className="hover:!text-danger">
            <Trash2 size={18} aria-hidden />
          </IconButton>
        ) : undefined
      }
      footer={
        <Button variant="primary" size="lg" full loading={submitting} onClick={submit}>
          {isEdit ? 'Save changes' : 'Add goal'}
        </Button>
      }
    >
      <form
        className="space-y-4"
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <Field label="Title" error={errors.title}>
          <TextInput
            data-autofocus={!isEdit ? '' : undefined}
            value={title}
            maxLength={200}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="What do you want to achieve?"
            autoComplete="off"
          />
        </Field>

        <Field label="Description" error={errors.description}>
          <TextArea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Why does it matter? (optional)" rows={2} />
        </Field>

        <div>
          <span className="label">Category</span>
          <ChipGroup
            label="Category"
            value={category}
            onChange={setCategory}
            options={CATEGORIES.map((c) => {
              const { Icon, label, color } = CATEGORY_META[c]
              return {
                value: c,
                color,
                label: (
                  <>
                    <Icon size={14} aria-hidden />
                    {label}
                  </>
                ),
              }
            })}
          />
        </div>

        <Field label="Target date" error={errors.targetDate} hint="Optional. Leave empty for an open-ended goal.">
          <TextInput type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />
        </Field>

        <div>
          <span className="label">Track progress by</span>
          <Segmented
            label="Progress tracking"
            value={mode}
            onChange={setMode}
            options={[
              { value: 'steps', label: 'Steps' },
              { value: 'percent', label: 'Percent' },
              { value: 'amount', label: 'Amount' },
            ]}
          />
          <p className="mt-2 text-xs text-muted">
            {mode === 'steps' && 'Progress is the share of steps you have completed.'}
            {mode === 'percent' && 'You set the percentage yourself and update it as you go.'}
            {mode === 'amount' && `Progress is the amount saved or reached compared to the target, in ${currency}.`}
          </p>
        </div>

        {mode === 'percent' && (
          <Field label="Progress (%)" error={errors.percent}>
            <TextInput type="number" inputMode="numeric" min={0} max={100} value={percent} onChange={(e) => setPercent(e.target.value)} />
          </Field>
        )}

        {mode === 'amount' && (
          <div className="grid grid-cols-2 gap-3">
            <Field label={`Target (${currency})`} error={errors.targetAmount}>
              <TextInput type="number" inputMode="decimal" min={0} step="any" value={targetAmount} onChange={(e) => setTargetAmount(e.target.value)} placeholder="3000" />
            </Field>
            <Field label={`So far (${currency})`} error={errors.currentAmount}>
              <TextInput type="number" inputMode="decimal" min={0} step="any" value={currentAmount} onChange={(e) => setCurrentAmount(e.target.value)} />
            </Field>
          </div>
        )}

        <div>
          <span className="label">{mode === 'steps' ? 'Steps' : 'Steps (optional checklist)'}</span>
          <ul className="space-y-2">
            {steps.map((s, i) => (
              <li key={s.id} className="flex items-center gap-2">
                <TextInput
                  aria-label={`Step ${i + 1}`}
                  value={s.title}
                  maxLength={200}
                  onChange={(e) => updateStep(s.id, { title: e.target.value })}
                  placeholder={`Step ${i + 1}`}
                  autoComplete="off"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      setSteps((cur) => [...cur.slice(0, i + 1), { id: uid(), title: '', done: false }, ...cur.slice(i + 1)])
                    }
                  }}
                />
                <IconButton label={`Remove step ${i + 1}`} size="sm" onClick={() => setSteps((cur) => cur.filter((x) => x.id !== s.id))}>
                  <X size={17} aria-hidden />
                </IconButton>
              </li>
            ))}
          </ul>
          {errors.milestones && (
            <p role="alert" className="mt-1.5 text-[13px] text-danger">
              {errors.milestones}
            </p>
          )}
          <Button size="sm" className="mt-2.5" icon={<Plus size={16} aria-hidden />} onClick={() => setSteps((cur) => [...cur, { id: uid(), title: '', done: false }])}>
            Add step
          </Button>
        </div>
        <button type="submit" className="hidden" aria-hidden tabIndex={-1} />
      </form>
    </Sheet>
  )
}
