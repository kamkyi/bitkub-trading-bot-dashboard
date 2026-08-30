/**
 * Formatting helpers.
 *
 * All monetary values arrive from the API as decimal *strings* so that no
 * precision is lost in JSON. They are parsed only at the moment of display,
 * never used for arithmetic that affects a trading decision.
 */

export function toNumber(value: string | number | null | undefined): number {
  if (value === null || value === undefined || value === '') return 0
  const parsed = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

export function isPresent(value: string | number | null | undefined): boolean {
  return value !== null && value !== undefined && value !== ''
}

/** THB with thousands separators. Uses 0 decimals for large magnitudes. */
export function thb(
  value: string | number | null | undefined,
  opts: { decimals?: number; sign?: boolean; compact?: boolean } = {},
): string {
  if (!isPresent(value)) return '—'
  const n = toNumber(value)
  const decimals = opts.decimals ?? (Math.abs(n) >= 10_000 ? 0 : 2)
  const formatted = n.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
    notation: opts.compact && Math.abs(n) >= 1_000_000 ? 'compact' : 'standard',
  })
  const prefix = opts.sign && n > 0 ? '+' : ''
  return `${prefix}${formatted}`
}

/** Price formatting adapts to magnitude: BTC needs 2dp, DOGE needs 4+. */
export function price(value: string | number | null | undefined): string {
  if (!isPresent(value)) return '—'
  const n = toNumber(value)
  const abs = Math.abs(n)
  let decimals = 2
  if (abs < 1) decimals = 6
  else if (abs < 10) decimals = 4
  else if (abs < 1000) decimals = 2
  return n.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
}

export function qty(value: string | number | null | undefined): string {
  if (!isPresent(value)) return '—'
  const n = toNumber(value)
  if (n === 0) return '0'
  return n.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 8 })
}

export function pct(
  value: string | number | null | undefined,
  opts: { decimals?: number; sign?: boolean } = {},
): string {
  if (!isPresent(value)) return '—'
  const n = toNumber(value)
  const decimals = opts.decimals ?? 2
  const prefix = opts.sign && n > 0 ? '+' : ''
  return `${prefix}${n.toFixed(decimals)}%`
}

/** Tailwind text colour for a P&L value. Zero is neutral, never green. */
export function pnlColor(value: string | number | null | undefined): string {
  const n = toNumber(value)
  if (n > 0) return 'text-up'
  if (n < 0) return 'text-down'
  return 'text-ink-muted'
}

export function timeAgo(iso: string | null | undefined): string {
  if (!iso) return '—'
  const then = new Date(iso).getTime()
  if (Number.isNaN(then)) return '—'
  const seconds = Math.max(0, Math.floor((Date.now() - then) / 1000))
  if (seconds < 10) return 'just now'
  if (seconds < 60) return `${seconds}s ago`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  return `${Math.floor(hours / 24)}d ago`
}

export function dateTime(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

export function dateOnly(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })
}

export function duration(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined) return '—'
  if (seconds < 60) return `${seconds}s`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ${minutes % 60}m`
  return `${Math.floor(hours / 24)}d ${hours % 24}h`
}

/** Splits BTC_THB into its parts for display. */
export function symbolParts(symbol: string): { base: string; quote: string } {
  const [base = symbol, quote = ''] = symbol.split('_')
  return { base, quote }
}
