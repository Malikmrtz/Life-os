import { useEffect, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { Sheet } from '../ui/Sheet'
import { Button, IconButton } from '../ui/Button'
import { Field, TextArea, TextInput, Toggle } from '../ui/Fields'
import { useStore } from '../../store/useStore'
import { ui, useUI } from '../../store/useUI'
import { validateEvent, type Errors } from '../../lib/validation'
import { minutesSinceMidnight, pad } from '../../lib/dates'
import { useToday } from '../../lib/useNow'
import { useSubmitLock } from '../../lib/useSubmitLock'

function plusHour(t: string): string {
  const m = Math.min(minutesSinceMidnight(t) + 60, 23 * 60 + 59)
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`
}

export function EventSheet({ open, id, date }: { open: boolean; id?: string; date?: string }) {
  const close = useUI((s) => s.closeSheet)
  const existing = useStore((s) => (id ? s.data.events.find((e) => e.id === id) : undefined))
  const today = useToday()
  const { submitting, run } = useSubmitLock()

  const [title, setTitle] = useState(existing?.title ?? '')
  const [eventDate, setEventDate] = useState(existing?.date ?? date ?? today)
  const [allDay, setAllDay] = useState(existing?.allDay ?? false)
  const [startTime, setStartTime] = useState(existing?.startTime ?? '09:00')
  const [endTime, setEndTime] = useState(existing?.endTime ?? '10:00')
  const [location, setLocation] = useState(existing?.location ?? '')
  const [description, setDescription] = useState(existing?.description ?? '')
  const [errors, setErrors] = useState<Errors>({})
  const isEdit = !!id

  useEffect(() => {
    if (open && id && !existing) close()
  }, [open, id, existing, close])

  // Moving the start past the end pushes the end an hour after the new start.
  const changeStart = (v: string) => {
    setStartTime(v)
    if (v && (!endTime || endTime <= v)) setEndTime(plusHour(v))
  }

  const submit = () =>
    run(() => {
      const values = { title, date: eventDate, allDay, startTime, endTime }
      const e = validateEvent(values)
      setErrors(e)
      if (Object.keys(e).length) return false
      const input = { ...values, startTime: allDay ? '00:00' : startTime, endTime: allDay ? '23:59' : endTime, location, description }
      const store = useStore.getState()
      if (isEdit && id) {
        store.updateEvent(id, input)
        ui.toast('Event updated', { tone: 'success' })
      } else {
        store.addEvent(input)
        ui.toast('Event added', { tone: 'success' })
      }
      close()
    })

  const remove = () => {
    if (!existing) return
    ui.confirm({
      title: 'Delete this event?',
      message: `"${existing.title}" will be removed from your calendar.`,
      confirmLabel: 'Delete event',
      tone: 'danger',
      onConfirm: () => {
        useStore.getState().deleteEvent(existing.id)
        close()
        ui.toast('Event deleted', { tone: 'info' })
      },
    })
  }

  return (
    <Sheet
      open={open}
      onClose={close}
      title={isEdit ? 'Edit event' : 'New event'}
      actions={
        isEdit ? (
          <IconButton label="Delete event" size="sm" onClick={remove} className="hover:!text-danger">
            <Trash2 size={18} aria-hidden />
          </IconButton>
        ) : undefined
      }
      footer={
        <Button variant="primary" size="lg" full loading={submitting} onClick={submit}>
          {isEdit ? 'Save changes' : 'Add event'}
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
            placeholder="e.g. Lunch with Sofie"
            autoComplete="off"
          />
        </Field>

        <Field label="Date" error={errors.date}>
          <TextInput type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)} />
        </Field>

        <div className="flex items-center justify-between rounded-tile border border-line bg-bg px-3.5 py-2.5">
          <span className="text-sm text-ink">All day</span>
          <Toggle checked={allDay} onChange={setAllDay} label="All day" />
        </div>

        {!allDay && (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Starts" error={errors.startTime}>
              <TextInput type="time" value={startTime} onChange={(e) => changeStart(e.target.value)} />
            </Field>
            <Field label="Ends" error={errors.endTime}>
              <TextInput type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
            </Field>
          </div>
        )}

        <Field label="Location">
          <TextInput value={location} maxLength={200} onChange={(e) => setLocation(e.target.value)} placeholder="Optional" autoComplete="off" />
        </Field>

        <Field label="Description">
          <TextArea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Optional" rows={3} />
        </Field>
        <button type="submit" className="hidden" aria-hidden tabIndex={-1} />
      </form>
    </Sheet>
  )
}
