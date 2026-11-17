import { clamp, createScale, extent, mapRange, normalizeValue } from './scale'

describe('normalizeValue', () => {
  it('maps the domain onto [0, 1]', () => {
    expect(normalizeValue(0, 0, 10)).toBe(0)
    expect(normalizeValue(5, 0, 10)).toBe(0.5)
    expect(normalizeValue(10, 0, 10)).toBe(1)
  })

  it('extrapolates outside the domain', () => {
    expect(normalizeValue(15, 0, 10)).toBe(1.5)
  })

  it('returns 0.5 for a degenerate domain', () => {
    expect(normalizeValue(3, 3, 3)).toBe(0.5)
  })
})

describe('mapRange', () => {
  it('maps between arbitrary ranges, including inverted output', () => {
    expect(mapRange(50, 0, 100, -5, 5)).toBe(0)
    expect(mapRange(0, 0, 100, 5, -5)).toBe(5)
  })
})

describe('createScale', () => {
  it('exposes domain and range', () => {
    const scale = createScale([0, 200], [-1, 1])
    expect(scale(100)).toBe(0)
    expect(scale.domain).toEqual([0, 200])
    expect(scale.range).toEqual([-1, 1])
  })

  it('supports a log scale that spreads long-tailed values', () => {
    const scale = createScale([0, 999], [0, 3], { type: 'log' })
    expect(scale.type).toBe('log')
    expect(scale(0)).toBe(0)
    expect(scale(9)).toBeCloseTo(1)
    expect(scale(99)).toBeCloseTo(2)
    expect(scale(999)).toBeCloseTo(3)
    expect(scale(-5)).toBe(0)
  })

  it('clamps output only when requested', () => {
    expect(createScale([0, 10], [0, 1])(20)).toBe(2)
    expect(createScale([0, 10], [0, 1], { clampOutput: true })(20)).toBe(1)
    expect(createScale([0, 10], [1, 0], { clampOutput: true })(20)).toBe(0)
  })
})

describe('clamp / extent', () => {
  it('clamps', () => {
    expect(clamp(-1, 0, 1)).toBe(0)
    expect(clamp(2, 0, 1)).toBe(1)
  })

  it('computes extent and handles empty input', () => {
    expect(extent([3, -2, 7], (v) => v)).toEqual([-2, 7])
    expect(extent([], (v: number) => v)).toEqual([0, 0])
  })
})
