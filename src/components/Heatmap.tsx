import { useMemo } from 'react'
import type { ISODate } from '../types'
import { addDays, parseISODate, startOfWeek } from '../lib/dates'

interface HeatmapProps {
  weeks: number
  weekStart: 0 | 1
  today: ISODate
  /** 0 = nothing, 1 = the most you can do in a day. */
  getValue: (d: ISODate) => number
  getLabel: (d: ISODate) => string
}

const monthShort = (d: ISODate) => new Intl.DateTimeFormat('en-US', { month: 'short' }).format(parseISODate(d))

/** GitHub-style completion grid: one column per week, one row per weekday. Scales to the container width. */
export function Heatmap({ weeks, weekStart, today, getValue, getLabel }: HeatmapProps) {
  const { days, monthLabels } = useMemo(() => {
    const first = addDays(startOfWeek(today, weekStart), -7 * (weeks - 1))
    const list = Array.from({ length: weeks * 7 }, (_, i) => addDays(first, i))
    const labels = Array.from({ length: weeks }, (_, w) => {
      const d = list[w * 7]
      const prev = w > 0 ? list[(w - 1) * 7] : null
      // Label a column when a new month starts in it (and leave room before the next label).
      const showsNewMonth = w === 0 || (prev && prev.slice(5, 7) !== d.slice(5, 7))
      return showsNewMonth && w < weeks - 1 ? monthShort(d) : ''
    })
    return { days: list, monthLabels: labels }
  }, [weeks, weekStart, today])

  return (
    <div>
      <div className="mb-1.5 grid gap-[3px] text-[10px] leading-none text-muted" style={{ gridTemplateColumns: `repeat(${weeks}, minmax(0, 1fr))` }} aria-hidden>
        {monthLabels.map((m, i) => (
          <span key={i} className="whitespace-nowrap">
            {m}
          </span>
        ))}
      </div>
      <div
        className="grid gap-[3px]"
        style={{ gridTemplateColumns: `repeat(${weeks}, minmax(0, 1fr))`, gridTemplateRows: 'repeat(7, auto)', gridAutoFlow: 'column' }}
        role="group"
        aria-label="Daily activity grid"
      >
        {days.map((d) => {
          const future = d > today
          const v = future ? 0 : Math.min(1, Math.max(0, getValue(d)))
          return (
            <div
              key={d}
              role="img"
              aria-label={getLabel(d)}
              title={getLabel(d)}
              className={`aspect-square rounded-[3px] ${future ? 'border border-line/50' : ''} ${d === today ? 'ring-1 ring-ink/70' : ''}`}
              style={{
                backgroundColor: future ? 'transparent' : v === 0 ? '#243129' : `rgb(var(--accent) / ${(0.3 + 0.7 * v).toFixed(2)})`,
              }}
            />
          )
        })}
      </div>
      <div className="mt-2.5 flex items-center justify-end gap-1.5 text-[10px] text-muted" aria-hidden>
        Less
        {[0, 0.25, 0.5, 0.75, 1].map((v) => (
          <span
            key={v}
            className="h-2.5 w-2.5 rounded-[3px]"
            style={{ backgroundColor: v === 0 ? '#243129' : `rgb(var(--accent) / ${(0.3 + 0.7 * v).toFixed(2)})` }}
          />
        ))}
        More
      </div>
    </div>
  )
}
