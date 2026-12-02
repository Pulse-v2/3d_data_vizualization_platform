/** Pointer distance (CSS px) within which the nearest dot counts as hovered. */
export const HOVER_RADIUS_PX = 8

/**
 * Index of the point in flat `[x0, y0, x1, y1, …]` closest to `(px, py)` within `radius`,
 * or `null`. A linear scan: 1,500 points take a few microseconds.
 */
export function findNearestPoint(
  points: ArrayLike<number>,
  px: number,
  py: number,
  radius = HOVER_RADIUS_PX,
): number | null {
  let best: number | null = null
  let bestD = radius * radius
  for (let i = 0; i < points.length / 2; i++) {
    const dx = points[i * 2]! - px
    const dy = points[i * 2 + 1]! - py
    const d = dx * dx + dy * dy
    if (d <= bestD) {
      bestD = d
      best = i
    }
  }
  return best
}
