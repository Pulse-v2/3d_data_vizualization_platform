/** Tick values for axes in the 3D scene. All functions return values inside `[min, max]`. */

const STEPS = [1, 2, 5] as const

/** "Nice" linear ticks (multiples of 1, 2 or 5 × 10ⁿ), about `target` of them. */
export function linearTicks(min: number, max: number, target = 5): number[] {
  if (!(max > min)) return Number.isFinite(min) ? [min] : []
  const raw = (max - min) / Math.max(1, target)
  const magnitude = 10 ** Math.floor(Math.log10(raw))
  const step = magnitude * (STEPS.find((s) => s * magnitude >= raw) ?? 10)
  const ticks: number[] = []
  for (let t = Math.ceil(min / step) * step; t <= max + step * 1e-9; t += step) {
    // Avoid floating-point noise such as 0.30000000000000004, and -0.
    ticks.push(Number(t.toPrecision(12)) || 0)
  }
  return ticks
}

/**
 * Ticks for a logarithmic axis: 1-2-5 per decade, thinned to powers of ten when that
 * would give more than `maxTicks`.
 */
export function logTicks(min: number, max: number, maxTicks = 6): number[] {
  const lo = Math.max(min, 1)
  if (!(max >= lo)) return []
  const dense: number[] = []
  const decades: number[] = []
  for (let p = 10 ** Math.floor(Math.log10(lo)); p <= max; p *= 10) {
    for (const s of STEPS) {
      const t = s * p
      if (t >= lo && t <= max) {
        dense.push(t)
        if (s === 1) decades.push(t)
      }
    }
  }
  return dense.length <= maxTicks || decades.length < 2 ? dense : decades
}

const DAY_MS = 86_400_000

/**
 * Ticks for a time axis (epoch ms, UTC): the first day of each month, or every Monday
 * when the range covers fewer than three month boundaries.
 */
export function timeTicks(min: number, max: number): number[] {
  if (!(max > min)) return []
  const months: number[] = []
  const start = new Date(min)
  let y = start.getUTCFullYear()
  let m = start.getUTCMonth() + 1
  for (;;) {
    const t = Date.UTC(y, m, 1)
    if (t > max) break
    months.push(t)
    m++
    if (m > 11) {
      m = 0
      y++
    }
  }
  if (months.length >= 3) {
    // Keep at most ~6 labels on long ranges.
    const every = Math.ceil(months.length / 6)
    return months.filter((_, i) => i % every === 0)
  }
  const weeks: number[] = []
  // 1970-01-05 was a Monday.
  const firstMonday = Math.ceil((min - 4 * DAY_MS) / (7 * DAY_MS)) * 7 * DAY_MS + 4 * DAY_MS
  for (let t = firstMonday; t <= max; t += 7 * DAY_MS) weeks.push(t)
  return weeks
}
