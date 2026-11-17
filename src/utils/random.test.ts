import { createRandom, randomNormal, randomWeighted } from './random'

describe('createRandom', () => {
  it('is deterministic for a given seed', () => {
    const a = createRandom(123)
    const b = createRandom(123)
    const seqA = Array.from({ length: 5 }, a)
    const seqB = Array.from({ length: 5 }, b)
    expect(seqA).toEqual(seqB)
  })

  it('produces different sequences for different seeds', () => {
    expect(createRandom(1)()).not.toBe(createRandom(2)())
  })

  it('stays within [0, 1)', () => {
    const random = createRandom(7)
    for (let i = 0; i < 10_000; i++) {
      const v = random()
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThan(1)
    }
  })
})

describe('randomWeighted', () => {
  it('never returns zero-weight keys and follows weights roughly', () => {
    const random = createRandom(99)
    const counts = { a: 0, b: 0, c: 0 }
    for (let i = 0; i < 10_000; i++) counts[randomWeighted(random, { a: 3, b: 1, c: 0 })]++
    expect(counts.c).toBe(0)
    expect(counts.a / counts.b).toBeGreaterThan(2.5)
    expect(counts.a / counts.b).toBeLessThan(3.5)
  })
})

describe('randomNormal', () => {
  it('has mean ≈ 0 and sd ≈ 1', () => {
    const random = createRandom(5)
    const n = 20_000
    const values = Array.from({ length: n }, () => randomNormal(random))
    const mean = values.reduce((s, v) => s + v, 0) / n
    const sd = Math.sqrt(values.reduce((s, v) => s + (v - mean) ** 2, 0) / n)
    expect(Math.abs(mean)).toBeLessThan(0.05)
    expect(sd).toBeGreaterThan(0.95)
    expect(sd).toBeLessThan(1.05)
  })
})
