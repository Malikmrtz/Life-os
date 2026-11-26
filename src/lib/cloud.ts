import type { SupabaseClient } from '@supabase/supabase-js'
import type { AppData } from '../types'

/**
 * Optional cloud backup through Supabase. LIFE OS works fully without it; nothing here runs unless
 * you enter a project URL and its public "anon" key in Settings.
 *
 * Security notes:
 *  - The anon key is designed to be public. Row Level Security (supabase/schema.sql) is what protects your data.
 *  - A "service_role" key is a secret and is rejected on sight: it must never live in a web app.
 *  - supabase-js is loaded on demand, so people who never use sync never download it.
 */

export interface CloudConfig {
  url: string
  anonKey: string
}

export interface CloudMeta {
  lastUploadAt?: string
  lastDownloadAt?: string
}

const CONFIG_KEY = 'life-os:cloud-config'
const META_KEY = 'life-os:cloud-meta'
export const TABLE = 'life_os_backups'

function readJSON<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

/** Optional build-time defaults (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY). Both values are public by design. */
function envConfig(): CloudConfig | null {
  const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
  return url && anonKey ? { url, anonKey } : null
}

export function loadConfig(): CloudConfig | null {
  const stored = readJSON<CloudConfig>(CONFIG_KEY)
  if (stored?.url && stored?.anonKey) return stored
  return envConfig()
}

export function saveConfig(cfg: CloudConfig) {
  try {
    localStorage.setItem(CONFIG_KEY, JSON.stringify(cfg))
  } catch {
    throw new Error('Could not store the connection on this device. Storage may be blocked.')
  }
}

export function clearConfig() {
  try {
    localStorage.removeItem(CONFIG_KEY)
    localStorage.removeItem(META_KEY)
  } catch {
    /* nothing to clear */
  }
  client = null
  clientKey = ''
}

export const loadMeta = (): CloudMeta => readJSON<CloudMeta>(META_KEY) ?? {}
export function saveMeta(patch: CloudMeta) {
  try {
    localStorage.setItem(META_KEY, JSON.stringify({ ...loadMeta(), ...patch }))
  } catch {
    /* timestamps are informational only */
  }
}

function jwtRole(token: string): string | null {
  try {
    const payload = token.split('.')[1]
    const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'))
    return (JSON.parse(json) as { role?: string }).role ?? null
  } catch {
    return null
  }
}

/** Returns a message when the connection details cannot be right, otherwise null. */
export function validateConfig(cfg: CloudConfig): string | null {
  let url: URL
  try {
    url = new URL(cfg.url.trim())
  } catch {
    return 'Enter the project URL, like https://abcdxyz.supabase.co'
  }
  if (url.protocol !== 'https:' && url.hostname !== 'localhost') return 'The project URL must start with https://'
  const key = cfg.anonKey.trim()
  if (key.length < 20) return 'Paste the full anon (public) key from your Supabase project settings.'
  const role = jwtRole(key)
  if (role === 'service_role') return 'That is a secret service_role key. Never put it in a web app. Use the anon (public) key instead.'
  if (key.startsWith('sb_secret_')) return 'That is a secret key. Never put it in a web app. Use the publishable (public) key instead.'
  return null
}

let client: SupabaseClient | null = null
let clientKey = ''

async function getClient(cfg: CloudConfig): Promise<SupabaseClient> {
  const key = `${cfg.url}|${cfg.anonKey}`
  if (client && clientKey === key) return client
  const { createClient } = await import('@supabase/supabase-js')
  client = createClient(cfg.url.trim(), cfg.anonKey.trim(), {
    auth: { persistSession: true, autoRefreshToken: true, storageKey: 'life-os-supabase-auth' },
  })
  clientKey = key
  return client
}

/** Turns library and network errors into something a person can act on. */
export function explain(err: unknown): Error {
  const e = err as { message?: string; code?: string; status?: number } | null
  const msg = e?.message ?? 'Something went wrong.'
  if (e?.code === 'PGRST205' || e?.code === '42P01' || /could not find the table|relation .* does not exist/i.test(msg)) {
    return new Error(`The ${TABLE} table does not exist yet. Run supabase/schema.sql in your Supabase project's SQL editor, then try again.`)
  }
  if (/failed to fetch|networkerror|load failed|network request failed/i.test(msg)) {
    return new Error('Could not reach Supabase. Check the project URL and your internet connection.')
  }
  if (/invalid login credentials/i.test(msg)) return new Error('Wrong email or password.')
  if (/email not confirmed/i.test(msg)) return new Error('Confirm your email first (check your inbox), then sign in.')
  if (/already registered/i.test(msg)) return new Error('That email already has an account. Sign in instead.')
  return new Error(msg)
}

export interface CloudUser {
  id: string
  email: string
}

export async function getUser(cfg: CloudConfig): Promise<CloudUser | null> {
  try {
    const sb = await getClient(cfg)
    const { data } = await sb.auth.getSession()
    const u = data.session?.user
    return u ? { id: u.id, email: u.email ?? '' } : null
  } catch (err) {
    throw explain(err)
  }
}

export async function signIn(cfg: CloudConfig, email: string, password: string): Promise<CloudUser> {
  try {
    const sb = await getClient(cfg)
    const { data, error } = await sb.auth.signInWithPassword({ email: email.trim(), password })
    if (error) throw error
    return { id: data.user.id, email: data.user.email ?? email }
  } catch (err) {
    throw explain(err)
  }
}

/** Returns the user when signed in immediately, or null when the project requires email confirmation first. */
export async function signUp(cfg: CloudConfig, email: string, password: string): Promise<CloudUser | null> {
  try {
    const sb = await getClient(cfg)
    const { data, error } = await sb.auth.signUp({ email: email.trim(), password })
    if (error) throw error
    return data.session && data.user ? { id: data.user.id, email: data.user.email ?? email } : null
  } catch (err) {
    throw explain(err)
  }
}

export async function signOut(cfg: CloudConfig) {
  try {
    const sb = await getClient(cfg)
    await sb.auth.signOut()
  } catch (err) {
    throw explain(err)
  }
}

export async function remoteUpdatedAt(cfg: CloudConfig, userId: string): Promise<string | null> {
  try {
    const sb = await getClient(cfg)
    const { data, error } = await sb.from(TABLE).select('updated_at').eq('user_id', userId).maybeSingle()
    if (error) throw error
    return data ? (data.updated_at as string) : null
  } catch (err) {
    throw explain(err)
  }
}

export async function upload(cfg: CloudConfig, userId: string, data: AppData): Promise<string> {
  try {
    const sb = await getClient(cfg)
    const updatedAt = new Date().toISOString()
    const { error } = await sb.from(TABLE).upsert({ user_id: userId, data, updated_at: updatedAt })
    if (error) throw error
    return updatedAt
  } catch (err) {
    throw explain(err)
  }
}

export async function download(cfg: CloudConfig, userId: string): Promise<{ data: unknown; updatedAt: string } | null> {
  try {
    const sb = await getClient(cfg)
    const { data, error } = await sb.from(TABLE).select('data, updated_at').eq('user_id', userId).maybeSingle()
    if (error) throw error
    return data ? { data: data.data, updatedAt: data.updated_at as string } : null
  } catch (err) {
    throw explain(err)
  }
}
