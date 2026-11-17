import { DELIVERY_STATUSES, VEHICLE_TYPES } from '@/domain/delivery'
import { CITIES } from './cities'
import { GENERATOR_REFERENCE_DATE, generateDeliveries, haversineKm } from './generateDeliveries'

describe('haversineKm', () => {
  it('returns ~392 km between Paris and Lyon', () => {
    expect(haversineKm(48.857, 2.352, 45.764, 4.836)).toBeCloseTo(392, -1)
  })

  it('returns 0 for identical points', () => {
    expect(haversineKm(50, 30, 50, 30)).toBe(0)
  })
})

describe('generateDeliveries', () => {
  const deliveries = generateDeliveries(5_000, 42)

  it('generates the requested number of records', () => {
    expect(deliveries).toHaveLength(5_000)
    expect(generateDeliveries(0, 1)).toEqual([])
  })

  it('is deterministic for the same seed', () => {
    expect(generateDeliveries(200, 42)).toEqual(deliveries.slice(0, 200))
  })

  it('differs between seeds', () => {
    expect(generateDeliveries(50, 1)).not.toEqual(generateDeliveries(50, 2))
  })

  it('assigns unique ids', () => {
    expect(new Set(deliveries.map((d) => d.id)).size).toBe(deliveries.length)
  })

  it('produces values within plausible ranges', () => {
    const cityNames = new Set(CITIES.map((c) => c.name))
    const earliest = GENERATOR_REFERENCE_DATE - 366 * 86_400_000
    for (const d of deliveries) {
      expect(cityNames.has(d.city)).toBe(true)
      expect(cityNames.has(d.originCity)).toBe(true)
      expect(DELIVERY_STATUSES).toContain(d.status)
      expect(VEHICLE_TYPES).toContain(d.vehicleType)
      expect(d.distance).toBeGreaterThan(0)
      expect(d.distance).toBeLessThan(6_000)
      expect(d.deliveryTime).toBeGreaterThan(0)
      expect(d.price).toBeGreaterThan(0)
      const t = Date.parse(d.createdAt)
      expect(t).toBeGreaterThanOrEqual(earliest)
      expect(t).toBeLessThanOrEqual(GENERATOR_REFERENCE_DATE)
    }
  })

  it('includes every status and vehicle type', () => {
    expect(new Set(deliveries.map((d) => d.status)).size).toBe(DELIVERY_STATUSES.length)
    expect(new Set(deliveries.map((d) => d.vehicleType)).size).toBe(VEHICLE_TYPES.length)
  })

  it('correlates price and delivery time with distance', () => {
    const short = deliveries.filter((d) => d.distance < 100)
    const long = deliveries.filter((d) => d.distance > 1_000)
    const avg = (xs: number[]) => xs.reduce((s, v) => s + v, 0) / xs.length
    expect(avg(long.map((d) => d.price))).toBeGreaterThan(avg(short.map((d) => d.price)))
    expect(avg(long.map((d) => d.deliveryTime))).toBeGreaterThan(
      avg(short.map((d) => d.deliveryTime)),
    )
  })
})
