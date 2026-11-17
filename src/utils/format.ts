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
