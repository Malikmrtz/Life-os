import type { AppData } from '../types'
import { sanitizeAppData } from './sanitize'

export const MAX_IMPORT_BYTES = 20 * 1024 * 1024

export function buildExport(data: AppData): string {
  return JSON.stringify({ app: 'life-os', version: 1, exportedAt: new Date().toISOString(), data }, null, 2)
}

export function downloadText(filename: string, text: string, mime = 'application/json') {
  const url = URL.createObjectURL(new Blob([text], { type: mime }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  // Give the browser a moment to start the download before releasing the file.
  window.setTimeout(() => URL.revokeObjectURL(url), 4000)
}

/** Accepts a LIFE OS export file (wrapped) or a bare data object. Throws a readable Error when it is not usable. */
export function parseImport(text: string): { data: AppData; warnings: string[] } {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new Error('That file is not valid JSON, so it cannot be a LIFE OS backup.')
  }
  const wrapped = typeof parsed === 'object' && parsed !== null && (parsed as { app?: unknown }).app === 'life-os' && 'data' in parsed
  return sanitizeAppData(wrapped ? (parsed as { data: unknown }).data : parsed)
}

export function summarize(data: AppData): string {
  const n = (count: number, one: string, many = one + 's') => `${count} ${count === 1 ? one : many}`
  return [n(data.tasks.length, 'task'), n(data.habits.length, 'habit'), n(data.goals.length, 'goal'), n(data.events.length, 'event'), n(data.notes.length, 'note')].join(', ')
}

export function exportFilename(): string {
  const d = new Date()
  const pad = (x: number) => String(x).padStart(2, '0')
  return `life-os-backup-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.json`
}
