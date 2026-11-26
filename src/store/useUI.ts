import { create } from 'zustand'
import type { ISODate, Task } from '../types'

export type SheetState =
  | { kind: 'task'; id?: string; defaults?: Partial<Pick<Task, 'dueDate' | 'dueTime' | 'category' | 'priority' | 'title'>> }
  | { kind: 'habit'; id?: string }
  | { kind: 'habitDetail'; id: string }
  | { kind: 'goal'; id?: string }
  | { kind: 'goalDetail'; id: string }
  | { kind: 'event'; id?: string; date?: ISODate }
  | { kind: 'customize' }
  | { kind: 'notifications' }

export interface ConfirmState {
  title: string
  message: string
  confirmLabel: string
  tone?: 'danger' | 'default'
  onConfirm: () => void
}

export interface Toast {
  id: number
  message: string
  tone: 'success' | 'error' | 'info'
  action?: { label: string; run: () => void }
  /** Sticky toasts stay until dismissed (used for errors and update prompts). */
  sticky?: boolean
}

interface UIState {
  sheet: SheetState | null
  /** Sheets can open on top of one another (e.g. edit from a detail sheet). */
  stack: SheetState[]
  /** Changes whenever a different sheet opens, so forms always start fresh. */
  seq: number
  confirm: ConfirmState | null
  toasts: Toast[]
  openSheet: (s: SheetState) => void
  closeSheet: () => void
  askConfirm: (c: ConfirmState) => void
  closeConfirm: () => void
  toast: (message: string, opts?: Partial<Omit<Toast, 'id' | 'message'>>) => number
  dismissToast: (id: number) => void
}

let toastId = 1

export const useUI = create<UIState>((set, get) => ({
  sheet: null,
  stack: [],
  seq: 0,
  confirm: null,
  toasts: [],
  openSheet: (s) => set((st) => ({ stack: st.sheet ? [...st.stack, st.sheet] : st.stack, sheet: s, seq: st.seq + 1 })),
  closeSheet: () =>
    set((st) => {
      const prev = st.stack[st.stack.length - 1] ?? null
      // Keep the same instance while closing to nothing so the exit animation can play.
      return { sheet: prev, stack: st.stack.slice(0, -1), seq: prev ? st.seq + 1 : st.seq }
    }),
  askConfirm: (c) => set({ confirm: c }),
  closeConfirm: () => set({ confirm: null }),
  toast: (message, opts = {}) => {
    const id = toastId++
    set((st) => ({ toasts: [...st.toasts.slice(-2), { id, message, tone: 'info', ...opts }] }))
    if (!opts.sticky) setTimeout(() => get().dismissToast(id), opts.action ? 6000 : 3200)
    return id
  },
  dismissToast: (id) => set((st) => ({ toasts: st.toasts.filter((t) => t.id !== id) })),
}))

export const ui = {
  openTask: (id?: string, defaults?: Extract<SheetState, { kind: 'task' }>['defaults']) => useUI.getState().openSheet({ kind: 'task', id, defaults }),
  openHabit: (id?: string) => useUI.getState().openSheet({ kind: 'habit', id }),
  openHabitDetail: (id: string) => useUI.getState().openSheet({ kind: 'habitDetail', id }),
  openGoal: (id?: string) => useUI.getState().openSheet({ kind: 'goal', id }),
  openGoalDetail: (id: string) => useUI.getState().openSheet({ kind: 'goalDetail', id }),
  openEvent: (id?: string, date?: ISODate) => useUI.getState().openSheet({ kind: 'event', id, date }),
  openCustomize: () => useUI.getState().openSheet({ kind: 'customize' }),
  openNotifications: () => useUI.getState().openSheet({ kind: 'notifications' }),
  confirm: (c: ConfirmState) => useUI.getState().askConfirm(c),
  toast: (message: string, opts?: Partial<Omit<Toast, 'id' | 'message'>>) => useUI.getState().toast(message, opts),
}
