import { useMemo } from 'react'
import { Plus, Target } from 'lucide-react'
import { Card, EmptyState, SectionHeader } from '../../../components/ui/Card'
import { Button } from '../../../components/ui/Button'
import { ProgressBar } from '../../../components/ui/Progress'
import { useStore } from '../../../store/useStore'
import { ui } from '../../../store/useUI'
import { CATEGORY_META } from '../../../lib/meta'
import { goalProgress, isGoalOverdue, milestoneCounts } from '../../../lib/goals'
import { dueLabel } from '../../../lib/dates'
import { useToday } from '../../../lib/useNow'

export function GoalsWidget() {
  const goals = useStore((s) => s.data.goals)
  const today = useToday()
  const active = useMemo(
    () => goals.filter((g) => g.status === 'active').sort((a, b) => (a.targetDate ?? '9999').localeCompare(b.targetDate ?? '9999')),
    [goals],
  )

  return (
    <Card>
      <SectionHeader title="Goals" subtitle={active.length ? `${active.length} active` : undefined} to="/goals" toLabel="All goals" />
      {active.length === 0 ? (
        <EmptyState
          compact
          icon={<Target size={20} aria-hidden />}
          title="No active goals"
          message="Pick something worth working toward and break it into steps."
          action={
            <Button size="sm" variant="primary" icon={<Plus size={16} aria-hidden />} onClick={() => ui.openGoal()}>
              Add goal
            </Button>
          }
        />
      ) : (
        <ul className="-mx-1 space-y-1">
          {active.slice(0, 3).map((g) => {
            const progress = goalProgress(g)
            const cat = CATEGORY_META[g.category]
            const counts = milestoneCounts(g)
            const overdue = isGoalOverdue(g, today)
            return (
              <li key={g.id}>
                <button type="button" onClick={() => ui.openGoalDetail(g.id)} className="w-full rounded-tile px-2 py-3 text-left hover:bg-elevated/60">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="min-w-0 truncate text-[15px] font-medium">{g.title}</p>
                    <p className="tnum shrink-0 text-sm font-semibold">{progress}%</p>
                  </div>
                  <div className="mt-2">
                    <ProgressBar value={progress} color={cat.color} label={`${g.title} progress`} />
                  </div>
                  <p className="mt-2 flex flex-wrap gap-x-3 text-xs text-muted">
                    <span className={overdue ? 'font-medium text-danger' : ''}>{g.targetDate ? dueLabel(g.targetDate, today) : 'No deadline'}</span>
                    {counts.total > 0 && (
                      <span className="tnum">
                        {counts.done} of {counts.total} milestones
                      </span>
                    )}
                  </p>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </Card>
  )
}
