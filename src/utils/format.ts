const integer = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
const euro = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 0,
})

export const formatInteger = (value: number) => integer.format(value)
export const formatEuro = (value: number) => euro.format(value)
export const formatKm = (value: number) => `${integer.format(value)} km`

/** Formats minutes as `5h 42m` (or `42m` under an hour). */
export function formatDuration(minutes: number): string {
  const total = Math.max(0, Math.round(minutes))
  const h = Math.floor(total / 60)
  const m = total % 60
  return h > 0 ? `${h}h ${m}m` : `${m}m`
}

/** Compact dataset size label: 1000 → "1k", 100000 → "100k". */
export const formatCompact = (value: number) =>
  value >= 1000 ? `${integer.format(value / 1000)}k` : integer.format(value)

const dateTime = new Intl.DateTimeFormat('en-GB', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'UTC',
})

/** ISO timestamp → `12 Oct 2026, 14:32 UTC`. Shown in UTC so it matches the source data. */
export const formatDateTime = (iso: string) => `${dateTime.format(new Date(iso))} UTC`

const percent = new Intl.NumberFormat('en-US', {
  style: 'percent',
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})

/** 0.914 → "91.4%". */
export const formatPercent = (ratio: number) => percent.format(ratio)

const shortDate = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
})

/** Epoch ms → "12 Oct" (UTC). */
export const formatShortDate = (time: number) => shortDate.format(new Date(time))

const axisCompact = new Intl.NumberFormat('en-US', {
  notation: 'compact',
  maximumFractionDigits: 1,
})

/** Axis ticks: in full below 10,000, compact above (2,500 → "2,500"; 25,000 → "25K"). */
export const formatAxisNumber = (value: number) =>
  Math.abs(value) < 10_000 ? integer.format(value) : axisCompact.format(value)
