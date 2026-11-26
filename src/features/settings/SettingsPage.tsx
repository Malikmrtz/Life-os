import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Check, Download, HardDrive, Share, Smartphone, SlidersHorizontal, Trash2, Upload } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Field, Segmented, Select, TextInput } from '../../components/ui/Fields'
import { Avatar, SaveStatus } from '../../components/layout/Brand'
import { hasDemoData, useStore } from '../../store/useStore'
import { ui } from '../../store/useUI'
import { ACCENTS, CURRENCIES } from '../../lib/meta'
import { buildExport, downloadText, exportFilename, MAX_IMPORT_BYTES, parseImport, summarize } from '../../lib/backup'
import { useInstall } from '../../lib/install'
import { formatMoney } from '../../lib/format'
import type { AccentKey } from '../../types'
import { CloudSync } from './CloudSync'

function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <Card className="mb-4">
      <h2 className="text-[16px] font-semibold">{title}</h2>
      {description && <p className="mt-1 text-[13.5px] leading-relaxed text-muted">{description}</p>}
      <div className="mt-4">{children}</div>
    </Card>
  )
}

function Row({ title, description, action }: { title: string; description: string; action: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="text-sm font-medium">{title}</p>
        <p className="mt-0.5 text-[13px] leading-relaxed text-muted">{description}</p>
      </div>
      <div className="shrink-0">{action}</div>
    </div>
  )
}

export function SettingsPage() {
  const data = useStore((s) => s.data)
  const { settings } = data
  const install = useInstall()
  const fileRef = useRef<HTMLInputElement>(null)

  const [name, setName] = useState(settings.name)
  const [nameError, setNameError] = useState('')
  const [importing, setImporting] = useState(false)

  const saveName = (e: FormEvent) => {
    e.preventDefault()
    const next = name.trim().replace(/\s+/g, ' ')
    if (next.length > 40) return setNameError('Keep your name under 40 characters.')
    setNameError('')
    useStore.getState().updateSettings({ name: next })
    setName(next)
    ui.toast(next ? 'Name updated' : 'Name removed', { tone: 'success' })
  }

  const exportData = () => {
    try {
      downloadText(exportFilename(), buildExport(useStore.getState().data))
      ui.toast('Backup file created. Check your downloads.', { tone: 'success' })
    } catch (err) {
      ui.toast(err instanceof Error ? err.message : 'Could not create the backup file.', { tone: 'error' })
    }
  }

  const onFile = async (file: File | undefined) => {
    if (fileRef.current) fileRef.current.value = '' // lets you pick the same file again
    if (!file || importing) return
    if (file.size > MAX_IMPORT_BYTES) return ui.toast('That file is too large to be a LIFE OS backup.', { tone: 'error' })
    setImporting(true)
    try {
      const { data: incoming, warnings } = parseImport(await file.text())
      ui.confirm({
        title: 'Replace all data with this backup?',
        message: `The file contains ${summarize(incoming)}. This replaces everything currently on this device. Export first if you want to keep it.${
          warnings.length ? ` Note: ${warnings.slice(0, 2).join(' ')}` : ''
        }`,
        confirmLabel: 'Import and replace',
        tone: 'danger',
        onConfirm: () => {
          // Keep the preferences you set on this device unless the file brings its own.
          useStore.getState().replaceAll(incoming)
          ui.toast(`Imported ${summarize(incoming)}`, { tone: 'success' })
        },
      })
    } catch (err) {
      ui.toast(err instanceof Error ? err.message : 'Could not read that file.', { tone: 'error', sticky: true })
    } finally {
      setImporting(false)
    }
  }

  const total = data.tasks.length + data.habits.length + data.goals.length + data.events.length + data.notes.length

  return (
    <div>
      <header className="mb-5">
        <h1 className="text-[26px] font-semibold leading-tight tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-muted">Everything is stored on this device unless you turn on cloud backup.</p>
      </header>

      <Section title="Profile">
        <form onSubmit={saveName} className="flex items-start gap-4" noValidate>
          <Avatar name={name} size={56} />
          <div className="min-w-0 flex-1 space-y-3">
            <Field label="Your name" error={nameError}>
              <TextInput value={name} maxLength={60} autoComplete="given-name" placeholder="What should LIFE OS call you?" onChange={(e) => setName(e.target.value)} />
            </Field>
            <Button type="submit" variant="primary" size="sm" disabled={name.trim().replace(/\s+/g, ' ') === settings.name}>
              Save name
            </Button>
          </div>
        </form>
      </Section>

      <Section title="Appearance and preferences">
        <div className="space-y-5">
          <div>
            <p className="label">Accent color</p>
            <div role="radiogroup" aria-label="Accent color" className="flex flex-wrap gap-3">
              {(Object.keys(ACCENTS) as AccentKey[]).map((k) => {
                const active = settings.accent === k
                return (
                  <button
                    key={k}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    aria-label={ACCENTS[k].label}
                    onClick={() => useStore.getState().updateSettings({ accent: k })}
                    className={`grid h-11 w-11 place-items-center rounded-full border-2 transition active:scale-95 ${active ? 'border-ink' : 'border-transparent'}`}
                  >
                    <span className="grid h-8 w-8 place-items-center rounded-full text-[#0E1A13]" style={{ backgroundColor: ACCENTS[k].hex }}>
                      {active && <Check size={17} strokeWidth={3.2} aria-hidden />}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Currency" hint={`Used for money goals, for example ${formatMoney(1250.5, settings.currency)}.`}>
              <Select value={settings.currency} onChange={(e) => useStore.getState().updateSettings({ currency: e.target.value })}>
                {CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </Select>
            </Field>
            <div>
              <p className="label">Week starts on</p>
              <Segmented
                label="Week starts on"
                value={String(settings.weekStart) as '0' | '1'}
                onChange={(v) => useStore.getState().updateSettings({ weekStart: v === '0' ? 0 : 1 })}
                options={[
                  { value: '1', label: 'Monday' },
                  { value: '0', label: 'Sunday' },
                ]}
              />
              <p className="mt-1.5 text-xs text-muted">Affects weekly habits, calendar and charts.</p>
            </div>
          </div>
        </div>
      </Section>

      <Section title="Home screen">
        <Row
          title="Reorder or hide sections"
          description="Choose which sections appear on Home and in what order."
          action={
            <Button icon={<SlidersHorizontal size={16} aria-hidden />} onClick={() => ui.openCustomize()}>
              Customize Home
            </Button>
          }
        />
      </Section>

      <Section title="Install on your phone" description="LIFE OS is a web app. Installing it adds an icon to your home screen and lets it open full screen and work offline. It is not an app store download.">
        {install.standalone ? (
          <p className="flex items-center gap-2 text-sm text-accent">
            <Check size={17} aria-hidden /> You are using the installed app.
          </p>
        ) : install.canPrompt ? (
          <Button
            variant="primary"
            icon={<Smartphone size={17} aria-hidden />}
            onClick={async () => {
              const outcome = await install.prompt()
              if (outcome === 'accepted') ui.toast('Installing LIFE OS…', { tone: 'success' })
            }}
          >
            Install LIFE OS
          </Button>
        ) : install.ios ? (
          <p className="flex items-start gap-2 text-[13.5px] leading-relaxed text-muted">
            <Share size={16} className="mt-0.5 shrink-0 text-accent" aria-hidden />
            <span>
              In Safari, tap the <strong className="font-medium text-ink">Share</strong> button, then <strong className="font-medium text-ink">Add to Home Screen</strong>.
            </span>
          </p>
        ) : (
          <p className="text-[13.5px] leading-relaxed text-muted">
            Open this page in Chrome or Edge and use the browser menu, then <strong className="font-medium text-ink">Install app</strong> (or <strong className="font-medium text-ink">Add to Home screen</strong> on Android).
            This browser has not offered an install prompt.
          </p>
        )}
      </Section>

      <Section title="Your data" description="Stored in this browser on this device. Export a backup regularly, especially before clearing browser data.">
        <div className="mb-4 flex items-center gap-2.5 rounded-tile border border-line bg-bg px-3.5 py-3">
          <HardDrive size={17} className="shrink-0 text-muted" aria-hidden />
          <div className="min-w-0 text-[13px]">
            <p className="font-medium">{total === 0 ? 'Empty' : summarize(data)}</p>
            <SaveStatus />
          </div>
        </div>
        <div className="divide-y divide-line/60">
          <Row
            title="Export backup"
            description="Download everything as a JSON file you can keep or import on another device."
            action={
              <Button icon={<Download size={16} aria-hidden />} onClick={exportData}>
                Export
              </Button>
            }
          />
          <Row
            title="Import backup"
            description="Restore from a LIFE OS backup file. It replaces the data on this device, after you confirm."
            action={
              <>
                <input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" aria-label="Choose a backup file" tabIndex={-1} onChange={(e) => void onFile(e.target.files?.[0])} />
                <Button icon={<Upload size={16} aria-hidden />} loading={importing} onClick={() => fileRef.current?.click()}>
                  Import
                </Button>
              </>
            }
          />
          {hasDemoData(data) && (
            <Row
              title="Remove sample data"
              description="Deletes only the sample tasks, habits, goals, events and notes. Your own items stay."
              action={
                <Button
                  onClick={() =>
                    ui.confirm({
                      title: 'Remove sample data?',
                      message: 'Only the sample items are deleted. Anything you created yourself stays.',
                      confirmLabel: 'Remove sample data',
                      tone: 'danger',
                      onConfirm: () => {
                        useStore.getState().clearDemo()
                        ui.toast('Sample data removed', { tone: 'success' })
                      },
                    })
                  }
                >
                  Remove
                </Button>
              }
            />
          )}
          <Row
            title="Reset to sample data"
            description="Replaces everything with fresh sample data. Good for trying the app again."
            action={
              <Button
                onClick={() =>
                  ui.confirm({
                    title: 'Reset to sample data?',
                    message: 'This deletes everything you have added and loads the sample data again. Export a backup first if you want to keep your data.',
                    confirmLabel: 'Reset to sample data',
                    tone: 'danger',
                    onConfirm: () => {
                      useStore.getState().resetToDemo()
                      ui.toast('Sample data loaded', { tone: 'success' })
                    },
                  })
                }
              >
                Reset
              </Button>
            }
          />
          <Row
            title="Erase everything"
            description="Permanently deletes all tasks, habits, goals, events and notes from this device. Your settings stay."
            action={
              <Button
                variant="danger"
                icon={<Trash2 size={16} aria-hidden />}
                disabled={total === 0}
                onClick={() =>
                  ui.confirm({
                    title: 'Erase all data?',
                    message: `This permanently deletes ${summarize(data)} from this device. It cannot be undone.`,
                    confirmLabel: 'Erase everything',
                    tone: 'danger',
                    onConfirm: () => {
                      useStore.getState().wipeAll()
                      ui.toast('All data erased', { tone: 'success' })
                    },
                  })
                }
              >
                Erase
              </Button>
            }
          />
        </div>
      </Section>

      <Section title="Cloud backup (optional)">
        <CloudSync />
      </Section>

      <p className="px-1 pb-2 text-center text-xs text-muted">LIFE OS 1.0, runs entirely in your browser.</p>
    </div>
  )
}
