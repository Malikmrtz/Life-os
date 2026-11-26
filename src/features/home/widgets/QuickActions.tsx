import { CalendarPlus, Flame, NotebookPen, Plus, SquareCheckBig, Target, type LucideIcon } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Card, SectionHeader } from '../../../components/ui/Card'
import { ui } from '../../../store/useUI'
import { createNoteAndOpen } from '../../notes/actions'
import { useToday } from '../../../lib/useNow'

export function QuickActions() {
  const navigate = useNavigate()
  const today = useToday()
  const actions: { label: string; aria: string; Icon: LucideIcon; run: () => void }[] = [
    { label: 'Task', aria: 'Add task', Icon: SquareCheckBig, run: () => ui.openTask() },
    { label: 'Note', aria: 'Add note', Icon: NotebookPen, run: () => createNoteAndOpen(navigate) },
    { label: 'Event', aria: 'Add event', Icon: CalendarPlus, run: () => ui.openEvent(undefined, today) },
    { label: 'Habit', aria: 'Add habit', Icon: Flame, run: () => ui.openHabit() },
    { label: 'Goal', aria: 'Add goal', Icon: Target, run: () => ui.openGoal() },
  ]
  return (
    <Card>
      <SectionHeader title="Quick actions" />
      <div className="grid grid-cols-5 gap-2">
        {actions.map(({ label, aria, Icon, run }) => (
          <button
            key={label}
            type="button"
            aria-label={aria}
            onClick={run}
            className="group flex flex-col items-center gap-2 rounded-tile border border-line bg-bg px-1 py-3.5 text-[12px] font-medium text-muted transition hover:border-line-strong hover:text-ink active:scale-[0.97]"
          >
            <span className="relative grid h-10 w-10 place-items-center rounded-xl bg-elevated text-accent transition-colors group-hover:bg-accent/15">
              <Icon size={20} aria-hidden />
              <span className="absolute -right-1 -top-1 grid h-4 w-4 place-items-center rounded-full bg-accent text-[#0E1A13]" aria-hidden>
                <Plus size={11} strokeWidth={3.5} />
              </span>
            </span>
            {label}
          </button>
        ))}
      </div>
    </Card>
  )
}
