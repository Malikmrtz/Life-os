import { useRef, useState } from 'react'

/**
 * Prevents duplicate submissions: a second tap or Enter press while the first is being
 * handled is ignored. `run` releases the lock when the handler returns false (validation failed).
 */
export function useSubmitLock() {
  const locked = useRef(false)
  const [submitting, setSubmitting] = useState(false)

  const run = (handler: () => boolean | void) => {
    if (locked.current) return
    locked.current = true
    setSubmitting(true)
    let ok = true
    try {
      ok = handler() !== false
    } catch (err) {
      ok = false
      throw err
    } finally {
      // On success the sheet closes (and unmounts); on failure the user may try again.
      if (!ok) {
        locked.current = false
        setSubmitting(false)
      }
    }
  }
  return { submitting, run }
}
