import type { Delivery } from '@/domain/delivery'
import { buildColors, buildPositions, resolveAxisDomain, SCENE_HALF } from './pointBuffers'

const make = (overrides: Partial<Delivery>): Delivery => ({
  id: 'DLV-1',
  customer: 'Test',
  originCity: 'Paris',
  city: 'Lyon',
  country: 'France',
  latitude: 45,
  longitude: 4,
  deliveryTime: 60,
  distance: 100,
  price: 50,
  status: 'completed',
  vehicleType: 'van',
  createdAt: '2026-01-01T00:00:00.000Z',
  ...overrides,
})

const records = [
  make({ distance: 0, deliveryTime: 10, price: 100 }),
  make({ distance: 50, deliveryTime: 20, price: 200 }),
  make({ distance: 100, deliveryTime: 30, price: 300 }),
]

describe('resolveAxisDomain', () => {
  it('uses data extent unless overridden', () => {
    expect(resolveAxisDomain(records, { field: 'distance' })).toEqual({
      field: 'distance',
      scale: 'linear',
      min: 0,
      max: 100,
    })
    expect(resolveAxisDomain(records, { field: 'distance', max: 200 }).max).toBe(200)
  })
})

describe('buildPositions', () => {
  it('maps each axis into the scene cube', () => {
    const { positions } = buildPositions(records, {
      x: { field: 'distance' },
      y: { field: 'deliveryTime' },
      z: { field: 'price' },
    })
    expect(positions).toHaveLength(9)
    expect(Array.from(positions.slice(0, 3))).toEqual([-SCENE_HALF, -SCENE_HALF, -SCENE_HALF])
    expect(Array.from(positions.slice(3, 6))).toEqual([0, 0, 0])
    expect(Array.from(positions.slice(6, 9))).toEqual([SCENE_HALF, SCENE_HALF, SCENE_HALF])
  })

  it('clamps values outside an overridden domain', () => {
    const { positions } = buildPositions(records, {
      x: { field: 'distance', max: 50 },
      y: { field: 'deliveryTime' },
      z: { field: 'price' },
    })
    expect(positions[6]).toBe(SCENE_HALF)
  })
})

describe('buildColors', () => {
  it('writes one RGB triple per record', () => {
    const colors = buildColors(records, () => [0.25, 0.5, 1])
    expect(Array.from(colors)).toEqual([0.25, 0.5, 1, 0.25, 0.5, 1, 0.25, 0.5, 1])
  })
})
