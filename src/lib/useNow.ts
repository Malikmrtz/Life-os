import { useEffect, useState } from 'react'
import { todayISO } from './dates'

/**
 * A clock that keeps the UI honest: it re-renders every minute and when the app returns
 * to the foreground, so "today" rolls over at midnight even if the PWA stays open for days.
 */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const tick = () => setNow(new Date())
    const id = window.setInterval(tick, 30_000)
    const onVisible = () => document.visibilityState === 'visible' && tick()
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', tick)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', tick)
    }
  }, [])
  return now
}

export function useToday(): string {
  return todayISO(useNow())
}
