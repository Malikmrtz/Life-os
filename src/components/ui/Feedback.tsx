import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react'
import { Button } from './Button'
import { useUI } from '../../store/useUI'

export function ConfirmDialog() {
  const confirm = useUI((s) => s.confirm)
  const close = useUI((s) => s.closeConfirm)
  const cancelRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!confirm) return
    const t = window.setTimeout(() => cancelRef.current?.focus(), 50)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        close()
      }
    }
    document.addEventListener('keydown', onKey, true)
    return () => {
      window.clearTimeout(t)
      document.removeEventListener('keydown', onKey, true)
    }
  }, [confirm, close])

  return createPortal(
    <AnimatePresence>
      {confirm && (
        <div className="fixed inset-0 z-[70] grid place-items-center p-5">
          <motion.div
            className="absolute inset-0 bg-black/70"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={close}
            aria-hidden
          />
          <motion.div
            role="alertdialog"
            aria-modal="true"
            aria-label={confirm.title}
            className="relative w-full max-w-sm rounded-sheet border border-line bg-card p-5 shadow-pop"
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: 'spring', stiffness: 460, damping: 36 }}
          >
            <h2 className="text-base font-semibold text-ink">{confirm.title}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">{confirm.message}</p>
            <div className="mt-5 flex gap-2.5">
              <Button ref={cancelRef} variant="secondary" full onClick={close}>
                Cancel
              </Button>
              <Button
                variant={confirm.tone === 'danger' ? 'danger' : 'primary'}
                full
                onClick={() => {
                  const run = confirm.onConfirm
                  close()
                  run()
                }}
              >
                {confirm.confirmLabel}
              </Button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}

export function Toasts() {
  const toasts = useUI((s) => s.toasts)
  const dismiss = useUI((s) => s.dismissToast)
  return createPortal(
    <div
      className="pointer-events-none fixed inset-x-0 z-[80] flex flex-col items-center gap-2 px-4 md:bottom-6"
      style={{ bottom: 'calc(84px + var(--safe-bottom))' }}
      role="region"
      aria-label="Notifications"
      aria-live="polite"
    >
      <AnimatePresence initial={false}>
        {toasts.map((t) => {
          const Icon = t.tone === 'error' ? AlertTriangle : t.tone === 'success' ? CheckCircle2 : Info
          const color = t.tone === 'error' ? '#E8907E' : t.tone === 'success' ? 'rgb(var(--accent))' : '#9AA79E'
          return (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 14, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 500, damping: 36 }}
              className="pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-2xl border border-line-strong bg-elevated px-4 py-3 shadow-pop"
              role={t.tone === 'error' ? 'alert' : 'status'}
            >
              <Icon size={18} style={{ color }} className="shrink-0" aria-hidden />
              <p className="min-w-0 flex-1 text-[13.5px] leading-snug text-ink">{t.message}</p>
              {t.action && (
                <button
                  type="button"
                  className="shrink-0 rounded-lg px-2 py-1 text-[13px] font-semibold text-accent hover:bg-card"
                  onClick={() => {
                    t.action!.run()
                    dismiss(t.id)
                  }}
                >
                  {t.action.label}
                </button>
              )}
              {(t.sticky || t.tone === 'error') && (
                <button type="button" aria-label="Dismiss" className="shrink-0 rounded-lg p-1 text-muted hover:text-ink" onClick={() => dismiss(t.id)}>
                  <X size={16} aria-hidden />
                </button>
              )}
            </motion.div>
          )
        })}
      </AnimatePresence>
    </div>,
    document.body,
  )
}
