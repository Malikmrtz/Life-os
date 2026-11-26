/**
 * Local persistence. IndexedDB is the primary store; localStorage is the fallback for browsers
 * where IndexedDB is unavailable (some private modes). Everything stays on the device.
 */

const DB_NAME = 'life-os'
const STORE = 'kv'
const KEY = 'app-data'
const LS_KEY = 'life-os:app-data'

let dbPromise: Promise<IDBDatabase | null> | null = null

function openDb(): Promise<IDBDatabase | null> {
  if (dbPromise) return dbPromise
  dbPromise = new Promise((resolve) => {
    try {
      if (typeof indexedDB === 'undefined') return resolve(null)
      const req = indexedDB.open(DB_NAME, 1)
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE)
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => resolve(null)
      req.onblocked = () => resolve(null)
    } catch {
      resolve(null)
    }
  })
  return dbPromise
}

function idbGet(db: IDBDatabase): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const req = db.transaction(STORE, 'readonly').objectStore(STORE).get(KEY)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error ?? new Error('Could not read saved data.'))
  })
}

function idbPut(db: IDBDatabase, value: unknown): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    tx.objectStore(STORE).put(value, KEY)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error ?? new Error('Could not save data on this device.'))
    tx.onabort = () => reject(tx.error ?? new Error('Saving was interrupted. Your device storage may be full.'))
  })
}

const stamp = (v: unknown): string => {
  const t = (v as { meta?: { updatedAt?: unknown } } | null)?.meta?.updatedAt
  return typeof t === 'string' ? t : ''
}

function readMirror(): unknown | null {
  try {
    const raw = localStorage.getItem(LS_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

/**
 * Loads the newest copy. Normally that is IndexedDB. If the app was closed or killed while a save was
 * still in flight, the synchronous exit mirror (see writeExitMirror) may be newer, and then it wins.
 */
export async function loadStored(): Promise<unknown | null> {
  let fromDb: unknown | null = null
  const db = await openDb()
  if (db) {
    try {
      const v = await idbGet(db)
      if (v !== undefined) fromDb = v
    } catch {
      /* fall back to the mirror below */
    }
  }
  const mirror = readMirror()
  if (fromDb && mirror) return stamp(mirror) > stamp(fromDb) ? mirror : fromDb
  return fromDb ?? mirror
}

/**
 * Called when the page is being hidden or closed while a save is pending. A synchronous write cannot be cut
 * short the way an asynchronous IndexedDB transaction can on mobile browsers that suspend background tabs.
 */
export function writeExitMirror(value: unknown): void {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(value))
  } catch {
    /* storage full or blocked: the normal IndexedDB save is still our best effort */
  }
}

export async function saveStored(value: unknown): Promise<void> {
  const db = await openDb()
  if (db) {
    await idbPut(db, value)
    return
  }
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(value))
  } catch {
    throw new Error('Could not save data on this device. Storage may be full or blocked.')
  }
}

/** Ask the browser not to evict our data under storage pressure. Best effort, safe to ignore. */
export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (navigator.storage?.persist) return await navigator.storage.persist()
  } catch {
    /* ignore */
  }
  return false
}
