import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { Avatar, SaveStatus } from '../../components/layout/Brand'
import { PageHeader } from '../../components/ui/Card'
import { MORE_NAV } from '../../components/layout/nav'
import { useStore } from '../../store/useStore'

const DESCRIPTIONS: Record<string, string> = {
  '/calendar': 'Month, week and agenda, with events and tasks together',
  '/notes': 'Write, tag and pin notes',
  '/stats': 'Charts calculated from your own data',
  '/settings': 'Profile, accent, backup and cloud sync',
}

export function MorePage() {
  const name = useStore((s) => s.data.settings.name)
  return (
    <div>
      <PageHeader title="More" />
      <Link to="/settings" className="surface mb-4 flex items-center gap-3.5 p-4 transition-colors hover:border-line-strong">
        <Avatar name={name} size={48} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-semibold">{name || 'Add your name'}</span>
          <SaveStatus />
        </span>
        <ChevronRight size={18} className="shrink-0 text-muted" aria-hidden />
      </Link>
      <ul className="space-y-2.5">
        {MORE_NAV.map((n) => (
          <li key={n.to}>
            <Link to={n.to} className="surface flex items-center gap-4 p-4 transition-colors hover:border-line-strong active:bg-elevated">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-elevated text-accent">
                <n.Icon size={21} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-semibold">{n.label}</span>
                <span className="block text-[13px] text-muted">{DESCRIPTIONS[n.to]}</span>
              </span>
              <ChevronRight size={18} className="shrink-0 text-muted" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
