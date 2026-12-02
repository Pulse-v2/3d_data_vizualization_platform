import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef, type RefObject } from 'react'
import { renderStats, resetPickStats } from '../lib/renderStats'

export type RenderStatsSnapshot = {
  fps: number
  frameMs: number
  drawCalls: number
  points: number
  visiblePoints: number
  filterMs: number
  pickMs: number
  pickLatencyMs: number
  pickCount: number
  bufferBuildMs: number
}

declare global {
  interface Window {
    /** Dev-only: latest renderer stats, read by the benchmark script. */
    __vizStats?: RenderStatsSnapshot
    __resetPickStats?: () => void
  }
}

const SAMPLE_WINDOW_MS = 500

/**
 * Dev-only probe. Accumulates frame timings inside the render loop and writes a text
 * summary straight into a DOM node twice per second — no React state, no re-renders.
 */
export function RenderStatsProbe({
  points,
  visible,
  filterMs,
  target,
}: {
  points: number
  /** Points that pass the filters. */
  visible: number
  /** Last filter evaluation time. */
  filterMs: number
  target: RefObject<HTMLElement | null>
}) {
  const gl = useThree((s) => s.gl)
  const acc = useRef({ frames: 0, start: 0, drawCalls: 0 })

  // The picking pass calls gl.render() too, which would reset the counters mid-frame.
  // Reset them ourselves once per frame instead, so the count covers the whole frame.
  useEffect(() => {
    gl.info.autoReset = false
    window.__resetPickStats = resetPickStats
    return () => {
      gl.info.autoReset = true
      delete window.__resetPickStats
    }
  }, [gl])

  useFrame(() => {
    const now = performance.now()
    const a = acc.current
    // Runs before this frame's main render: the counters hold the previous full frame.
    a.drawCalls = gl.info.render.calls
    gl.info.reset()
    if (a.start === 0) a.start = now
    a.frames++
    const elapsed = now - a.start
    if (elapsed < SAMPLE_WINDOW_MS) return

    const snapshot: RenderStatsSnapshot = {
      fps: (a.frames * 1000) / elapsed,
      frameMs: elapsed / a.frames,
      drawCalls: a.drawCalls,
      points,
      visiblePoints: visible,
      filterMs,
      pickMs: renderStats.pickMs,
      pickLatencyMs: renderStats.pickLatencyMs,
      pickCount: renderStats.pickCount,
      bufferBuildMs: renderStats.bufferBuildMs,
    }
    window.__vizStats = snapshot
    if (target.current) {
      target.current.textContent = [
        `${snapshot.fps.toFixed(0)} fps · ${snapshot.frameMs.toFixed(1)} ms`,
        `${snapshot.drawCalls} draw calls`,
        `${visible.toLocaleString('en-US')} / ${points.toLocaleString('en-US')} points`,
        `buffers ${snapshot.bufferBuildMs.toFixed(1)} ms · filter ${filterMs.toFixed(1)} ms`,
        renderStats.pickCount === 0
          ? 'pick —'
          : `pick ${snapshot.pickMs.toFixed(2)} ms (ready in ${snapshot.pickLatencyMs.toFixed(1)} ms)`,
      ].join('\n')
    }
    a.frames = 0
    a.start = now
  })

  return null
}
