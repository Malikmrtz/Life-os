import { useMemo } from 'react'
import { CalendarPlus, MapPin } from 'lucide-react'
import { Card, EmptyState, SectionHeader } from '../../../components/ui/Card'
import { Button } from '../../../components/ui/Button'
import { useStore } from '../../../store/useStore'
import { ui } from '../../../store/useUI'
import { pad, parseISODate, relativeDay, todayISO, formatTime, weekdayShort } from '../../../lib/dates'
import { upcomingEvents } from '../../../lib/timeline'
import { useNow } from '../../../lib/useNow'

export function EventsWidget() {
  const events = useStore((s) => s.data.events)
  const now = useNow()
  const today = todayISO(now)
  const nowTime = `${pad(now.getHours())}:${pad(now.getMinutes())}`
  const next = useMemo(() => upcomingEvents(events, today, nowTime, 4), [events, today, nowTime])

  return (
    <Card>
      <SectionHeader title="Upcoming events" to="/calendar" toLabel="Calendar" />
      {next.length === 0 ? (
        <EmptyState
          compact
          icon={<CalendarPlus size={20} aria-hidden />}
          title="Nothing scheduled"
          message="Add an event to see what is coming up."
          action={
            <Button size="sm" variant="primary" onClick={() => ui.openEvent(undefined, today)}>
              Add event
            </Button>
          }
        />
      ) : (
        <ul className="-mx-1">
          {next.map((e) => {
            const isToday = e.date === today
            return (
              <li key={e.id}>
                <button
                  type="button"
                  onClick={() => ui.openEvent(e.id)}
                  className="flex w-full items-center gap-3.5 rounded-tile px-2 py-2.5 text-left hover:bg-elevated/60"
                >
                  <span
                    className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl text-center leading-none ${
                      isToday ? 'bg-accent text-[#0E1A13]' : 'bg-elevated text-ink'
                    }`}
                    aria-hidden
                  >
                    <span>
                      <span className={`block text-[10px] font-medium ${isToday ? 'text-[#0E1A13]/70' : 'text-muted'}`}>{weekdayShort(e.date)}</span>
                      <span className="tnum mt-0.5 block text-[18px] font-semibold">{parseISODate(e.date).getDate()}</span>
                    </span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-medium">{e.title}</span>
                    <span className="mt-0.5 flex items-center gap-2 text-xs text-muted">
                      <span>
                        {relativeDay(e.date, today)}, {e.allDay ? 'all day' : `${formatTime(e.startTime)} to ${formatTime(e.endTime)}`}
                      </span>
                      {e.location && (
                        <span className="inline-flex min-w-0 items-center gap-1">
                          <MapPin size={11} aria-hidden />
                          <span className="truncate">{e.location}</span>
                        </span>
                      )}
                    </span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </Card>
  )
}
