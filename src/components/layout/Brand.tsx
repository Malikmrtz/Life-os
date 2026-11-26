import { RefreshCw } from 'lucide-react'
import { useStore } from '../../store/useStore'
import { retrySave } from '../../store/persistence'
import { formatClockStamp } from '../../lib/dates'
import { initials } from '../../lib/format'

export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <rect width="64" height="64" rx="15" fill="#243129" />
      <circle
        cx="32"
        cy="32"
        r="18"
        fill="none"
        stroke="rgb(var(--accent))"
        strokeWidth="5.5"
        strokeLinecap="round"
        strokeDasharray="94 113"
        transform="rotate(-90 32 32)"
      />
      <circle cx="32" cy="32" r="6.5" fill="#D6B77A" />
    </svg>
  )
}

export function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  const text = initials(name)
  return (
    <span
      className="grid shrink-0 select-none place-items-center rounded-full border border-accent/40 bg-accent/15 font-semibold text-accent"
      style={{ width: size, height: size, fontSize: size * 0.38 }}
      aria-hidden
    >
      {text || (
        <svg width={size * 0.5} height={size * 0.5} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21c1-4 4.5-6 8-6s7 2 8 6" />
        </svg>
      )}
    </span>
  )
}

/** Tells the truth about saving: only says "Saved" once the write to the device finished. */
export function SaveStatus({ className = '' }: { className?: string }) {
  const persist = useStore((s) => s.persist)
  if (persist.status === 'error') {
    return (
      <div className={`flex items-center gap-2 text-xs text-danger ${className}`} role="alert">
        <span className="min-w-0">Not saved. {persist.error}</span>
        <button type="button" onClick={retrySave} className="inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 font-semibold underline underline-offset-2">
          <RefreshCw size={12} aria-hidden /> Retry
        </button>
      </div>
    )
  }
  const text =
    persist.status === 'saving'
      ? 'Saving…'
      : persist.lastSavedAt
        ? `Saved on this device at ${formatClockStamp(persist.lastSavedAt)}`
        : 'Stored on this device'
  return (
    <p className={`text-xs text-muted ${className}`} aria-live="polite">
      {text}
    </p>
  )
}
