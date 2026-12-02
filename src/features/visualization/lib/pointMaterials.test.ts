import { computePointScale, decodePickedIndex, encodePickIndex } from './pointMaterials'

describe('pick index encoding', () => {
  it('round-trips indices across byte boundaries', () => {
    for (const index of [0, 1, 254, 255, 256, 65_534, 65_535, 99_999, 1_000_000]) {
      expect(decodePickedIndex(encodePickIndex(index))).toBe(index)
    }
  })

  it('treats a cleared (black) pixel as no hit', () => {
    expect(decodePickedIndex([0, 0, 0, 0])).toBeNull()
  })

  it('uses three bytes, supporting up to 16.7M points', () => {
    expect(encodePickIndex(0xfffffe)).toEqual([255, 255, 255])
  })
})

describe('computePointScale', () => {
  it('equals half the buffer height at a 90° field of view', () => {
    expect(computePointScale(1000, 90)).toBeCloseTo(500)
  })
})
