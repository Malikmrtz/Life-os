import type { HTMLAttributes, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'

export function Card({ className = '', children, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`surface min-w-0 p-4 sm:p-5 ${className}`} {...rest}>
      {children}
    </div>
  )
}

interface SectionHeaderProps {
  title: string
  subtitle?: string
  to?: string
  toLabel?: string
  action?: ReactNode
}

export function SectionHeader({ title, subtitle, to, toLabel = 'View all', action }: SectionHeaderProps) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <div className="min-w-0">
        <h2 className="truncate text-[15px] font-semibold text-ink">{title}</h2>
        {subtitle && <p className="mt-0.5 truncate text-xs text-muted">{subtitle}</p>}
      </div>
      {action}
      {to && (
        <Link
          to={to}
          className="-mr-1 inline-flex shrink-0 items-center gap-0.5 rounded-lg px-1 py-1 text-[13px] font-medium text-accent hover:brightness-110"
        >
          {toLabel}
          <ChevronRight size={15} aria-hidden />
        </Link>
      )}
    </div>
  )
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <header className="mb-5 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-[26px] font-semibold leading-tight tracking-tight text-ink">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      </div>
      {action && <div className="flex shrink-0 items-center gap-2 pt-0.5">{action}</div>}
    </header>
  )
}

export function EmptyState({
  icon,
  title,
  message,
  action,
  compact,
}: {
  icon?: ReactNode
  title: string
  message?: string
  action?: ReactNode
  compact?: boolean
}) {
  return (
    <div className={`flex flex-col items-center text-center ${compact ? 'py-6' : 'py-12'}`}>
      {icon && <div className="mb-3 grid h-11 w-11 place-items-center rounded-2xl bg-elevated text-muted">{icon}</div>}
      <p className="text-sm font-medium text-ink">{title}</p>
      {message && <p className="mt-1 max-w-[30ch] text-[13px] leading-relaxed text-muted">{message}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Pill({ children, color, className = '' }: { children: ReactNode; color?: string; className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium ${className}`}
      style={color ? { color, backgroundColor: color + '1F' } : undefined}
    >
      {children}
    </span>
  )
}
