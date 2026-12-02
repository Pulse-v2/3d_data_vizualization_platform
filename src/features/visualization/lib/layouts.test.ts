import { generateDeliveries } from '@/data/generateDeliveries'
import { getTimestamps } from '@/domain/timestamps'
import { buildLayout, describeAxes, getLayout } from './layouts'
import { SCENE_HALF } from './pointBuffers'
import { VISUALIZATION_MODES } from './viewOptions'

const records = generateDeliveries(3_000, 5)
const at = (p: Float32Array, i: number, axis: 0 | 1 | 2) => p[i * 3 + axis]!

describe('layouts', () => {
  it.each(VISUALIZATION_MODES)('keeps every %s position inside the scene cube', (mode) => {
    const { positions, axes } = buildLayout(records, mode)
    expect(positions).toHaveLength(records.length * 3)
    for (const v of positions) {
      expect(Number.isFinite(v)).toBe(true)
      expect(Math.abs(v)).toBeLessThanOrEqual(SCENE_HALF + 1e-6)
    }
    for (const k of ['x', 'y', 'z'] as const) {
      for (const t of axes[k].ticks) expect(Math.abs(t.at)).toBeLessThanOrEqual(SCENE_HALF + 1e-6)
    }
  })

  it('scatter maps distance, delivery time and price on log axes', () => {
    const layout = buildLayout(records, 'scatter')
    expect(describeAxes(layout)).toBe(
      'Distance (km, log) on X, Delivery time (min, log) on Y, Price (€, log) on Z',
    )
  })

  it('by status puts each status in its own band along X', () => {
    const { positions, labels } = buildLayout(records, 'status')
    const ranges = new Map<string, [number, number]>()
    records.forEach((r, i) => {
      const x = at(positions, i, 0)
      const [lo, hi] = ranges.get(r.status) ?? [Infinity, -Infinity]
      ranges.set(r.status, [Math.min(lo, x), Math.max(hi, x)])
    })
    const [completed, pending, cancelled] = ['completed', 'pending', 'cancelled'].map((s) =>
      ranges.get(s)!,
    )
    expect(completed![1]).toBeLessThan(pending![0])
    expect(pending![1]).toBeLessThan(cancelled![0])
    expect(labels.map((l) => l.text)).toEqual(['Completed', 'Pending', 'Cancelled'])
  })

  it('map keeps east to +X, north to −Z and the true aspect ratio', () => {
    const { positions, labels } = buildLayout(records, 'geographic')
    const lisbon = records.findIndex((r) => r.city === 'Lisbon')
    const kyiv = records.findIndex((r) => r.city === 'Kyiv')
    const stockholm = records.findIndex((r) => r.city === 'Stockholm')
    expect(at(positions, kyiv, 0)).toBeGreaterThan(at(positions, lisbon, 0))
    expect(at(positions, stockholm, 2)).toBeLessThan(at(positions, lisbon, 2))

    // One degree of latitude spans as much as 1/cos(lat) degrees of longitude.
    const a = records[lisbon]!
    const b = records[kyiv]!
    const dx = at(positions, kyiv, 0) - at(positions, lisbon, 0)
    const dz = at(positions, kyiv, 2) - at(positions, lisbon, 2)
    const lonPerLat = dx / (b.longitude - a.longitude) / (-dz / (b.latitude - a.latitude))
    expect(lonPerLat).toBeGreaterThan(0.55)
    expect(lonPerLat).toBeLessThan(0.75)
    expect(labels.map((l) => l.text)).toContain('Paris')
  })

  it('timeline orders points by creation time along X', () => {
    const { positions, axes } = buildLayout(records, 'time')
    const times = getTimestamps(records)
    const order = Array.from(records.keys()).sort((i, j) => times[i]! - times[j]!)
    for (let k = 1; k < order.length; k++) {
      expect(at(positions, order[k]!, 0)).toBeGreaterThanOrEqual(at(positions, order[k - 1]!, 0))
    }
    expect(axes.x.label).toBe('Created (UTC)')
    expect(axes.x.ticks.length).toBeGreaterThan(2)
  })

  it('caches layouts per dataset and mode', () => {
    expect(getLayout(records, 'time')).toBe(getLayout(records, 'time'))
    expect(getLayout(records, 'time')).not.toBe(getLayout(records, 'scatter'))
  })
})
