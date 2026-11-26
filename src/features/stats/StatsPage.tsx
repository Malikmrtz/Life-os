import { useMemo, type ReactNode } from 'react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { BarChart3, CheckCheck, Flame, NotebookPen, SquareCheckBig, Target } from 'lucide-react'
import { Card, EmptyState, PageHeader, SectionHeader } from '../../components/ui/Card'
import { Heatmap } from '../../components/Heatmap'
import { useStore } from '../../store/useStore'
import { ACCENTS, habitIcon } from '../../lib/meta'
import {
  activityByDay,
  goalSummary,
  habitStats,
  monthlyProductivity,
  overallHabitRate,
  recentActivity,
  tasksCompletedPerWeek,
  weekTotals,
} from '../../lib/stats'
import { goalProgress, milestoneCounts } from '../../lib/goals'
import { formatDateLong, relativeDay } from '../../lib/dates'
import { pct, plural } from '../../lib/format'
import { useToday } from '../../lib/useNow'

const MUTED = '#9AA79E'
const GRID = '#2C3A32'
const WARN = '#E8907E'
const SECOND = '#D6B77A'

function ChartTooltip({ active, payload, label, unit }: { active?: boolean; payload?: { value: number; name?: string }[]; label?: string; unit: string }) {
  if (!active || !payload?.length) return null
  const v = payload[0].value
  return (
    <div className="rounded-xl border border-line-strong bg-elevated px-3 py-2 text-xs shadow-pop">
      <p className="text-muted">{label}</p>
      <p className="tnum mt-0.5 text-[13px] font-semibold text-ink">
        {v} {unit}
      </p>
    </div>
  )
}

/** Every chart has a text equivalent for screen readers and for anyone who prefers numbers. */
function DataTable({ caption, columns, rows }: { caption: string; columns: string[]; rows: (string | number)[][] }) {
  return (
    <details className="mt-3 text-[13px]">
      <summary className="inline-block cursor-pointer select-none rounded-lg py-1 text-muted hover:text-ink">View as table</summary>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full text-left">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="text-xs text-muted">
              {columns.map((c) => (
                <th key={c} scope="col" className="pb-1.5 pr-4 font-medium">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="tnum">
            {rows.map((r, i) => (
              <tr key={i} className="border-t border-line/60">
                {r.map((cell, j) => (
                  <td key={j} className="py-1.5 pr-4">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}

function Kpi({ label, value, sub, icon }: { label: string; value: ReactNode; sub?: string; icon: ReactNode }) {
  return (
    <div className="surface p-4">
      <div className="flex items-center gap-2 text-xs text-muted">
        {icon}
        {label}
      </div>
      <p className="tnum mt-2 text-[26px] font-semibold leading-none tracking-tight">{value}</p>
      {sub && <p className="mt-1.5 truncate text-xs text-muted">{sub}</p>}
    </div>
  )
}

export function StatsPage() {
  const data = useStore((s) => s.data)
  const today = useToday()
  const { weekStart, accent } = data.settings
  const primary = ACCENTS[accent].hex
  const second = accent === 'gold' ? ACCENTS.mint.hex : SECOND

  const weekly = useMemo(() => tasksCompletedPerWeek(data, today, weekStart, 8), [data, today, weekStart])
  const monthly = useMemo(() => monthlyProductivity(data, today, 6), [data, today])
  const habits = useMemo(() => habitStats(data.habits, today, weekStart, 30), [data.habits, today, weekStart])
  const habitRate = overallHabitRate(habits)
  const goals = useMemo(() => goalSummary(data.goals, today), [data.goals, today])
  const activity = useMemo(() => activityByDay(data), [data])
  const recent = useMemo(() => recentActivity(data, 8), [data])
  const totals = useMemo(() => weekTotals(data, today, weekStart), [data, today, weekStart])

  const totalDone = data.tasks.filter((t) => t.completed).length
  const lastWeek = weekly[weekly.length - 2]?.count ?? 0
  const thisWeek = weekly[weekly.length - 1]?.count ?? 0
  const best = habits.reduce<(typeof habits)[number] | null>((b, h) => (h.streak > (b?.streak ?? 0) ? h : b), null)
  const maxActivity = Math.max(1, ...activity.values())

  const donut = [
    { name: 'Completed', value: goals.completed, color: primary },
    { name: 'On track', value: goals.active - goals.overdue, color: second },
    { name: 'Overdue', value: goals.overdue, color: WARN },
  ].filter((s) => s.value > 0)
  const activeGoals = data.goals.filter((g) => g.status === 'active')
  const steps = activeGoals.reduce((acc, g) => ({ done: acc.done + milestoneCounts(g).done, total: acc.total + milestoneCounts(g).total }), { done: 0, total: 0 })

  const empty = data.tasks.length + data.habits.length + data.goals.length + data.notes.length === 0
  if (empty) {
    return (
      <div>
        <PageHeader title="Statistics" subtitle="Your progress over time" />
        <Card>
          <EmptyState icon={<BarChart3 size={20} aria-hidden />} title="Nothing to measure yet" message="Complete a task or check off a habit and your numbers appear here." />
        </Card>
      </div>
    )
  }

  const hasWeekly = weekly.some((w) => w.count > 0)
  const axis = { stroke: MUTED, fontSize: 11, tickLine: false, axisLine: false } as const

  return (
    <div>
      <PageHeader title="Statistics" subtitle="Calculated from the data on this device" />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi
          label="Tasks this week"
          icon={<SquareCheckBig size={14} aria-hidden />}
          value={thisWeek}
          sub={thisWeek === lastWeek ? 'Same as last week' : `${thisWeek > lastWeek ? '+' : ''}${thisWeek - lastWeek} vs last week`}
        />
        <Kpi
          label="Habits, 30 days"
          icon={<CheckCheck size={14} aria-hidden />}
          value={habitRate === null ? '–' : pct(habitRate * 100)}
          sub={`${plural(totals.habits, 'check-in')} this week`}
        />
        <Kpi
          label="Best current streak"
          icon={<Flame size={14} aria-hidden />}
          value={best ? best.streak : 0}
          sub={best && best.streak > 0 ? `${best.habit.name}, ${best.habit.frequency === 'daily' ? 'days' : 'weeks'}` : 'Start one today'}
        />
        <Kpi
          label="Goals completed"
          icon={<Target size={14} aria-hidden />}
          value={goals.completed}
          sub={goals.active ? `${goals.active} active, ${goals.averageProgress}% average` : 'No active goals'}
        />
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <Card>
          <SectionHeader title="Tasks completed per week" subtitle={`${plural(totalDone, 'task')} completed in total`} />
          {hasWeekly ? (
            <div className="h-56" role="img" aria-label={`Bar chart: tasks completed in each of the last 8 weeks. This week: ${thisWeek}.`}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weekly} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke={GRID} />
                  <XAxis dataKey="label" {...axis} interval="preserveStartEnd" />
                  <YAxis {...axis} allowDecimals={false} width={44} />
                  <Tooltip cursor={{ fill: 'rgba(154,167,158,0.08)' }} content={<ChartTooltip unit="tasks" />} labelFormatter={(l) => `Week of ${l}`} />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]} maxBarSize={30}>
                    {weekly.map((w, i) => (
                      <Cell key={w.start} fill={primary} fillOpacity={i === weekly.length - 1 ? 1 : 0.55} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState compact title="No completed tasks yet" message="Finish a task and this chart starts filling in." />
          )}
          <DataTable caption="Tasks completed per week" columns={['Week of', 'Tasks completed']} rows={weekly.map((w) => [w.label, w.count])} />
        </Card>

        <Card>
          <SectionHeader title="Monthly productivity" subtitle="Last 6 months, each measure on its own scale" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {[
              { key: 'tasks' as const, title: 'Tasks completed', color: primary },
              { key: 'habits' as const, title: 'Habit check-ins', color: second },
            ].map((m) => (
              <div key={m.key}>
                <p className="mb-1 flex items-center gap-2 text-[13px] font-medium">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: m.color }} aria-hidden />
                  {m.title}
                </p>
                <div className="h-40" role="img" aria-label={`Area chart: ${m.title.toLowerCase()} per month for the last 6 months.`}>
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={monthly} margin={{ top: 8, right: 6, left: -22, bottom: 0 }}>
                      <defs>
                        <linearGradient id={`fill-${m.key}`} x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={m.color} stopOpacity={0.28} />
                          <stop offset="100%" stopColor={m.color} stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid vertical={false} stroke={GRID} />
                      <XAxis dataKey="label" {...axis} />
                      <YAxis {...axis} allowDecimals={false} width={44} />
                      <Tooltip cursor={{ stroke: MUTED, strokeDasharray: '3 3' }} content={<ChartTooltip unit={m.key === 'tasks' ? 'tasks' : 'check-ins'} />} />
                      <Area type="monotone" dataKey={m.key} stroke={m.color} strokeWidth={2} fill={`url(#fill-${m.key})`} dot={{ r: 3, fill: m.color, stroke: '#1B2520', strokeWidth: 2 }} activeDot={{ r: 5, stroke: '#1B2520', strokeWidth: 2 }} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            ))}
          </div>
          <DataTable caption="Monthly productivity" columns={['Month', 'Tasks completed', 'Habit check-ins']} rows={monthly.map((m) => [m.label, m.tasks, m.habits])} />
        </Card>

        <Card>
          <SectionHeader title="Habit completion, last 30 days" subtitle="Share of expected check-ins you completed" />
          {habits.length === 0 ? (
            <EmptyState compact title="No habits yet" message="Add a habit to see how consistent you are." />
          ) : (
            <ul className="space-y-3.5">
              {[...habits]
                .sort((a, b) => (b.rate ?? -1) - (a.rate ?? -1))
                .map((h) => {
                  const Icon = habitIcon(h.habit.icon)
                  const value = h.rate === null ? 0 : Math.round(h.rate * 100)
                  return (
                    <li key={h.habit.id}>
                      <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
                        <span className="flex min-w-0 items-center gap-2">
                          <Icon size={15} className="shrink-0 text-muted" aria-hidden />
                          <span className="truncate font-medium">{h.habit.name}</span>
                        </span>
                        <span className="tnum shrink-0 text-[13px]">
                          <span className="font-semibold">{h.rate === null ? 'New' : `${value}%`}</span>
                          {h.rate !== null && (
                            <span className="ml-2 text-muted">
                              {h.done}/{h.expected}
                            </span>
                          )}
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-elevated" role="img" aria-label={`${h.habit.name}: ${h.rate === null ? 'not enough data yet' : `${value}%`}`}>
                        <div className="h-full rounded-full" style={{ width: `${value}%`, backgroundColor: primary }} />
                      </div>
                    </li>
                  )
                })}
            </ul>
          )}
        </Card>

        <Card>
          <SectionHeader title="Goal completion" subtitle={goals.completionRate === null ? undefined : `${pct(goals.completionRate * 100)} of your goals are complete`} />
          {donut.length === 0 ? (
            <EmptyState compact title="No goals yet" message="Add a goal and track it here." />
          ) : (
            <div className="flex flex-col items-center gap-5 sm:flex-row">
              <div className="relative h-40 w-40 shrink-0" role="img" aria-label={`Donut chart: ${goals.completed} completed, ${goals.active - goals.overdue} on track, ${goals.overdue} overdue.`}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={donut} dataKey="value" nameKey="name" innerRadius={52} outerRadius={72} paddingAngle={donut.length > 1 ? 3 : 0} stroke="none" cornerRadius={4}>
                      {donut.map((s) => (
                        <Cell key={s.name} fill={s.color} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
                  <div>
                    <p className="tnum text-[26px] font-semibold leading-none">{data.goals.length}</p>
                    <p className="mt-1 text-[11px] text-muted">{data.goals.length === 1 ? 'goal' : 'goals'}</p>
                  </div>
                </div>
              </div>
              <div className="w-full min-w-0 flex-1 space-y-4">
                <ul className="space-y-2 text-sm">
                  {donut.map((s) => (
                    <li key={s.name} className="flex items-center gap-2.5">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: s.color }} aria-hidden />
                      <span className="text-muted">{s.name}</span>
                      <span className="tnum ml-auto font-medium">{s.value}</span>
                    </li>
                  ))}
                </ul>
                {activeGoals.length > 0 && (
                  <div className="border-t border-line pt-3 text-[13px] text-muted">
                    Active goals average <span className="tnum font-medium text-ink">{goals.averageProgress}%</span>
                    {steps.total > 0 && (
                      <>
                        , with <span className="tnum font-medium text-ink">{steps.done}</span> of <span className="tnum font-medium text-ink">{steps.total}</span> milestones done
                      </>
                    )}
                    .
                  </div>
                )}
              </div>
            </div>
          )}
          {activeGoals.length > 0 && (
            <DataTable caption="Active goal progress" columns={['Goal', 'Progress']} rows={activeGoals.map((g) => [g.title, `${goalProgress(g)}%`])} />
          )}
        </Card>

        <Card className="lg:col-span-2">
          <SectionHeader title="Activity history" subtitle="Tasks completed, habit check-ins, goals finished and notes written, last 26 weeks" />
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <Heatmap
              weeks={26}
              weekStart={weekStart}
              today={today}
              getValue={(d) => (activity.get(d) ?? 0) / maxActivity}
              getLabel={(d) => `${formatDateLong(d)}: ${plural(activity.get(d) ?? 0, 'action')}`}
            />
            <div>
              <h3 className="mb-2 text-[13px] font-semibold text-muted">Most recent</h3>
              {recent.length === 0 ? (
                <p className="text-sm text-muted">Nothing yet.</p>
              ) : (
                <ul className="space-y-2.5">
                  {recent.map((a) => (
                    <li key={a.id} className="flex items-start gap-2.5 text-[13.5px]">
                      <span className="mt-0.5 shrink-0 text-muted" aria-hidden>
                        {a.kind === 'task' ? <SquareCheckBig size={15} /> : a.kind === 'habit' ? <Flame size={15} /> : a.kind === 'goal' ? <Target size={15} /> : <NotebookPen size={15} />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">{a.title}</span>
                        <span className="block text-xs text-muted">
                          {a.kind === 'task' ? 'Task completed' : a.kind === 'habit' ? 'Habit done' : a.kind === 'goal' ? 'Goal completed' : 'Note written'}, {relativeDay(a.date, today).toLowerCase()}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}
