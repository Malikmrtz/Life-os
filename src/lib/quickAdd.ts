import { CATEGORIES, type Category, type ISODate, type Priority } from '../types'
import { addDays, formatTime, isValidISODate, pad, parseISODate, relativeDay } from './dates'

export interface QuickChip {
  kind: 'priority' | 'category' | 'date' | 'time'
  label: string
}

export interface ParsedQuickTask {
  title: string
  priority?: Priority
  category?: Category
  dueDate?: ISODate
  dueTime?: string
  chips: QuickChip[]
}

const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
const END = '(?=\\s|$|[.,!?])'

function weekdayIndex(word: string): number {
  const w = word.toLowerCase()
  return WEEKDAYS.findIndex((d) => d === w || d.startsWith(w.slice(0, 3)))
}

/**
 * Turns "Call dentist tomorrow 3pm !high #health" into a task.
 *   !high !med !low  - priority
 *   #work #health    - category (prefix works: #fin)
 *   today, tomorrow, in 3 days, on friday, next monday, 2026-12-01
 *   3pm, 3:30pm, 15:30, at 9:15 - time
 * Anything that is not recognised stays in the title.
 */
export function parseQuickTask(input: string, today: ISODate): ParsedQuickTask {
  let text = ` ${input} `
  const chips: QuickChip[] = []
  const out: ParsedQuickTask = { title: '', chips }

  const take = (re: RegExp, fn: (m: RegExpMatchArray) => boolean) => {
    const m = text.match(re)
    if (!m) return
    if (fn(m)) text = text.replace(m[0], ' ')
  }

  // Priority
  take(/\s!(high|h|3|medium|med|m|2|low|l|1)(?=\s|$)/i, (m) => {
    const v = m[1].toLowerCase()
    out.priority = v === 'high' || v === 'h' || v === '3' ? 'high' : v === 'low' || v === 'l' || v === '1' ? 'low' : 'medium'
    chips.push({ kind: 'priority', label: `${out.priority[0].toUpperCase()}${out.priority.slice(1)} priority` })
    return true
  })

  // Category
  take(/\s#([a-z]{2,})(?=\s|$)/i, (m) => {
    const tag = m[1].toLowerCase()
    const cat = CATEGORIES.find((c) => c.startsWith(tag))
    if (!cat) return false
    out.category = cat
    chips.push({ kind: 'category', label: cat[0].toUpperCase() + cat.slice(1) })
    return true
  })

  // Time: 3pm / 3:30pm / 15:30 (an "at" before it is optional)
  take(new RegExp(`\\s(?:at\\s+)?(\\d{1,2})(?::([0-5]\\d))?\\s?(am|pm)${END}`, 'i'), (m) => {
    let h = Number(m[1])
    if (h < 1 || h > 12) return false
    const min = m[2] ?? '00'
    const pm = m[3].toLowerCase() === 'pm'
    if (h === 12) h = pm ? 12 : 0
    else if (pm) h += 12
    out.dueTime = `${pad(h)}:${min}`
    return true
  })
  if (!out.dueTime) {
    take(new RegExp(`\\s(?:at\\s+)?([01]?\\d|2[0-3]):([0-5]\\d)${END}`, 'i'), (m) => {
      out.dueTime = `${pad(Number(m[1]))}:${m[2]}`
      return true
    })
  }

  // Date
  take(/\s(\d{4}-\d{2}-\d{2})(?=\s|$)/, (m) => {
    if (!isValidISODate(m[1])) return false
    out.dueDate = m[1]
    return true
  })
  if (!out.dueDate) {
    take(new RegExp(`\\s(today|tonight|tomorrow|tmrw)${END}`, 'i'), (m) => {
      out.dueDate = m[1].toLowerCase().startsWith('tom') || m[1].toLowerCase() === 'tmrw' ? addDays(today, 1) : today
      return true
    })
  }
  if (!out.dueDate) {
    take(new RegExp(`\\sin\\s+(\\d{1,3})\\s+(days?|weeks?)${END}`, 'i'), (m) => {
      const n = Number(m[1]) * (m[2].toLowerCase().startsWith('week') ? 7 : 1)
      out.dueDate = addDays(today, n)
      return true
    })
  }
  if (!out.dueDate) {
    // Full weekday names always count; 3-letter forms need "on"/"next" so "Sun cream" stays a title.
    take(
      new RegExp(
        `\\s(?:(?:on|next)\\s+)?(monday|tuesday|wednesday|thursday|friday|saturday|sunday)${END}|\\s(?:on|next)\\s+(mon|tue|tues|wed|thu|thur|thurs|fri|sat|sun)${END}`,
        'i',
      ),
      (m) => {
        const idx = weekdayIndex(m[1] ?? m[2])
        if (idx < 0) return false
        const current = parseISODate(today).getDay()
        let diff = (idx - current + 7) % 7
        if (diff === 0) diff = 7
        out.dueDate = addDays(today, diff)
        return true
      },
    )
  }

  // A time with no date means "today".
  if (out.dueTime && !out.dueDate) out.dueDate = today
  if (out.dueDate) chips.push({ kind: 'date', label: relativeDay(out.dueDate, today) })
  if (out.dueTime) chips.push({ kind: 'time', label: formatTime(out.dueTime) })

  out.title = text.replace(/\s+/g, ' ').trim()
  return out
}
