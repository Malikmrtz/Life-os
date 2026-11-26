import { loadStored, requestPersistentStorage, saveStored, writeExitMirror } from '../lib/storage'
import { sanitizeAppData } from '../lib/sanitize'
import { buildDemoData, useStore } from './useStore'

/**
 * Loads saved data before the app renders, then writes every change back to the device.
 * The save status in the store ("saving" / "idle" / "error") reflects what really happened:
 * the UI only says "Saved" after the write resolved.
 */

let timer: ReturnType<typeof setTimeout> | null = null
let inFlight = false
let dirty = false

async function flush() {
  if (inFlight) {
    dirty = true
    return
  }
  inFlight = true
  dirty = false
  const { _setPersist } = useStore.getState()
  try {
    await saveStored(useStore.getState().data)
    // Only report "saved" if nothing newer is waiting to be written.
    if (!dirty && timer === null) _setPersist({ status: 'idle', lastSavedAt: Date.now(), error: null })
  } catch (err) {
    _setPersist({ status: 'error', error: err instanceof Error ? err.message : 'Could not save your data.' })
  } finally {
    inFlight = false
    if (dirty) void flush()
  }
}

function schedule() {
  useStore.getState()._setPersist({ status: 'saving' })
  if (timer) clearTimeout(timer)
  timer = setTimeout(() => {
    timer = null
    void flush()
  }, 250)
}

export async function bootStore(): Promise<{ firstRun: boolean; warnings: string[] }> {
  const stored = await loadStored()
  let firstRun = false
  let warnings: string[] = []
  const hydrate = useStore.getState()._hydrate

  if (stored) {
    try {
      const result = sanitizeAppData(stored)
      hydrate(result.data)
      warnings = result.warnings
    } catch {
      // Unreadable saved data: start from demo data rather than a blank crash. The user can import a backup.
      hydrate(buildDemoData())
      firstRun = true
      warnings = ['Your saved data could not be read, so sample data was loaded. Import a backup from Settings to restore it.']
    }
  } else {
    hydrate(buildDemoData())
    firstRun = true
  }

  // Save the first-run demo set right away, then watch for changes.
  if (firstRun) await flush()
  useStore.subscribe((state, prev) => {
    if (state.data !== prev.data && state.ready) schedule()
  })

  // Make sure unsaved edits are written when the tab is hidden or closed.
  const flushNow = () => {
    if (timer || inFlight) writeExitMirror(useStore.getState().data) // sync safety net, see lib/storage.ts
    if (timer) {
      clearTimeout(timer)
      timer = null
      void flush()
    }
  }
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && flushNow())
  window.addEventListener('pagehide', flushNow)

  void requestPersistentStorage()
  return { firstRun, warnings }
}

export function retrySave() {
  void flush()
}
