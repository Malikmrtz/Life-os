import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useDragControls } from 'framer-motion'
import { X } from 'lucide-react'
import { IconButton } from './Button'
import { useIsDesktop } from '../../lib/useMedia'
import { useUI } from '../../store/useUI'

let scrollLocks = 0
function lockScroll() {
  if (scrollLocks++ === 0) document.body.style.overflow = 'hidden'
}
function unlockScroll() {
  if (--scrollLocks <= 0) {
    scrollLocks = 0
    document.body.style.overflow = ''
  }
}

interface SheetProps {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  children: ReactNode
  footer?: ReactNode
  /** Header actions, shown left of the close button. */
  actions?: ReactNode
  size?: 'md' | 'lg'
}

/**
 * Bottom sheet on phones (drag the handle down to dismiss), centred dialog on desktop.
 * Locks page scroll, closes on Escape or backdrop tap, and returns focus when closed.
 */
export function Sheet({ open, onClose, title, description, children, footer, actions, size = 'md' }: SheetProps) {
  const isDesktop = useIsDesktop()
  const controls = useDragControls()
  const panelRef = useRef<HTMLDivElement>(null)
  const returnFocus = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (!open) return
    returnFocus.current = document.activeElement as HTMLElement | null
    lockScroll()
    const t = window.setTimeout(() => {
      // Focus the first field in forms, otherwise the panel itself.
      const first = panelRef.current?.querySelector<HTMLElement>('[data-autofocus]')
      ;(first ?? panelRef.current)?.focus({ preventScroll: true })
    }, 60)
    const onKey = (e: KeyboardEvent) => {
      // A confirmation dialog on top handles Escape itself.
      if (e.key === 'Escape' && !useUI.getState().confirm) onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      window.clearTimeout(t)
      document.removeEventListener('keydown', onKey)
      unlockScroll()
      returnFocus.current?.focus?.({ preventScroll: true })
    }
  }, [open, onClose])

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50">
          <motion.div
            className="absolute inset-0 bg-black/60 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            aria-hidden
          />
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            tabIndex={-1}
            drag={isDesktop ? false : 'y'}
            dragListener={false}
            dragControls={controls}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 110 || info.velocity.y > 600) onClose()
            }}
            initial={isDesktop ? { opacity: 0, scale: 0.97, y: 8 } : { y: '100%' }}
            animate={isDesktop ? { opacity: 1, scale: 1, y: 0 } : { y: 0 }}
            exit={isDesktop ? { opacity: 0, scale: 0.97, y: 8 } : { y: '100%' }}
            transition={{ type: 'spring', stiffness: 420, damping: 40, mass: 0.9 }}
            className={`absolute inset-x-0 bottom-0 flex max-h-[92dvh] flex-col rounded-t-sheet border border-b-0 border-line bg-card shadow-sheet outline-none md:inset-0 md:m-auto md:h-fit md:max-h-[86dvh] md:rounded-sheet md:border-b ${
              size === 'lg' ? 'md:max-w-xl' : 'md:max-w-[460px]'
            }`}
          >
            {/* Drag handle (phones) */}
            <div
              className="flex shrink-0 cursor-grab touch-none justify-center pb-1 pt-2.5 md:hidden"
              onPointerDown={(e) => controls.start(e)}
              aria-hidden
            >
              <span className="h-1 w-10 rounded-full bg-line-strong" />
            </div>

            <div className="flex shrink-0 items-start justify-between gap-3 px-5 pb-2 pt-2 md:pt-5">
              <div className="min-w-0">
                <h2 className="truncate text-lg font-semibold text-ink">{title}</h2>
                {description && <p className="mt-0.5 text-[13px] text-muted">{description}</p>}
              </div>
              <div className="-mr-2 flex shrink-0 items-center">
                {actions}
                <IconButton label="Close" onClick={onClose} size="sm">
                  <X size={19} aria-hidden />
                </IconButton>
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5 pt-2">{children}</div>

            {footer && (
              <div
                className="shrink-0 border-t border-line px-5 pt-3"
                style={{ paddingBottom: 'max(1rem, var(--safe-bottom))' }}
              >
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
