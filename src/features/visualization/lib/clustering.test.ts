import { generateDeliveries } from '@/data/generateDeliveries'
import { DEFAULT_FILTERS } from '@/domain/filters'
import { applyFilters } from '@/features/filters/lib/applyFilters'
import { buildClusters } from './clustering'
import { getColorScheme } from './colorModes'
import { getLayout } from './layouts'

const palette = ['#ff0000', '#0000ff'] as const

describe('buildClusters', () => {
  // Two points in the same cell near one corner, one point in the opposite corner.
  const positions = Float32Array.from([-4.9, -4.9, -4.9, -4.7, -4.7, -4.7, 4.9, 4.9, 4.9])
  const keys = Uint8Array.from([0, 0, 1])

  it('groups points per grid cell at their centroid', () => {
    const c = buildClusters({ positions, visibility: null, keys, palette, divisions: 2 })
    expect(c.count).toBe(2)
    expect(Array.from(c.members)).toEqual([2, 1])
    expect(c.positions[0]).toBeCloseTo(-4.8)
    expect(c.positions[3]).toBeCloseTo(4.9)
  })

  it('colours a cluster by its most common key and reports its share', () => {
    const mixed = Uint8Array.from([0, 1, 1])
    const c = buildClusters({
      positions: Float32Array.from([0.1, 0.1, 0.1, 0.2, 0.2, 0.2, 0.3, 0.3, 0.3]),
      visibility: null,
      keys: mixed,
      palette,
      divisions: 1,
    })
    expect(c.dominant[0]).toBe(1)
    expect(c.dominantShare[0]).toBeCloseTo(2 / 3)
    expect(Array.from(c.colors.slice(0, 3))).toEqual([0, 0, 1])
  })

  it('skips points hidden by the filter mask', () => {
    const c = buildClusters({
      positions,
      visibility: Uint8Array.from([1, 0, 0]),
      keys,
      palette,
      divisions: 2,
    })
    expect(c.count).toBe(1)
    expect(c.members[0]).toBe(1)
  })

  it('scales disc area with member count', () => {
    const c = buildClusters({ positions, visibility: null, keys, palette, divisions: 2 })
    // Twice the members → √2 × the diameter (unless the minimum size kicks in).
    expect(c.sizes[0]! / c.sizes[1]!).toBeCloseTo(Math.SQRT2)
  })

  it('turns 100k points into at most 512 groups on the coarse grid, losing none', () => {
    const records = generateDeliveries(100_000, 3)
    const { mask, count } = applyFilters(records, { ...DEFAULT_FILTERS, status: 'completed' })
    const scheme = getColorScheme(records, 'status')
    const c = buildClusters({
      positions: getLayout(records, 'scatter').positions,
      visibility: mask,
      keys: scheme.keys,
      palette: scheme.palette,
      divisions: 8,
    })
    expect(c.count).toBeLessThanOrEqual(512)
    expect(c.members.reduce((s, m) => s + m, 0)).toBe(count)
    // Only completed deliveries are visible, so every cluster is 100% "completed".
    expect(Array.from(new Set(c.dominant))).toEqual([0])
  })
})
