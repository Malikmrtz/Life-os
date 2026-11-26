import { useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Bell, Sparkles, SlidersHorizontal } from 'lucide-react'
import { Avatar } from '../../components/layout/Brand'
import { Button, IconButton } from '../../components/ui/Button'
import { hasDemoData, useStore } from '../../store/useStore'
import { ui } from '../../store/useUI'
import { computeAlerts } from '../../lib/alerts'
import { formatDateLong, greeting } from '../../lib/dates'
import { useNow } from '../../lib/useNow'
import type { WidgetId } from '../../types'
import { OverviewWidget } from './widgets/OverviewWidget'
import { TasksWidget } from './widgets/TasksWidget'
import { HabitsWidget } from './widgets/HabitsWidget'
import { EventsWidget } from './widgets/EventsWidget'
import { GoalsWidget } from './widgets/GoalsWidget'
import { QuickActions } from './widgets/QuickActions'

const WIDGETS: Record<WidgetId, { render: () => ReactNode; wide?: boolean }> = {
  overview: { render: () => <OverviewWidget />, wide: true },
  tasks: { render: () => <TasksWidget /> },
  habits: { render: () => <HabitsWidget /> },
  events: { render: () => <EventsWidget /> },
  goals: { render: () => <GoalsWidget /> },
  quick: { render: () => <QuickActions />, wide: true },
}

const BANNER_KEY = 'life-os:sample-banner-dismissed'
const bannerDismissed = () => {
  try {
    return localStorage.getItem(BANNER_KEY) === '1'
  } catch {
    return false
  }
}

function SampleDataBanner() {
  const [dismissed, setDismissed] = useState(bannerDismissed)
  if (dismissed) return null
  return (
    <div className="mb-4 flex flex-col gap-3 rounded-card border border-gold/30 bg-gold/[0.07] p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <Sparkles size={18} className="mt-0.5 shrink-0 text-gold" aria-hidden />
        <p className="text-sm leading-relaxed text-ink">
          You're looking at sample data so you can try everything. Remove it whenever you're ready to start fresh.
        </p>
      </div>
      <div className="flex shrink-0 gap-2">
        <Button
          size="sm"
          onClick={() => {
            try {
              localStorage.setItem(BANNER_KEY, '1')
            } catch {
              /* the banner just returns next time */
            }
            setDismissed(true)
          }}
        >
          Keep for now
        </Button>
        <Button
          size="sm"
          variant="primary"
          onClick={() =>
            ui.confirm({
              title: 'Remove sample data?',
              message: 'This deletes only the sample tasks, habits, goals, events and notes. Anything you created yourself stays.',
              confirmLabel: 'Remove sample data',
              tone: 'danger',
              onConfirm: () => {
                useStore.getState().clearDemo()
                ui.toast('Sample data removed', { tone: 'success' })
              },
            })
          }
        >
          Remove sample data
        </Button>
      </div>
    </div>
  )
}

export function HomePage() {
  const now = useNow()
  const data = useStore((s) => s.data)
  const { name, widgets } = data.settings
  const alertCount = useMemo(() => computeAlerts(data, now).length, [data, now])
  const today = useMemo(() => formatDateLong(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`), [now])
  const visible = widgets.filter((w) => w.visible)

  return (
    <div>
      <header className="mb-5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="truncate text-[28px] font-semibold leading-tight tracking-tight">
            {greeting(now)}
            {name ? `, ${name.split(' ')[0]}` : ''}
          </h1>
          <p className="mt-1 text-[15px] text-muted">{today}</p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <IconButton
            label={alertCount ? `Notifications, ${alertCount} need attention` : 'Notifications, nothing needs attention'}
            onClick={() => ui.openNotifications()}
            className="border border-line bg-card"
          >
            <Bell size={19} aria-hidden />
            {alertCount > 0 && (
              <span className="tnum absolute -right-1 -top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-danger px-1 text-[11px] font-bold leading-none text-[#1B0F0B]">
                {alertCount > 9 ? '9+' : alertCount}
              </span>
            )}
          </IconButton>
          <Link to="/settings" aria-label="Profile and settings" className="rounded-full">
            <Avatar name={name} size={44} />
          </Link>
        </div>
      </header>

      {hasDemoData(data) && <SampleDataBanner />}

      <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
        {visible.map((w) => (
          <div key={w.id} className={WIDGETS[w.id].wide ? 'md:col-span-2' : ''}>
            {WIDGETS[w.id].render()}
          </div>
        ))}
      </div>

      <div className="mt-6 flex justify-center">
        <Button variant="ghost" size="sm" icon={<SlidersHorizontal size={16} aria-hidden />} onClick={() => ui.openCustomize()}>
          Customize Home
        </Button>
      </div>
    </div>
  )
}
