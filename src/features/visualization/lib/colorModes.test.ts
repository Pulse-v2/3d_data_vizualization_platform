import { generateDeliveries } from '@/data/generateDeliveries'
import { DELIVERY_STATUSES } from '@/domain/delivery'
import {
  binOf,
  buildColorScheme,
  CATEGORICAL_SLOTS,
  getColorScheme,
  OTHER_COLOR,
  quantileEdges,
  roundSignificant,
  SEQUENTIAL_RAMP,
} from './colorModes'
import { hexToRgb, STATUS_COLORS } from './colors'

const records = generateDeliveries(5_000, 11)

describe('color schemes', () => {
  it('colours by status with the status palette, in a fixed order', () => {
    const scheme = buildColorScheme(records, 'status')
    expect(scheme.legend.map((e) => e.label)).toEqual(['Completed', 'Pending', 'Cancelled'])
    expect(scheme.palette).toEqual(DELIVERY_STATUSES.map((s) => STATUS_COLORS[s]))
    const i = records.findIndex((r) => r.status === 'pending')
    expect(Array.from(scheme.colors.slice(i * 3, i * 3 + 3))).toEqual(
      hexToRgb(STATUS_COLORS.pending).map(Math.fround),
    )
  })

  it('gives the three busiest countries a hue and folds the rest into Other', () => {
    const scheme = buildColorScheme(records, 'country')
    expect(scheme.palette).toEqual([...CATEGORICAL_SLOTS, OTHER_COLOR])
    const counts = new Map<string, number>()
    for (const r of records) counts.set(r.country, (counts.get(r.country) ?? 0) + 1)
    const busiest = [...counts].sort((a, b) => b[1] - a[1])[0]![0]
    expect(scheme.legend[0]!.label).toBe(busiest)
    expect(scheme.legend[3]!.label).toBe(`Other (${counts.size - 3} countries)`)
    const other = records.findIndex((r) => !scheme.legend.some((e) => e.label === r.country))
    expect(scheme.keys[other]).toBe(3)
  })

  it('bins prices into quantiles on a single-hue ramp', () => {
    const scheme = buildColorScheme(records, 'price')
    expect(scheme.kind).toBe('sequential')
    expect(scheme.palette).toEqual(SEQUENTIAL_RAMP)
    const perBin = new Array<number>(scheme.palette.length).fill(0)
    for (const k of scheme.keys) perBin[k]!++
    // Roughly equal shares (rounding the edges moves them a little).
    for (const n of perBin) expect(n / records.length).toBeGreaterThan(0.1)
    expect(scheme.legend[0]!.label).toMatch(/^< €[\d,]+$/)
    expect(scheme.legend.at(-1)!.label).toMatch(/^≥ €[\d,]+$/)
  })

  it('caches schemes per dataset and mode', () => {
    expect(getColorScheme(records, 'deliveryTime')).toBe(getColorScheme(records, 'deliveryTime'))
  })
})

describe('binning helpers', () => {
  it('rounds to two significant digits', () => {
    expect(roundSignificant(44.87)).toBe(45)
    expect(roundSignificant(1_234)).toBe(1_200)
    expect(roundSignificant(0.0456)).toBeCloseTo(0.046)
  })

  it('returns strictly increasing edges, merging duplicates', () => {
    expect(quantileEdges(Float64Array.from([1, 1, 1, 1, 2]), 4)).toEqual([])
    expect(quantileEdges(Float64Array.from([1, 2, 3, 4, 5, 6, 7, 8]), 4)).toEqual([2, 4, 6])
  })

  it('finds the bin of a value', () => {
    expect([0, 10, 15, 20, 99].map((v) => binOf(v, [10, 20]))).toEqual([0, 1, 1, 2, 2])
  })
})
