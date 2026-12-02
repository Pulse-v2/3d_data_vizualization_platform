import type { NumericRange } from '@/domain/filters'
import { clamp } from '@/utils/scale'

/** Resolution of a range slider track. */
export const SLIDER_STEPS = 1000

const toLog = (v: number) => Math.log10(1 + Math.max(0, v))
const fromLog = (t: number) => 10 ** t - 1

export type RangeMapping = {
  /** Data extent, rounded outwards to whole units. */
  domain: readonly [number, number]
  /** Slider position (0…SLIDER_STEPS) → value. */
  toValue: (position: number) => number
  /** Value → slider position, clamped to the track. */
  toPosition: (value: number) => number
  /** Slider thumbs → stored range; a thumb at the end of the track leaves that side open. */
  toRange: (positions: readonly [number, number]) => NumericRange
  /** Stored range → slider thumbs. */
  fromRange: (range: NumericRange) => [number, number]
}

/**
 * Maps a long-tailed data extent onto a slider track logarithmically (`log10(1 + v)`,
 * the same transform as the 3D axes), so short and long deliveries get equal room.
 * Bounds are whole units: the minimum is rounded down and the maximum up, so a value
 * shown next to a thumb is always included.
 */
export function createRangeMapping([min, max]: readonly [number, number]): RangeMapping {
  const domain = [Math.floor(min), Math.max(Math.ceil(max), Math.floor(min) + 1)] as const
  const t0 = toLog(domain[0])
  const t1 = toLog(domain[1])

  const toValue = (position: number) =>
    clamp(fromLog(t0 + (position / SLIDER_STEPS) * (t1 - t0)), domain[0], domain[1])
  const toPosition = (value: number) =>
    clamp(Math.round(((toLog(value) - t0) / (t1 - t0)) * SLIDER_STEPS), 0, SLIDER_STEPS)

  return {
    domain,
    toValue,
    toPosition,
    toRange: ([lo, hi]) => ({
      min: lo <= 0 ? null : Math.floor(toValue(lo)),
      max: hi >= SLIDER_STEPS ? null : Math.ceil(toValue(hi)),
    }),
    fromRange: ({ min: lo, max: hi }) => [
      lo === null ? 0 : toPosition(lo),
      hi === null ? SLIDER_STEPS : toPosition(hi),
    ],
  }
}
