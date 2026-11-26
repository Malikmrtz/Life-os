import { CalendarDays, ChartColumn, Flame, House, Menu, NotebookPen, Settings, SquareCheckBig, Target, type LucideIcon } from 'lucide-react'

export interface NavItem {
  to: string
  label: string
  Icon: LucideIcon
}

export const MAIN_NAV: NavItem[] = [
  { to: '/', label: 'Home', Icon: House },
  { to: '/tasks', label: 'Tasks', Icon: SquareCheckBig },
  { to: '/habits', label: 'Habits', Icon: Flame },
  { to: '/goals', label: 'Goals', Icon: Target },
]

export const MORE_NAV: NavItem[] = [
  { to: '/calendar', label: 'Calendar', Icon: CalendarDays },
  { to: '/notes', label: 'Notes', Icon: NotebookPen },
  { to: '/stats', label: 'Statistics', Icon: ChartColumn },
  { to: '/settings', label: 'Settings', Icon: Settings },
]

export const MORE_TAB: NavItem = { to: '/more', label: 'More', Icon: Menu }

export function isActive(pathname: string, to: string): boolean {
  if (to === '/') return pathname === '/'
  return pathname === to || pathname.startsWith(to + '/')
}

export function isMoreActive(pathname: string): boolean {
  return pathname === '/more' || MORE_NAV.some((n) => isActive(pathname, n.to))
}
