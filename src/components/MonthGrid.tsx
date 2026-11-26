import type { ReactNode } from 'react'
import type { ISODate } from '../types'
import { addDays, monthGrid, parseISODate, sameMonth, startOfWeek, weekdayShort } from '../lib/dates'

export interface CellInfo {
  inMonth: boolean
  isToday: boolean
  isSelected: boolean
}

interface MonthGridProps {
  month: ISODate
  weekStart: 0 | 1
  today: ISODate
  selected?: ISODate | null
  onSelect?: (d: ISODate) => void
  isDisabled?: (d: ISODate) => boolean
  labelFor: (d: ISODate) => string
  renderCell: (d: ISODate, info: CellInfo) => ReactNode
  /** Cell height. Compact grids are used inside sheets. */
  dense?: boolean
}

export function MonthGrid({ month, weekStart, today, selected, onSelect, isDisabled, labelFor, renderCell, dense }: MonthGridProps) {
  const days = monthGrid(month, weekStart)
  const header = Array.from({ length: 7 }, (_, i) => weekdayShort(addDays(startOfWeek(month, weekStart), i)))
  // Drop a trailing row that is entirely the next month.
  const rows = sameMonth(days[35], month) ? 6 : 5

  return (
    <div role="grid" aria-label={new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(parseISODate(month))}>
      <div role="row" className="mb-1 grid grid-cols-7">
        {header.map((h) => (
          <div key={h} role="columnheader" className="py-1.5 text-center text-[11px] font-medium text-muted">
            {h}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {days.slice(0, rows * 7).map((d) => {
          const info: CellInfo = { inMonth: sameMonth(d, month), isToday: d === today, isSelected: d === selected }
          const disabled = isDisabled?.(d) ?? false
          return (
            <button
              key={d}
              type="button"
              role="gridcell"
              aria-label={labelFor(d)}
              aria-selected={info.isSelected}
              aria-current={info.isToday ? 'date' : undefined}
              disabled={disabled}
              onClick={() => onSelect?.(d)}
              className={`relative flex flex-col items-center rounded-xl border transition-colors disabled:cursor-default ${
                dense ? 'h-11 justify-center' : 'min-h-[56px] justify-start pt-1.5 sm:min-h-[72px]'
              } ${info.isSelected ? 'border-accent/70 bg-accent/10' : 'border-transparent hover:bg-elevated'} ${
                info.inMonth ? '' : 'opacity-35'
              } ${disabled ? 'opacity-30' : ''}`}
            >
              {renderCell(d, info)}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function DayNumber({ day, isToday }: { day: string; isToday: boolean }) {
  return (
    <span
      className={`tnum grid h-6 min-w-6 place-items-center rounded-full px-1 text-[13px] font-medium ${
        isToday ? 'bg-accent text-[#0E1A13]' : 'text-ink'
      }`}
    >
      {Number(day.slice(8))}
    </span>
  )
}
