import { AnimatePresence, motion } from 'framer-motion'
import { Check } from 'lucide-react'

interface CheckboxProps {
  checked: boolean
  onChange: () => void
  label: string
  color?: string
  size?: number
  disabled?: boolean
}

/** Round check control. The 44px hit area is larger than the visible circle for touch. */
export function Checkbox({ checked, onChange, label, color, size = 24, disabled }: CheckboxProps) {
  const tint = color ?? 'rgb(var(--accent))'
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation()
        onChange()
      }}
      className="-m-2.5 grid h-11 w-11 shrink-0 place-items-center disabled:opacity-40"
    >
      <span
        className="grid place-items-center rounded-full border-2 transition-colors"
        style={{
          width: size,
          height: size,
          borderColor: checked ? tint : '#4A5D50',
          backgroundColor: checked ? tint : 'transparent',
        }}
      >
        <AnimatePresence initial={false}>
          {checked && (
            <motion.span
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.4, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 500, damping: 28 }}
              className="grid place-items-center text-[#0E1A13]"
            >
              <Check size={size * 0.6} strokeWidth={3.2} aria-hidden />
            </motion.span>
          )}
        </AnimatePresence>
      </span>
    </button>
  )
}
