import type { ClusteringMode } from './viewOptions'

/**
 * Level of detail of the point layer:
 * - `clusters-N` — points aggregated on an N×N×N grid (coarser when farther away);
 * - `points` — every point as a flat disc;
 * - `detail` — every point, larger and shaded as a small sphere.
 */
export const LOD_LEVELS = ['clusters-8', 'clusters-16', 'clusters-32', 'points', 'detail'] as const
export type LodLevel = (typeof LOD_LEVELS)[number]

/** Grid divisions per axis for a cluster level, or `null` for point levels. */
export function clusterDivisions(level: LodLevel): number | null {
  return level.startsWith('clusters-') ? Number(level.slice('clusters-'.length)) : null
}

/** Each band applies from `from` (camera distance, world units) up to the previous band. */
type Band = { from: number; level: LodLevel }

// The data cube is 10 units wide; the default camera sits ~22.6 units from its centre.
export const LOD_BANDS: Record<ClusteringMode, readonly Band[]> = {
  off: [
    { from: 9, level: 'points' },
    { from: 0, level: 'detail' },
  ],
  auto: [
    { from: 36, level: 'clusters-8' },
    { from: 29, level: 'clusters-16' },
    { from: 9, level: 'points' },
    { from: 0, level: 'detail' },
  ],
  on: [
    { from: 30, level: 'clusters-8' },
    { from: 16, level: 'clusters-16' },
    { from: 0, level: 'clusters-32' },
  ],
}

/**
 * Bands used in `auto` mode once the frame budget monitor has found that drawing every
 * point is too slow on this device: clusters except close up, where few points are on
 * screen anyway.
 */
export const REDUCED_LOD_BANDS: readonly Band[] = [
  { from: 30, level: 'clusters-8' },
  { from: 8, level: 'clusters-16' },
  { from: 0, level: 'points' },
]

/** How far past a band edge the camera must move before the level changes. */
export const LOD_HYSTERESIS = 1

const levelAt = (bands: readonly Band[], distance: number) =>
  (bands.find((b) => distance >= b.from) ?? bands[bands.length - 1]!).level

/**
 * Level for a camera `distance`. Staying on `previous` is preferred within
 * `LOD_HYSTERESIS` of its band edges, so hovering at a boundary does not flicker.
 */
export function resolveLod(
  distance: number,
  clustering: ClusteringMode,
  previous: LodLevel | null = null,
  /** `auto` only: the device could not draw every point within the frame budget. */
  reduced = false,
): LodLevel {
  const bands = clustering === 'auto' && reduced ? REDUCED_LOD_BANDS : LOD_BANDS[clustering]
  const index = previous === null ? -1 : bands.findIndex((b) => b.level === previous)
  if (index !== -1) {
    const lo = bands[index]!.from
    const hi = index === 0 ? Infinity : bands[index - 1]!.from
    if (distance >= lo - LOD_HYSTERESIS && distance < hi + LOD_HYSTERESIS) return previous!
  }
  return levelAt(bands, distance)
}

/** Adaptive LOD only applies to datasets at least this large. */
export const ADAPTIVE_MIN_POINTS = 50_000
/** Median frame interval (ms) above which drawing every point counts as too slow (< ~35 fps). */
export const FRAME_BUDGET_MS = 28
/** Frames in the window; a full window must be slow before quality is reduced. */
export const FRAME_WINDOW = 90

/**
 * Watches frame intervals while every point is drawn. Reports `true` once the median of a
 * full window exceeds the budget — a sustained slowdown, not a one-off hitch (GC, a tab
 * switch, a dataset upload).
 */
export class FrameBudgetMonitor {
  private readonly samples: number[] = []

  push(frameMs: number): boolean {
    this.samples.push(frameMs)
    if (this.samples.length > FRAME_WINDOW) this.samples.shift()
    if (this.samples.length < FRAME_WINDOW) return false
    const sorted = [...this.samples].sort((a, b) => a - b)
    return sorted[Math.floor(sorted.length / 2)]! > FRAME_BUDGET_MS
  }

  reset() {
    this.samples.length = 0
  }
}
