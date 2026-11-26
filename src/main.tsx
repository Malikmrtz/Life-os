import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import './index.css'
import { App } from './App'
import { bootStore } from './store/persistence'
import { useStore } from './store/useStore'
import { ui } from './store/useUI'
import { applyAccent } from './lib/meta'
import './lib/install'

async function start() {
  const root = document.getElementById('root')!
  try {
    const { warnings } = await bootStore()
    applyAccent(useStore.getState().data.settings.accent)
    createRoot(root).render(
      <StrictMode>
        <App />
      </StrictMode>,
    )
    if (warnings.length) ui.toast(warnings.slice(0, 2).join(' '), { tone: 'info', sticky: true })
  } catch (err) {
    root.innerHTML = ''
    const p = document.createElement('p')
    p.style.cssText = 'color:#F2F4EE;font:15px system-ui;padding:2rem;max-width:30rem;margin:auto'
    p.textContent = `LIFE OS could not start: ${err instanceof Error ? err.message : 'unknown error'}. Reload the page to try again.`
    root.appendChild(p)
    console.error(err)
  }
}

void start()

// Offline support. "prompt" mode: a new version never replaces the page while you are in the middle of something.
if (import.meta.env.PROD) {
  const updateSW = registerSW({
    onNeedRefresh() {
      ui.toast('A new version of LIFE OS is ready.', { sticky: true, action: { label: 'Reload', run: () => void updateSW(true) } })
    },
    onOfflineReady() {
      ui.toast('LIFE OS now works offline.', { tone: 'success' })
    },
  })
}
