import type { WidgetId } from '../types'

export const WIDGET_META: Record<WidgetId, { label: string; description: string }> = {
  overview: { label: 'Daily overview', description: 'Progress, focus and the last 7 days' },
  tasks: { label: "Today's tasks", description: 'What is due today, with quick add' },
  habits: { label: 'Habit tracker', description: 'One-tap check-ins and streaks' },
  events: { label: 'Upcoming events', description: 'The next things on your calendar' },
  goals: { label: 'Goals', description: 'Progress on your active goals' },
  quick: { label: 'Quick actions', description: 'Shortcuts to add anything' },
}
