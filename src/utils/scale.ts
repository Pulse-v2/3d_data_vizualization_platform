/** Clamps `value` into the inclusive `[min, max]` range. */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

/**
 * Normalizes `value` from `[min, max]` into `[0, 1]`.
 * A degenerate domain (`min === max`) maps to `0.5` so points stay centred.
 */
export function normalizeValue(value: number, min: number, max: number): number {
  if (max === min) return 0.5
  return (value - min) / (max - min)
}

/** Linearly maps `value` from the input range onto the output range (no clamping). */
export function mapRange(
  value: number,
  inMin: number,
  inMax: number,
  outMin: number,
  outMax: number,
): number {
  return outMin + normalizeValue(value, inMin, inMax) * (outMax - outMin)
}

export type ScaleType = 'linear' | 'log'

export type Scale = {
  (value: number): number
  domain: readonly [number, number]
  range: readonly [number, number]
  type: ScaleType
}

type ScaleOptions = {
  clampOutput?: boolean
  /**
   * `log` spreads long-tailed data (distance, price…) evenly. It uses `log10(1 + v)`
   * so zero is valid; negative inputs are treated as zero.
   */
  type?: ScaleType
}

const log1p10 = (v: number) => Math.log10(1 + Math.max(0, v))

/** Creates a reusable linear or logarithmic scale, optionally clamping output to the range. */
export function createScale(
  domain: readonly [number, number],
  range: readonly [number, number],
  { clampOutput = false, type = 'linear' }: ScaleOptions = {},
): Scale {
  const transform = type === 'log' ? log1p10 : (v: number) => v
  const d0 = transform(domain[0])
  const d1 = transform(domain[1])
  const [r0, r1] = range
  const lo = Math.min(r0, r1)
  const hi = Math.max(r0, r1)
  const scale = (value: number) => {
    const mapped = mapRange(transform(value), d0, d1, r0, r1)
    return clampOutput ? clamp(mapped, lo, hi) : mapped
  }
  return Object.assign(scale, { domain, range, type })
}

/** Returns `[min, max]` of the values produced by `accessor`, or `[0, 0]` for empty input. */
export function extent<T>(items: readonly T[], accessor: (item: T) => number): [number, number] {
  if (items.length === 0) return [0, 0]
  let min = Infinity
  let max = -Infinity
  for (const item of items) {
    const v = accessor(item)
    if (v < min) min = v
    if (v > max) max = v
  }
  return [min, max]
}
