/** A tiny tap of feedback on phones that support it. Silently does nothing elsewhere. */
export function tap(ms = 10) {
  try {
    if ('vibrate' in navigator) navigator.vibrate(ms)
  } catch {
    /* not supported */
  }
}
