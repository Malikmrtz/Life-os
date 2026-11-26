import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Cloud, CloudDownload, CloudUpload, LogOut, Unplug } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Field, TextInput } from '../../components/ui/Fields'
import { useStore } from '../../store/useStore'
import { ui } from '../../store/useUI'
import { sanitizeAppData } from '../../lib/sanitize'
import { summarize } from '../../lib/backup'
import * as cloud from '../../lib/cloud'

const fmt = (iso?: string | null) => (iso ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso)) : 'never')

/** Manual, explicit sync: you decide when to upload or download, so nothing is ever overwritten silently. */
export function CloudSync() {
  const [cfg, setCfg] = useState<cloud.CloudConfig | null>(() => cloud.loadConfig())
  const [user, setUser] = useState<cloud.CloudUser | null>(null)
  const [remote, setRemote] = useState<string | null | undefined>(undefined) // undefined = not checked yet
  const [meta, setMeta] = useState(cloud.loadMeta)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState('')

  const [url, setUrl] = useState('')
  const [anonKey, setAnonKey] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const run = useCallback(async <T,>(label: string, fn: () => Promise<T>): Promise<T | undefined> => {
    if (busy) return undefined
    setBusy(label)
    setError('')
    try {
      return await fn()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
      return undefined
    } finally {
      setBusy(null)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busy])

  // Restore a saved session, then look up the cloud copy.
  useEffect(() => {
    if (!cfg) return
    let cancelled = false
    void (async () => {
      try {
        const u = await cloud.getUser(cfg)
        if (cancelled) return
        setUser(u)
        if (u) setRemote(await cloud.remoteUpdatedAt(cfg, u.id))
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : '')
      }
    })()
    return () => {
      cancelled = true
    }
  }, [cfg])

  const connect = (e: FormEvent) => {
    e.preventDefault()
    const next = { url: url.trim(), anonKey: anonKey.trim() }
    const problem = cloud.validateConfig(next)
    if (problem) return setError(problem)
    try {
      cloud.saveConfig(next)
    } catch (err) {
      return setError(err instanceof Error ? err.message : 'Could not save the connection.')
    }
    setError('')
    setAnonKey('')
    setCfg(next)
  }

  const authenticate = (mode: 'in' | 'up') => {
    if (!cfg) return
    if (!email.trim() || password.length < 6) return setError('Enter your email and a password of at least 6 characters.')
    void run('auth', async () => {
      const u = mode === 'in' ? await cloud.signIn(cfg, email, password) : await cloud.signUp(cfg, email, password)
      if (!u) {
        ui.toast('Account created. Check your email to confirm it, then sign in.', { tone: 'info', sticky: true })
        return
      }
      setUser(u)
      setPassword('')
      setRemote(await cloud.remoteUpdatedAt(cfg, u.id))
      ui.toast(mode === 'in' ? 'Signed in' : 'Account created and signed in', { tone: 'success' })
    })
  }

  const doUpload = () => {
    if (!cfg || !user) return
    const send = () =>
      void run('upload', async () => {
        const at = await cloud.upload(cfg, user.id, useStore.getState().data)
        cloud.saveMeta({ lastUploadAt: at })
        setMeta(cloud.loadMeta())
        setRemote(at)
        ui.toast('Uploaded to the cloud', { tone: 'success' })
      })
    if (remote) {
      ui.confirm({
        title: 'Replace the cloud copy?',
        message: `The copy in the cloud (saved ${fmt(remote)}) will be overwritten with the data on this device.`,
        confirmLabel: 'Upload and replace',
        tone: 'danger',
        onConfirm: send,
      })
    } else send()
  }

  const doDownload = () => {
    if (!cfg || !user) return
    void run('download', async () => {
      const res = await cloud.download(cfg, user.id)
      if (!res) {
        setRemote(null)
        setError('There is no cloud copy yet. Upload first.')
        return
      }
      const { data, warnings } = sanitizeAppData(res.data)
      ui.confirm({
        title: 'Replace data on this device?',
        message: `The cloud copy (saved ${fmt(res.updatedAt)}) has ${summarize(data)}. It will replace everything on this device.${warnings.length ? ' Some invalid entries were skipped.' : ''}`,
        confirmLabel: 'Download and replace',
        tone: 'danger',
        onConfirm: () => {
          useStore.getState().replaceAll(data)
          cloud.saveMeta({ lastDownloadAt: new Date().toISOString() })
          setMeta(cloud.loadMeta())
          ui.toast('Data replaced with the cloud copy', { tone: 'success' })
        },
      })
    })
  }

  const disconnect = () =>
    ui.confirm({
      title: 'Disconnect cloud backup?',
      message: 'This removes the connection from this device and signs you out. Your cloud copy and your local data are not deleted.',
      confirmLabel: 'Disconnect',
      onConfirm: () => {
        if (cfg) void cloud.signOut(cfg).catch(() => undefined)
        cloud.clearConfig()
        setCfg(null)
        setUser(null)
        setRemote(undefined)
        setMeta({})
        setError('')
      },
    })

  if (!cfg) {
    return (
      <form onSubmit={connect} className="space-y-4" noValidate>
        <p className="text-[13.5px] leading-relaxed text-muted">
          Optional. Back up to your own free Supabase project to keep data across devices. Run <code className="rounded bg-bg px-1.5 py-0.5 text-xs text-ink">supabase/schema.sql</code> there first, then
          paste the project URL and the <strong className="font-medium text-ink">anon (public)</strong> key. Never use a secret key.
        </p>
        <Field label="Project URL">
          <TextInput inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="https://abcdxyz.supabase.co" value={url} onChange={(e) => setUrl(e.target.value)} />
        </Field>
        <Field label="Anon (public) key">
          <TextInput autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="eyJ…" value={anonKey} onChange={(e) => setAnonKey(e.target.value)} />
        </Field>
        {error && (
          <p role="alert" className="text-[13px] text-danger">
            {error}
          </p>
        )}
        <Button type="submit" variant="primary" icon={<Cloud size={17} aria-hidden />}>
          Connect
        </Button>
      </form>
    )
  }

  if (!user) {
    return (
      <div className="space-y-4">
        <p className="text-[13.5px] text-muted">
          Connected to <span className="break-all text-ink">{new URL(cfg.url).host}</span>. Sign in or create an account for your backup.
        </p>
        <Field label="Email">
          <TextInput type="email" autoComplete="email" inputMode="email" autoCapitalize="none" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Password" hint="At least 6 characters.">
          <TextInput type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        {error && (
          <p role="alert" className="text-[13px] text-danger">
            {error}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" loading={busy === 'auth'} onClick={() => authenticate('in')}>
            Sign in
          </Button>
          <Button disabled={!!busy} onClick={() => authenticate('up')}>
            Create account
          </Button>
          <Button variant="ghost" icon={<Unplug size={16} aria-hidden />} onClick={disconnect}>
            Disconnect
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <p className="text-[13.5px] text-muted">
        Signed in as <span className="break-all text-ink">{user.email}</span>
      </p>
      <dl className="grid grid-cols-1 gap-2 rounded-tile border border-line bg-bg p-3.5 text-[13px] sm:grid-cols-3">
        <div>
          <dt className="text-muted">Cloud copy</dt>
          <dd className="mt-0.5 font-medium">{remote === undefined ? 'Checking…' : remote ? fmt(remote) : 'None yet'}</dd>
        </div>
        <div>
          <dt className="text-muted">Last upload from here</dt>
          <dd className="mt-0.5 font-medium">{fmt(meta.lastUploadAt)}</dd>
        </div>
        <div>
          <dt className="text-muted">Last download</dt>
          <dd className="mt-0.5 font-medium">{fmt(meta.lastDownloadAt)}</dd>
        </div>
      </dl>
      {error && (
        <p role="alert" className="text-[13px] text-danger">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button variant="primary" loading={busy === 'upload'} disabled={!!busy} icon={<CloudUpload size={17} aria-hidden />} onClick={doUpload}>
          Upload this device
        </Button>
        <Button loading={busy === 'download'} disabled={!!busy} icon={<CloudDownload size={17} aria-hidden />} onClick={doDownload}>
          Download cloud copy
        </Button>
        <Button
          variant="ghost"
          icon={<LogOut size={16} aria-hidden />}
          disabled={!!busy}
          onClick={() =>
            void run('signout', async () => {
              await cloud.signOut(cfg)
              setUser(null)
              setRemote(undefined)
            })
          }
        >
          Sign out
        </Button>
        <Button variant="ghost" icon={<Unplug size={16} aria-hidden />} onClick={disconnect}>
          Disconnect
        </Button>
      </div>
    </div>
  )
}
