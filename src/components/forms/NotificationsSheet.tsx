import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertCircle, BellRing, CheckCheck } from 'lucide-react'
import { Sheet } from '../ui/Sheet'
import { EmptyState } from '../ui/Card'
import { useStore } from '../../store/useStore'
import { useUI } from '../../store/useUI'
import { computeAlerts } from '../../lib/alerts'
import { useNow } from '../../lib/useNow'

export function NotificationsSheet({ open }: { open: boolean }) {
  const close = useUI((s) => s.closeSheet)
  const data = useStore((s) => s.data)
  const now = useNow()
  const navigate = useNavigate()
  const alerts = useMemo(() => computeAlerts(data, now), [data, now])

  return (
    <Sheet open={open} onClose={close} title="Needs your attention" description="Based on your tasks, events, habits and goals right now.">
      {alerts.length === 0 ? (
        <EmptyState icon={<CheckCheck size={20} aria-hidden />} title="You're all caught up" message="Nothing is overdue or about to start." compact />
      ) : (
        <ul className="space-y-2">
          {alerts.map((a) => (
            <li key={a.id}>
              <button
                type="button"
                className="flex w-full items-start gap-3 rounded-tile border border-line bg-bg px-3.5 py-3 text-left transition hover:border-line-strong"
                onClick={() => {
                  if (a.to) {
                    close()
                    navigate(a.to)
                  } else if (a.sheet) {
                    // Replace this sheet with the target instead of stacking on top of it.
                    useUI.setState({ sheet: a.sheet })
                  }
                }}
              >
                <span className={`mt-0.5 shrink-0 ${a.tone === 'warn' ? 'text-danger' : 'text-accent'}`}>
                  {a.tone === 'warn' ? <AlertCircle size={18} aria-hidden /> : <BellRing size={18} aria-hidden />}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-ink">{a.title}</span>
                  {a.detail && <span className="mt-0.5 block text-[13px] text-muted">{a.detail}</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Sheet>
  )
}
