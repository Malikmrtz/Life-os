import { Reorder } from 'framer-motion'
import { ArrowDown, ArrowUp, Eye, EyeOff, GripVertical } from 'lucide-react'
import { Sheet } from '../ui/Sheet'
import { Button, IconButton } from '../ui/Button'
import { useStore } from '../../store/useStore'
import { ui, useUI } from '../../store/useUI'
import { WIDGET_META } from '../../lib/widgets'
import { DEFAULT_WIDGETS, type WidgetPref } from '../../types'

/** Reorder by dragging the grip, or with the arrow buttons (keyboard and screen-reader friendly). */
export function CustomizeSheet({ open }: { open: boolean }) {
  const close = useUI((s) => s.closeSheet)
  const widgets = useStore((s) => s.data.settings.widgets)
  const setWidgets = useStore((s) => s.setWidgets)

  const move = (index: number, dir: -1 | 1) => {
    const next = [...widgets]
    const target = index + dir
    if (target < 0 || target >= next.length) return
    ;[next[index], next[target]] = [next[target], next[index]]
    setWidgets(next)
  }
  const toggle = (id: WidgetPref['id']) => {
    const w = widgets.find((x) => x.id === id)
    if (!w) return
    // Keep at least one widget visible so the home screen is never empty.
    if (w.visible && widgets.filter((x) => x.visible).length === 1) {
      ui.toast('Keep at least one section visible on Home.', { tone: 'info' })
      return
    }
    setWidgets(widgets.map((x) => (x.id === id ? { ...x, visible: !x.visible } : x)))
  }

  return (
    <Sheet
      open={open}
      onClose={close}
      title="Customize Home"
      description="Drag to reorder, or use the arrows. Hidden sections keep their data."
      footer={
        <div className="flex gap-2.5">
          <Button full onClick={() => setWidgets(DEFAULT_WIDGETS.map((w) => ({ ...w })))}>
            Reset layout
          </Button>
          <Button full variant="primary" onClick={close}>
            Done
          </Button>
        </div>
      }
    >
      <Reorder.Group axis="y" values={widgets} onReorder={setWidgets} className="space-y-2">
        {widgets.map((w, i) => (
          <Reorder.Item
            key={w.id}
            value={w}
            className="flex items-center gap-1 rounded-tile border border-line bg-bg py-1.5 pl-1.5 pr-1"
            whileDrag={{ scale: 1.02, boxShadow: '0 10px 30px rgba(0,0,0,0.4)', zIndex: 5 }}
          >
            <span className="grid h-11 w-8 shrink-0 cursor-grab touch-none place-items-center text-muted active:cursor-grabbing" aria-hidden>
              <GripVertical size={18} />
            </span>
            <div className={`min-w-0 flex-1 px-1 ${w.visible ? '' : 'opacity-50'}`}>
              <p className="truncate text-sm font-medium text-ink">{WIDGET_META[w.id].label}</p>
              <p className="truncate text-xs text-muted">{WIDGET_META[w.id].description}</p>
            </div>
            <IconButton label={`Move ${WIDGET_META[w.id].label} up`} size="sm" disabled={i === 0} onClick={() => move(i, -1)}>
              <ArrowUp size={16} aria-hidden />
            </IconButton>
            <IconButton label={`Move ${WIDGET_META[w.id].label} down`} size="sm" disabled={i === widgets.length - 1} onClick={() => move(i, 1)}>
              <ArrowDown size={16} aria-hidden />
            </IconButton>
            <IconButton
              label={w.visible ? `Hide ${WIDGET_META[w.id].label}` : `Show ${WIDGET_META[w.id].label}`}
              size="sm"
              active={w.visible}
              onClick={() => toggle(w.id)}
            >
              {w.visible ? <Eye size={17} aria-hidden /> : <EyeOff size={17} aria-hidden />}
            </IconButton>
          </Reorder.Item>
        ))}
      </Reorder.Group>
    </Sheet>
  )
}
