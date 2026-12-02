import { AttributeTransition, STAGGER, staggerDelay, staggeredMix } from './transitions'

/** What the shader draws for item `i`, component `k`. */
const drawn = (t: AttributeTransition, i: number, k = 0) => {
  const j = i * t.itemSize + k
  return t.from[j]! + (t.to[j]! - t.from[j]!) * t.mixAt(i)
}

describe('stagger', () => {
  it('spreads start delays over [0, STAGGER)', () => {
    const delays = Array.from({ length: 1_000 }, (_, i) => staggerDelay(i))
    expect(Math.min(...delays)).toBeGreaterThanOrEqual(0)
    expect(Math.max(...delays)).toBeLessThan(STAGGER)
    // Evenly spread: every tenth of the range is used.
    const buckets = new Set(delays.map((d) => Math.floor((d / STAGGER) * 10)))
    expect(buckets.size).toBe(10)
  })

  it('starts every point at 0 and lands every point at 1', () => {
    for (const i of [0, 1, 7, 999, 99_999]) {
      expect(staggeredMix(0, i)).toBe(0)
      expect(staggeredMix(1, i)).toBe(1)
    }
  })

  it('never moves a point backwards', () => {
    let previous = 0
    for (let p = 0; p <= 1; p += 0.01) {
      const m = staggeredMix(p, 42)
      expect(m).toBeGreaterThanOrEqual(previous)
      previous = m
    }
  })
})

describe('AttributeTransition', () => {
  it('jumps straight to new values when not animating', () => {
    const t = new AttributeTransition([0, 0], 1, false)
    t.retarget([5, 6], false)
    expect(t.running).toBe(false)
    expect([drawn(t, 0), drawn(t, 1)]).toEqual([5, 6])
  })

  it('animates from the old values to the new ones', () => {
    const t = new AttributeTransition([0, 0, 0], 3, true)
    t.retarget([10, 20, 30], true)
    expect(t.running).toBe(true)
    expect(drawn(t, 0, 2)).toBe(0)
    while (t.advance(0.1, 1));
    expect(drawn(t, 0, 2)).toBe(30)
    expect(t.uniformValue).toBe(1)
  })

  it.each([true, false])(
    'does not jump when retargeted mid-flight (staggered: %s)',
    (staggered) => {
      const items = 50
      const t = new AttributeTransition(new Float32Array(items), 1, staggered)
      t.retarget(new Float32Array(items).fill(100), true)
      t.advance(0.4, 1)
      const before = Array.from({ length: items }, (_, i) => drawn(t, i))
      expect(before.some((v) => v > 0 && v < 100)).toBe(true)

      t.retarget(new Float32Array(items).fill(-100), true)
      const after = Array.from({ length: items }, (_, i) => drawn(t, i))
      after.forEach((v, i) => expect(v).toBeCloseTo(before[i]!, 4))
    },
  )

  it('finishes instantly with a zero duration', () => {
    const t = new AttributeTransition([0], 1, false)
    t.retarget([1], true)
    expect(t.advance(0.016, 0)).toBe(false)
    expect(drawn(t, 0)).toBe(1)
  })
})
