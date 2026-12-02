import { findNearestPoint } from '@/features/analytics/lib/nearestPoint'
import { prefersReducedMotion } from './motion'
import { ANCHOR_OFFSET_PX, placeBeside } from './placement'
import { recordPick, renderStats, resetPickStats } from './renderStats'

describe('placeBeside', () => {
  const container = { width: 800, height: 600 }
  const box = { width: 200, height: 100 }

  it('places the box above and to the right of the point', () => {
    expect(placeBeside({ x: 100, y: 300 }, box, container)).toEqual({
      left: 100 + ANCHOR_OFFSET_PX,
      top: 300 - 100 - ANCHOR_OFFSET_PX,
    })
  })

  it('flips to the left near the right edge', () => {
    expect(placeBeside({ x: 700, y: 300 }, box, container).left).toBe(700 - ANCHOR_OFFSET_PX - 200)
  })

  it('stays inside the container vertically', () => {
    expect(placeBeside({ x: 100, y: 10 }, box, container).top).toBe(4)
    expect(placeBeside({ x: 100, y: 5_000 }, box, container).top).toBe(600 - 100 - 4)
  })
})

describe('findNearestPoint', () => {
  const points = [10, 10, 50, 50, 52, 52]

  it('returns the closest point within the radius', () => {
    expect(findNearestPoint(points, 53, 53)).toBe(2)
    expect(findNearestPoint(points, 12, 9)).toBe(0)
  })

  it('returns null when nothing is close enough', () => {
    expect(findNearestPoint(points, 100, 100)).toBeNull()
    expect(findNearestPoint(points, 20, 10, 5)).toBeNull()
  })
})

describe('renderStats', () => {
  afterEach(resetPickStats)

  it('averages pick timings and resets them', () => {
    recordPick(1, 10)
    expect(renderStats).toMatchObject({ pickCount: 1, pickMs: 1, pickLatencyMs: 10 })
    recordPick(2, 20)
    expect(renderStats.pickMs).toBeCloseTo(1.1)
    expect(renderStats.pickLatencyMs).toBeCloseTo(11)
    resetPickStats()
    expect(renderStats).toMatchObject({ pickCount: 0, pickMs: 0, pickLatencyMs: 0 })
  })
})

describe('prefersReducedMotion', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('follows the media query and is false where matchMedia is missing', () => {
    expect(prefersReducedMotion()).toBe(false)
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduce') }))
    expect(prefersReducedMotion()).toBe(true)
  })
})
