export function formatMoney(amount: number, currency: string, compact = false): string {
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency,
      maximumFractionDigits: amount % 1 === 0 || compact ? 0 : 2,
      notation: compact && Math.abs(amount) >= 10_000 ? 'compact' : 'standard',
    }).format(amount)
  } catch {
    return `${amount.toLocaleString()} ${currency}`
  }
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n))
}

export function pct(n: number): string {
  return `${Math.round(n)}%`
}

export function plural(n: number, one: string, many = one + 's'): string {
  return `${n} ${n === 1 ? one : many}`
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return ''
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export function normalizeTag(tag: string): string {
  return tag.trim().replace(/^#+/, '').toLowerCase().replace(/\s+/g, '-').slice(0, 24)
}

/** Best-effort default currency from the browser's locale. */
export function guessCurrency(): string {
  const map: Record<string, string> = {
    US: 'USD', CA: 'CAD', GB: 'GBP', DK: 'DKK', SE: 'SEK', NO: 'NOK', CH: 'CHF', AU: 'AUD', NZ: 'NZD', JP: 'JPY',
    IN: 'INR', PL: 'PLN', CZ: 'CZK', BR: 'BRL', MX: 'MXN', ZA: 'ZAR', DE: 'EUR', FR: 'EUR', ES: 'EUR', IT: 'EUR',
    NL: 'EUR', BE: 'EUR', AT: 'EUR', IE: 'EUR', PT: 'EUR', FI: 'EUR', GR: 'EUR',
  }
  try {
    const region = new Intl.Locale(navigator.language).maximize().region
    if (region && map[region]) return map[region]
  } catch {
    /* ignore */
  }
  return 'USD'
}
