import { frameCollector } from './frameCollector'
import { summarize } from './stats'

export type FrameStats = {
  fps: number
  /** Median and 95th-percentile frame interval, ms. */
  frameMs: number
  p95Ms: number
  /** Main-thread work per frame (median / p95), ms — independent of vsync. */
  cpuMs: number
  cpuP95Ms: number
  /** GPU time of the render pass per frame (median), ms; `null` without timer queries. */
  gpuMs: number | null
  /** Longest main-thread task during the sample (Long Tasks API; 0 if none or unsupported). */
  longestTaskMs: number
  frames: number
}

/**
 * Samples frame intervals with `requestAnimationFrame` for `durationMs`, together with the
 * per-frame CPU and GPU cost recorded by `<FrameProbe>`. FPS is capped by the display
 * (vsync), so the CPU / GPU milliseconds are the numbers that show headroom.
 */
export function sampleFrames(durationMs: number): Promise<FrameStats> {
  return new Promise((resolve) => {
    const intervals: number[] = []
    let longest = 0
    let observer: PerformanceObserver | null = null
    try {
      observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) longest = Math.max(longest, entry.duration)
      })
      observer.observe({ type: 'longtask' })
    } catch {
      observer = null
    }

    frameCollector.start()
    const start = performance.now()
    let last = start
    const tick = (now: number) => {
      intervals.push(now - last)
      last = now
      if (now - start < durationMs) {
        requestAnimationFrame(tick)
        return
      }
      observer?.disconnect()
      frameCollector.stop()
      const cpu = summarize(frameCollector.cpuMs)
      const gpu = frameCollector.gpuMs.length ? summarize(frameCollector.gpuMs).median : null
      // The first interval spans from the call to the first frame; drop it.
      const frames = intervals.slice(1)
      const s = summarize(frames)
      const elapsed = frames.reduce((sum, v) => sum + v, 0)
      resolve({
        fps: elapsed > 0 ? (frames.length * 1000) / elapsed : 0,
        frameMs: s.median,
        p95Ms: s.p95,
        cpuMs: cpu.median,
        cpuP95Ms: cpu.p95,
        gpuMs: gpu,
        longestTaskMs: longest,
        frames: frames.length,
      })
    }
    requestAnimationFrame(tick)
  })
}
