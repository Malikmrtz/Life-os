import { useMemo, useRef, useState, type FormEvent } from 'react'
import { Plus, SlidersHorizontal } from 'lucide-react'
import { Button, IconButton } from './ui/Button'
import { useStore } from '../store/useStore'
import { ui } from '../store/useUI'
import { parseQuickTask } from '../lib/quickAdd'
import { validateTask } from '../lib/validation'
import { useToday } from '../lib/useNow'
import type { ISODate } from '../types'

/**
 * One-line task entry. Type naturally ("Call dentist tomorrow 3pm !high #health") and the
 * recognised parts become chips before you press Enter. Anything not recognised stays in the title.
 */
export function QuickAdd({ defaultDate }: { defaultDate: ISODate | null }) {
  const today = useToday()
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const busy = useRef(false)
  const parsed = useMemo(() => parseQuickTask(text, today), [text, today])

  const resolved = {
    title: parsed.title,
    dueDate: parsed.dueDate ?? defaultDate,
    dueTime: parsed.dueTime ?? null,
  }

  const submit = (e?: FormEvent) => {
    e?.preventDefault()
    if (busy.current) return // ignore a double tap / double Enter
    const errors = validateTask({ ...resolved, description: '' })
    if (errors.title || errors.dueDate || errors.dueTime) {
      setError(errors.title || errors.dueDate || errors.dueTime)
      return
    }
    busy.current = true
    window.setTimeout(() => (busy.current = false), 350)
    useStore.getState().addTask({
      title: resolved.title,
      description: '',
      priority: parsed.priority ?? 'medium',
      category: parsed.category ?? 'personal',
      dueDate: resolved.dueDate,
      dueTime: resolved.dueDate ? resolved.dueTime : null,
    })
    setText('')
    setError('')
  }

  const openFull = () => {
    ui.openTask(undefined, {
      title: parsed.title,
      priority: parsed.priority,
      category: parsed.category,
      dueDate: resolved.dueDate,
      dueTime: resolved.dueTime,
    })
    setText('')
    setError('')
  }

  return (
    <form onSubmit={submit} noValidate>
      <div className="flex items-center gap-2">
        <input
          aria-label="New task"
          aria-invalid={!!error}
          className={`field flex-1 ${error ? 'field-error' : ''}`}
          value={text}
          maxLength={260}
          placeholder="Add a task…"
          autoComplete="off"
          enterKeyHint="done"
          onChange={(e) => {
            setText(e.target.value)
            if (error) setError('')
          }}
        />
        <IconButton label="More options" onClick={openFull} className="border border-line bg-bg">
          <SlidersHorizontal size={18} aria-hidden />
        </IconButton>
        <Button type="submit" variant="primary" aria-label="Add task" className="w-11 px-0" icon={<Plus size={20} aria-hidden />} />
      </div>
      {error ? (
        <p role="alert" className="mt-2 text-[13px] text-danger">
          {error}
        </p>
      ) : parsed.chips.length > 0 ? (
        <div className="mt-2 flex flex-wrap gap-1.5" aria-label="Recognised details">
          {parsed.chips.map((c) => (
            <span key={c.kind} className="rounded-full bg-accent/12 px-2.5 py-1 text-[12px] font-medium text-accent">
              {c.label}
            </span>
          ))}
        </div>
      ) : (
        <p className="mt-2 text-xs text-muted">Try “Pay rent tomorrow 9am !high #finance”</p>
      )}
    </form>
  )
}
