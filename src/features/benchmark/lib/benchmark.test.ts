import { generateDeliveries } from '@/data/generateDeliveries'
import { CPU_STEPS, runCpuSuite } from './cpuSuite'
import { frameCollector } from './frameCollector'
import { sampleFrames } from './frameSampler'
import { quantile, summarize, timeIt } from './stats'

describe('stats', () => {
  it('computes nearest-rank quantiles', () => {
    const sorted = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
    expect(quantile(sorted, 0.5)).toBe(5)
    expect(quantile(sorted, 0.95)).toBe(10)
    expect(quantile(sorted, 0)).toBe(1)
    expect(quantile([], 0.5)).toBeNaN()
  })

  it('summarises unsorted samples', () => {
    expect(summarize([30, 10, 20])).toEqual({ median: 20, p95: 30, max: 30, mean: 20, count: 3 })
  })

  it('times a function after a warm-up run', async () => {
    const fn = vi.fn()
    const median = await timeIt(fn, 3)
    expect(fn).toHaveBeenCalledTimes(4)
    expect(median).toBeGreaterThanOrEqual(0)
  })
})

describe('runCpuSuite', () => {
  it('times every pipeline step, in order', async () => {
    const steps: string[] = []
    const results = await runCpuSuite(generateDeliveries(500, 1), (label) => steps.push(label))
    expect(steps).toEqual(CPU_STEPS.map((s) => s.label))
    for (const { id } of CPU_STEPS) expect(results[id]).toBeGreaterThanOrEqual(0)
  })
})

describe('sampleFrames', () => {
  let now = 0
  let callbacks: FrameRequestCallback[] = []

  beforeEach(() => {
    now = 0
    callbacks = []
    vi.spyOn(performance, 'now').mockImplementation(() => now)
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => callbacks.push(cb))
  })
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  /** Advances time frame by frame, recording per-frame costs like `<FrameProbe>` would. */
  function runFrames(intervals: number[], cpuMs: number) {
    for (const dt of intervals) {
      now += dt
      if (frameCollector.active) frameCollector.cpuMs.push(cpuMs)
      const pending = callbacks
      callbacks = []
      pending.forEach((cb) => cb(now))
    }
  }

  it('reports frame rate, frame-time percentiles and per-frame CPU cost', async () => {
    const result = sampleFrames(100)
    // The first interval (request → first frame) is discarded.
    runFrames([5, 10, 10, 10, 10, 10, 10, 10, 10, 30], 0.4)
    const stats = await result
    expect(stats.frames).toBe(9)
    expect(stats.frameMs).toBe(10)
    expect(stats.p95Ms).toBe(30)
    expect(stats.fps).toBeCloseTo(1000 / (110 / 9))
    expect(stats.cpuMs).toBe(0.4)
    expect(stats.gpuMs).toBeNull()
    expect(frameCollector.active).toBe(false)
  })
})
