import { generateDeliveries } from '@/data/generateDeliveries'
import type { Delivery } from '@/domain/delivery'
import { DEFAULT_FILTERS } from '@/domain/filters'
import { applyFilters } from '@/features/filters/lib/applyFilters'
import { computeAnalytics, weekIndexOf, weekStartOf } from './computeAnalytics'

const delivery = (patch: Partial<Delivery>): Delivery => ({
  id: 'DLV-1',
  customer: 'Test',
  originCity: 'Paris',
  city: 'Lyon',
  country: 'France',
  latitude: 0,
  longitude: 0,
  deliveryTime: 60,
  distance: 100,
  price: 50,
  status: 'completed',
  vehicleType: 'van',
  createdAt: '2026-10-14T10:00:00.000Z',
  ...patch,
})

const all = (records: readonly Delivery[]) => new Uint8Array(records.length).fill(1)

describe('week helpers', () => {
  it('buckets timestamps into Monday-based UTC weeks', () => {
    // 2026-10-12 is a Monday.
    const monday = Date.UTC(2026, 9, 12)
    expect(weekStartOf(weekIndexOf(monday))).toBe(monday)
    expect(weekIndexOf(Date.UTC(2026, 9, 18, 23, 59))).toBe(weekIndexOf(monday))
    expect(weekIndexOf(Date.UTC(2026, 9, 19))).toBe(weekIndexOf(monday) + 1)
    expect(weekIndexOf(Date.UTC(2026, 9, 11, 23, 59))).toBe(weekIndexOf(monday) - 1)
  })
})

describe('computeAnalytics', () => {
  const records = [
    delivery({ id: 'a', distance: 50, deliveryTime: 30, price: 20, country: 'France' }),
    delivery({
      id: 'b',
      distance: 150,
      deliveryTime: 90,
      price: 40,
      country: 'France',
      status: 'pending',
    }),
    delivery({
      id: 'c',
      distance: 2_500,
      deliveryTime: 600,
      price: 900,
      country: 'Spain',
      status: 'cancelled',
      createdAt: '2026-09-01T10:00:00.000Z',
    }),
  ]

  it('computes means and the completion rate', () => {
    const { statistics } = computeAnalytics(records, all(records))
    expect(statistics.count).toBe(3)
    expect(statistics.avgDistance).toBeCloseTo((50 + 150 + 2_500) / 3)
    expect(statistics.avgDeliveryTime).toBeCloseTo(240)
    expect(statistics.avgPrice).toBeCloseTo(320)
    expect(statistics.completionRate).toBeCloseTo(1 / 3)
  })

  it('counts every status, including zeros, in a fixed order', () => {
    const mask = Uint8Array.from([1, 1, 0])
    expect(computeAnalytics(records, mask).byStatus).toEqual([
      { status: 'completed', count: 1 },
      { status: 'pending', count: 1 },
      { status: 'cancelled', count: 0 },
    ])
  })

  it('averages price per country, highest first', () => {
    expect(computeAnalytics(records, all(records)).priceByCountry).toEqual([
      { country: 'Spain', avgPrice: 900, count: 1 },
      { country: 'France', avgPrice: 30, count: 2 },
    ])
  })

  it('zero-fills weeks across the whole dataset, even for filtered-out records', () => {
    const mask = Uint8Array.from([1, 1, 0])
    const { perWeek } = computeAnalytics(records, mask)
    // 1 Sep 2026 → 14 Oct 2026 spans 7 Monday-based weeks.
    expect(perWeek).toHaveLength(7)
    expect(perWeek[0]!.count).toBe(0)
    expect(perWeek.at(-1)!.count).toBe(2)
    expect(perWeek.at(-1)!.weekStart).toBe(Date.UTC(2026, 9, 12))
  })

  it('groups prices into distance bands', () => {
    const bands = computeAnalytics(records, all(records)).distanceBands
    expect(bands[0]).toEqual({ from: 0, to: 100, count: 1, avgPrice: 20 })
    expect(bands[1]).toEqual({ from: 100, to: 250, count: 1, avgPrice: 40 })
    expect(bands.at(-1)).toEqual({ from: 2_000, to: null, count: 1, avgPrice: 900 })
    expect(bands[2]!.avgPrice).toBeNull()
  })

  it('returns empty-safe values when nothing passes the filters', () => {
    const result = computeAnalytics(records, new Uint8Array(records.length))
    expect(result.statistics).toEqual({
      count: 0,
      avgDistance: null,
      avgDeliveryTime: null,
      avgPrice: null,
      completionRate: null,
    })
    expect(result.priceByCountry).toEqual([])
    expect(result.scatterSample).toEqual([])
  })

  it('agrees with the filter mask used by the 3D view', () => {
    const data = generateDeliveries(3_000, 4)
    const { mask, count } = applyFilters(data, { ...DEFAULT_FILTERS, vehicle: 'truck' })
    const result = computeAnalytics(data, mask)
    expect(result.statistics.count).toBe(count)
    expect(result.byStatus.reduce((s, d) => s + d.count, 0)).toBe(count)
    expect(result.perWeek.reduce((s, d) => s + d.count, 0)).toBe(count)
  })

  it('samples visible records evenly up to the sample size', () => {
    const data = generateDeliveries(5_000, 2)
    const { mask } = applyFilters(data, DEFAULT_FILTERS)
    const { scatterSample } = computeAnalytics(data, mask, { sampleSize: 100 })
    expect(scatterSample).toHaveLength(100)
    expect(scatterSample[0]!.id).toBe(data[0]!.id)
    expect(scatterSample[1]!.id).toBe(data[50]!.id)
  })
})
