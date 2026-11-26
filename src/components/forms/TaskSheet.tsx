import { useEffect, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { Sheet } from '../ui/Sheet'
import { Button, IconButton } from '../ui/Button'
import { ChipGroup, Field, Segmented, TextArea, TextInput } from '../ui/Fields'
import { Checkbox } from '../ui/Checkbox'
import { useStore } from '../../store/useStore'
import { ui, useUI, type SheetState } from '../../store/useUI'
import { CATEGORY_META, PRIORITY_META } from '../../lib/meta'
import { CATEGORIES, PRIORITIES, type Category, type Priority } from '../../types'
import { validateTask, type Errors } from '../../lib/validation'
import { addDays } from '../../lib/dates'
import { useToday } from '../../lib/useNow'
import { useSubmitLock } from '../../lib/useSubmitLock'

type Props = { open: boolean } & Pick<Extract<SheetState, { kind: 'task' }>, 'id' | 'defaults'>

export function TaskSheet({ open, id, defaults }: Props) {
  const close = useUI((s) => s.closeSheet)
  const existing = useStore((s) => (id ? s.data.tasks.find((t) => t.id === id) : undefined))
  const today = useToday()
  const { submitting, run } = useSubmitLock()

  const [title, setTitle] = useState(existing?.title ?? defaults?.title ?? '')
  const [description, setDescription] = useState(existing?.description ?? '')
  const [priority, setPriority] = useState<Priority>(existing?.priority ?? defaults?.priority ?? 'medium')
  const [category, setCategory] = useState<Category>(existing?.category ?? defaults?.category ?? 'personal')
  const [dueDate, setDueDate] = useState<string>(existing ? (existing.dueDate ?? '') : (defaults?.dueDate ?? today))
  const [dueTime, setDueTime] = useState<string>(existing?.dueTime ?? defaults?.dueTime ?? '')
  const [errors, setErrors] = useState<Errors>({})

  // The task may have been deleted elsewhere while this sheet was open.
  useEffect(() => {
    if (open && id && !existing) close()
  }, [open, id, existing, close])

  const isEdit = !!id

  const submit = () =>
    run(() => {
      const values = { title, description, dueDate: dueDate || null, dueTime: dueDate && dueTime ? dueTime : null }
      const e = validateTask(values)
      setErrors(e)
      if (Object.keys(e).length) return false
      const input = { ...values, priority, category }
      const store = useStore.getState()
      if (isEdit && id) {
        store.updateTask(id, input)
        ui.toast('Task updated', { tone: 'success' })
      } else {
        store.addTask(input)
        ui.toast('Task added', { tone: 'success' })
      }
      close()
    })

  const remove = () => {
    if (!existing) return
    ui.confirm({
      title: 'Delete this task?',
      message: `"${existing.title}" will be removed permanently.`,
      confirmLabel: 'Delete task',
      tone: 'danger',
      onConfirm: () => {
        useStore.getState().deleteTask(existing.id)
        close()
        ui.toast('Task deleted', { tone: 'info' })
      },
    })
  }

  const quickDates = [
    { label: 'Today', value: today },
    { label: 'Tomorrow', value: addDays(today, 1) },
    { label: 'Next week', value: addDays(today, 7) },
  ]

  return (
    <Sheet
      open={open}
      onClose={close}
      title={isEdit ? 'Edit task' : 'New task'}
      actions={
        isEdit ? (
          <IconButton label="Delete task" size="sm" onClick={remove} className="hover:!text-danger">
            <Trash2 size={18} aria-hidden />
          </IconButton>
        ) : undefined
      }
      footer={
        <Button variant="primary" size="lg" full loading={submitting} onClick={submit}>
          {isEdit ? 'Save changes' : 'Add task'}
        </Button>
      }
    >
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
        noValidate
      >
        {isEdit && existing && (
          <div className="flex items-center gap-3 rounded-tile border border-line bg-bg px-3.5 py-2.5">
            <Checkbox
              checked={existing.completed}
              onChange={() => useStore.getState().toggleTask(existing.id)}
              label={existing.completed ? 'Mark as not done' : 'Mark as done'}
            />
            <span className="text-sm text-ink">{existing.completed ? 'Completed' : 'Mark as done'}</span>
          </div>
        )}

        <Field label="Title" error={errors.title}>
          <TextInput
            data-autofocus={!isEdit ? '' : undefined}
            value={title}
            maxLength={200}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="What needs doing?"
            autoComplete="off"
            enterKeyHint="done"
          />
        </Field>

        <Field label="Description" error={errors.description}>
          <TextArea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Add details (optional)" rows={3} />
        </Field>

        <div>
          <span className="label">Priority</span>
          <Segmented
            label="Priority"
            value={priority}
            onChange={setPriority}
            options={PRIORITIES.map((p) => ({
              value: p,
              label: (
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: PRIORITY_META[p].color }} />
                  {PRIORITY_META[p].label}
                </span>
              ),
            }))}
          />
        </div>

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

        <div>
          <span className="label">Due</span>
          <div className="mb-2.5 flex flex-wrap gap-2">
            {quickDates.map((q) => (
              <button
                key={q.label}
                type="button"
                onClick={() => setDueDate(q.value)}
                className={`h-9 rounded-full border px-3.5 text-[13px] font-medium transition ${
                  dueDate === q.value ? 'border-accent/60 bg-accent/15 text-accent' : 'border-line bg-bg text-muted hover:text-ink'
                }`}
              >
                {q.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setDueDate('')
                setDueTime('')
              }}
              className={`h-9 rounded-full border px-3.5 text-[13px] font-medium transition ${
                !dueDate ? 'border-accent/60 bg-accent/15 text-accent' : 'border-line bg-bg text-muted hover:text-ink'
              }`}
            >
              No date
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Date" error={errors.dueDate}>
              <TextInput type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </Field>
            <Field label="Time" error={errors.dueTime}>
              <TextInput type="time" value={dueTime} disabled={!dueDate} onChange={(e) => setDueTime(e.target.value)} />
            </Field>
          </div>
        </div>
        <button type="submit" className="hidden" aria-hidden tabIndex={-1} />
      </form>
    </Sheet>
  )
}
