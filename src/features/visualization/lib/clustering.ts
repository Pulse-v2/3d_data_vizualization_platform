import { hexToRgb } from './colors'
import { SCENE_HALF, SCENE_SIZE } from './pointBuffers'

export type ClusterSet = {
  /** Grid cells per axis. */
  divisions: number
  /** Number of clusters (occupied cells). */
  count: number
  /** Flat `[x, y, z, …]` centroid of each cluster's members. */
  positions: Float32Array
  /** On-screen diameter of each cluster in world units; area grows with member count. */
  sizes: Float32Array
  /** Flat `[r, g, b, …]`: the colour of each cluster's dominant palette key. */
  colors: Float32Array
  /** Visible records in each cluster. */
  members: Uint32Array
  /** Most common palette key among the members. */
  dominant: Uint8Array
  /** Share of members with the dominant key, 0–1. */
  dominantShare: Float32Array
  /** Half the diagonal of the members' bounding box, world units — used to zoom in. */
  radius: Float32Array
}

type ClusterInput = {
  /** Flat point positions inside the scene cube. */
  positions: Float32Array
  /** Filter mask (1 = visible); `null` clusters every point. */
  visibility: Uint8Array | null
  /** Palette key per point, and the hex colour of each key. */
  keys: Uint8Array
  palette: readonly string[]
  divisions: number
}

/** Largest cluster diameter as a fraction of the cell size. */
const MAX_DIAMETER = 1.1
/** Smallest cluster diameter as a fraction of the cell size, so single points stay visible. */
const MIN_DIAMETER = 0.22

/**
 * Aggregates visible points on a regular `divisions³` grid over the scene cube, in one
 * pass. A cell becomes a cluster at the centroid of its members, coloured by the most
 * common key (mixing categorical colours would invent colours that mean nothing).
 *
 * 100k points on an 8³ grid become at most 512 clusters; work is O(points + cells).
 */
export function buildClusters({
  positions,
  visibility,
  keys,
  palette,
  divisions,
}: ClusterInput): ClusterSet {
  const n = Math.floor(positions.length / 3)
  const cells = divisions ** 3
  const keyCount = Math.max(1, palette.length)
  const count = new Uint32Array(cells)
  const sum = new Float64Array(cells * 3)
  const min = new Float32Array(cells * 3).fill(Infinity)
  const max = new Float32Array(cells * 3).fill(-Infinity)
  const keyHits = new Uint32Array(cells * keyCount)
  const toCell = (v: number) =>
    Math.min(divisions - 1, Math.max(0, Math.floor(((v + SCENE_HALF) / SCENE_SIZE) * divisions)))

  for (let i = 0; i < n; i++) {
    if (visibility && visibility[i] !== 1) continue
    const x = positions[i * 3]!
    const y = positions[i * 3 + 1]!
    const z = positions[i * 3 + 2]!
    const cell = toCell(x) + divisions * (toCell(y) + divisions * toCell(z))
    count[cell]!++
    const o = cell * 3
    sum[o] = sum[o]! + x
    sum[o + 1] = sum[o + 1]! + y
    sum[o + 2] = sum[o + 2]! + z
    if (x < min[o]!) min[o] = x
    if (y < min[o + 1]!) min[o + 1] = y
    if (z < min[o + 2]!) min[o + 2] = z
    if (x > max[o]!) max[o] = x
    if (y > max[o + 1]!) max[o + 1] = y
    if (z > max[o + 2]!) max[o + 2] = z
    keyHits[cell * keyCount + Math.min(keys[i] ?? 0, keyCount - 1)]!++
  }

  let occupied = 0
  let largest = 0
  for (let c = 0; c < cells; c++) {
    if (count[c]! > 0) {
      occupied++
      if (count[c]! > largest) largest = count[c]!
    }
  }

  const rgb = palette.map(hexToRgb)
  const cellSize = SCENE_SIZE / divisions
  const out: ClusterSet = {
    divisions,
    count: occupied,
    positions: new Float32Array(occupied * 3),
    sizes: new Float32Array(occupied),
    colors: new Float32Array(occupied * 3),
    members: new Uint32Array(occupied),
    dominant: new Uint8Array(occupied),
    dominantShare: new Float32Array(occupied),
    radius: new Float32Array(occupied),
  }

  let j = 0
  for (let c = 0; c < cells; c++) {
    const m = count[c]!
    if (m === 0) continue
    const o = c * 3
    for (let a = 0; a < 3; a++) out.positions[j * 3 + a] = sum[o + a]! / m
    // Disc area ∝ member count.
    out.sizes[j] = cellSize * Math.max(MIN_DIAMETER, MAX_DIAMETER * Math.sqrt(m / largest))
    out.members[j] = m
    out.radius[j] =
      Math.hypot(max[o]! - min[o]!, max[o + 1]! - min[o + 1]!, max[o + 2]! - min[o + 2]!) / 2

    let best = 0
    for (let k = 1; k < keyCount; k++) {
      if (keyHits[c * keyCount + k]! > keyHits[c * keyCount + best]!) best = k
    }
    out.dominant[j] = best
    out.dominantShare[j] = keyHits[c * keyCount + best]! / m
    const color = rgb[best] ?? [1, 1, 1]
    out.colors[j * 3] = color[0]
    out.colors[j * 3 + 1] = color[1]
    out.colors[j * 3 + 2] = color[2]
    j++
  }
  return out
}
