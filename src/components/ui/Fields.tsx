import { cloneElement, isValidElement, useId, type InputHTMLAttributes, type ReactElement, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { motion } from 'framer-motion'
import { ChevronDown } from 'lucide-react'

/** Label + control + error. The id wiring keeps labels, hints and errors accessible. */
export function Field({
  label,
  error,
  hint,
  children,
  className = '',
}: {
  label: string
  error?: string
  hint?: string
  children: ReactElement<{ id?: string; 'aria-invalid'?: boolean; 'aria-describedby'?: string; className?: string }>
  className?: string
}) {
  const id = useId()
  const describedBy = error ? `${id}-err` : hint ? `${id}-hint` : undefined
  const control = isValidElement(children)
    ? cloneElement(children, {
        id,
        'aria-invalid': !!error,
        'aria-describedby': describedBy,
        className: `${children.props.className ?? ''} ${error ? 'field-error' : ''}`.trim(),
      })
    : children
  return (
    <div className={className}>
      <label htmlFor={id} className="label">
        {label}
      </label>
      {control}
      {error ? (
        <p id={`${id}-err`} role="alert" className="mt-1.5 text-[13px] text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

export function TextInput({ className = '', ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`field ${className}`} {...rest} />
}

export function TextArea({ className = '', rows = 3, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea rows={rows} className={`field resize-none leading-relaxed ${className}`} {...rest} />
}

export function Select({ className = '', children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select className={`field appearance-none pr-9 ${className}`} {...rest}>
        {children}
      </select>
      <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
    </div>
  )
}

interface SegmentedProps<T extends string> {
  value: T
  onChange: (v: T) => void
  options: { value: T; label: ReactNode; count?: number; ariaLabel?: string }[]
  label: string
  /** Stretch to fill the row (default) or hug the content. */
  fit?: boolean
  size?: 'sm' | 'md'
}

export function Segmented<T extends string>({ value, onChange, options, label, fit, size = 'md' }: SegmentedProps<T>) {
  const group = useId()
  return (
    <div
      role="tablist"
      aria-label={label}
      className={`no-scrollbar flex gap-1 overflow-x-auto rounded-xl border border-line bg-bg p-1 ${fit ? 'w-fit max-w-full' : 'w-full'}`}
    >
      {options.map((o) => {
        const active = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={active}
            aria-label={o.ariaLabel}
            onClick={() => onChange(o.value)}
            className={`relative flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg font-medium transition-colors ${
              fit ? '' : 'flex-1'
            } ${size === 'sm' ? 'h-8 px-3 text-[13px]' : 'h-9 px-3.5 text-[13px]'} ${active ? 'text-ink' : 'text-muted hover:text-ink'}`}
          >
            {active && (
              <motion.span
                layoutId={`seg-${group}`}
                className="absolute inset-0 rounded-lg bg-elevated"
                transition={{ type: 'spring', stiffness: 500, damping: 38 }}
              />
            )}
            <span className="relative">{o.label}</span>
            {o.count !== undefined && o.count > 0 && (
              <span className={`relative tnum rounded-full px-1.5 text-[11px] ${active ? 'bg-accent/20 text-accent' : 'bg-elevated text-muted'}`}>
                {o.count}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

/** A wrapped row of selectable chips (category, icon, accent pickers). */
export function ChipGroup<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T
  onChange: (v: T) => void
  options: { value: T; label: ReactNode; color?: string }[]
  label: string
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => {
        const active = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={`inline-flex h-10 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-medium transition ${
              active ? 'border-transparent text-[#0E1A13]' : 'border-line bg-bg text-muted hover:border-line-strong hover:text-ink'
            }`}
            style={active ? { backgroundColor: o.color ?? 'rgb(var(--accent))' } : undefined}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-7 w-12 shrink-0 rounded-full border transition-colors ${checked ? 'border-transparent bg-accent' : 'border-line bg-elevated'}`}
    >
      <motion.span
        className={`absolute top-0.5 h-[22px] w-[22px] rounded-full ${checked ? 'bg-[#0E1A13]' : 'bg-muted'}`}
        initial={false}
        animate={{ left: checked ? 24 : 2 }}
        transition={{ type: 'spring', stiffness: 500, damping: 34 }}
      />
    </button>
  )
}
