import { useEffect, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { Sheet } from '../ui/Sheet'
import { Button, IconButton } from '../ui/Button'
import { Field, Segmented, TextInput } from '../ui/Fields'
import { useStore } from '../../store/useStore'
import { ui, useUI } from '../../store/useUI'
import { HABIT_ICONS } from '../../lib/meta'
import { validateHabit, type Errors } from '../../lib/validation'
import { useSubmitLock } from '../../lib/useSubmitLock'
import type { HabitFrequency } from '../../types'

const SUGGESTIONS: { name: string; icon: string }[] = [
  { name: 'Exercise', icon: 'exercise' },
  { name: 'Read', icon: 'read' },
  { name: 'Drink water', icon: 'water' },
  { name: 'Walk', icon: 'walk' },
  { name: 'Learn something', icon: 'learn' },
  { name: 'Wake up early', icon: 'wake' },
]

export function HabitSheet({ open, id }: { open: boolean; id?: string }) {
  const close = useUI((s) => s.closeSheet)
  const existing = useStore((s) => (id ? s.data.habits.find((h) => h.id === id) : undefined))
  const { submitting, run } = useSubmitLock()

  const [name, setName] = useState(existing?.name ?? '')
  const [icon, setIcon] = useState(existing?.icon ?? 'target')
  const [frequency, setFrequency] = useState<HabitFrequency>(existing?.frequency ?? 'daily')
  const [target, setTarget] = useState(existing?.frequency === 'weekly' ? existing.targetPerWeek : 3)
  const [errors, setErrors] = useState<Errors>({})
  const isEdit = !!id

  useEffect(() => {
    if (open && id && !existing) close()
  }, [open, id, existing, close])

  const submit = () =>
    run(() => {
      const e = validateHabit({ name, frequency, targetPerWeek: target })
      setErrors(e)
      if (Object.keys(e).length) return false
      const input = { name, icon, frequency, targetPerWeek: frequency === 'daily' ? 7 : target }
      const store = useStore.getState()
      if (isEdit && id) {
        store.updateHabit(id, input)
        ui.toast('Habit updated', { tone: 'success' })
      } else {
        store.addHabit(input)
        ui.toast('Habit added', { tone: 'success' })
      }
      close()
    })

  const remove = () => {
    if (!existing) return
    ui.confirm({
      title: 'Delete this habit?',
      message: `"${existing.name}" and its ${existing.completions.length} check-ins will be deleted for good. To keep the history, archive it instead.`,
      confirmLabel: 'Delete habit',
      tone: 'danger',
      onConfirm: () => {
        useStore.getState().deleteHabit(existing.id)
        // Close both this form and any detail sheet underneath it.
        useUI.setState({ sheet: null, stack: [] })
        ui.toast('Habit deleted', { tone: 'info' })
      },
    })
  }

  return (
    <Sheet
      open={open}
      onClose={close}
      title={isEdit ? 'Edit habit' : 'New habit'}
      actions={
        isEdit ? (
          <IconButton label="Delete habit" size="sm" onClick={remove} className="hover:!text-danger">
            <Trash2 size={18} aria-hidden />
          </IconButton>
        ) : undefined
      }
      footer={
        <Button variant="primary" size="lg" full loading={submitting} onClick={submit}>
          {isEdit ? 'Save changes' : 'Add habit'}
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
        <Field label="Name" error={errors.name}>
          <TextInput
            data-autofocus={!isEdit ? '' : undefined}
            value={name}
            maxLength={80}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Read 20 pages"
            autoComplete="off"
          />
        </Field>

        {!isEdit && (
          <div className="-mt-1 flex flex-wrap gap-2">
            {SUGGESTIONS.map((s) => (
              <button
                key={s.name}
                type="button"
                onClick={() => {
                  setName(s.name)
                  setIcon(s.icon)
                }}
                className="h-8 rounded-full border border-line bg-bg px-3 text-xs font-medium text-muted transition hover:border-line-strong hover:text-ink"
              >
                {s.name}
              </button>
            ))}
          </div>
        )}

        <div>
          <span className="label">Icon</span>
          <div role="radiogroup" aria-label="Icon" className="grid grid-cols-5 gap-2 sm:grid-cols-8">
            {Object.entries(HABIT_ICONS).map(([key, { label, Icon }]) => (
              <button
                key={key}
                type="button"
                role="radio"
                aria-checked={icon === key}
                aria-label={label}
                title={label}
                onClick={() => setIcon(key)}
                className={`grid h-11 place-items-center rounded-xl border transition ${
                  icon === key ? 'border-accent/60 bg-accent/15 text-accent' : 'border-line bg-bg text-muted hover:text-ink'
                }`}
              >
                <Icon size={20} aria-hidden />
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="label">How often</span>
          <Segmented
            label="Frequency"
            value={frequency}
            onChange={setFrequency}
            options={[
              { value: 'daily', label: 'Every day' },
              { value: 'weekly', label: 'Some days each week' },
            ]}
          />
        </div>

        {frequency === 'weekly' && (
          <Field
            label="Days per week"
            error={errors.targetPerWeek}
            hint="A week counts toward your streak when you reach this many days."
          >
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-pressed={target === n}
                  onClick={() => setTarget(n)}
                  className={`tnum h-11 flex-1 rounded-xl border text-sm font-semibold transition ${
                    target === n ? 'border-accent/60 bg-accent/15 text-accent' : 'border-line bg-bg text-muted hover:text-ink'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </Field>
        )}
        <button type="submit" className="hidden" aria-hidden tabIndex={-1} />
      </form>
    </Sheet>
  )
}
