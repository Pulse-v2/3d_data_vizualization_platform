import { createRangeMapping, SLIDER_STEPS } from './rangeMapping'

describe('createRangeMapping', () => {
  const mapping = createRangeMapping([4.6, 3_120.2])

  it('rounds the domain outwards to whole units', () => {
    expect(mapping.domain).toEqual([4, 3_121])
  })

  it('maps the track ends onto the domain and back', () => {
    expect(mapping.toValue(0)).toBeCloseTo(4)
    expect(mapping.toValue(SLIDER_STEPS)).toBeCloseTo(3_121)
    expect(mapping.toPosition(4)).toBe(0)
    expect(mapping.toPosition(3_121)).toBe(SLIDER_STEPS)
    expect(mapping.toPosition(1e9)).toBe(SLIDER_STEPS)
  })

  it('is logarithmic: the midpoint is far below the arithmetic mean', () => {
    const mid = mapping.toValue(SLIDER_STEPS / 2)
    expect(mid).toBeGreaterThan(4)
    expect(mid).toBeLessThan((4 + 3_121) / 4)
  })

  it('leaves a side open when its thumb is at the end of the track', () => {
    expect(mapping.toRange([0, SLIDER_STEPS])).toEqual({ min: null, max: null })
    const range = mapping.toRange([250, SLIDER_STEPS])
    expect(range.max).toBeNull()
    expect(range.min).toBe(Math.floor(mapping.toValue(250)))
  })

  it('rounds the minimum down and the maximum up', () => {
    const { min, max } = mapping.toRange([300, 700])
    expect(min).toBeLessThanOrEqual(mapping.toValue(300))
    expect(max).toBeGreaterThanOrEqual(mapping.toValue(700))
    expect(Number.isInteger(min)).toBe(true)
    expect(Number.isInteger(max)).toBe(true)
  })

  it('round-trips stored ranges to nearby thumb positions', () => {
    expect(mapping.fromRange({ min: null, max: null })).toEqual([0, SLIDER_STEPS])
    const [lo, hi] = mapping.fromRange(mapping.toRange([300, 700]))
    expect(Math.abs(lo - 300)).toBeLessThanOrEqual(2)
    expect(Math.abs(hi - 700)).toBeLessThanOrEqual(2)
  })
})
