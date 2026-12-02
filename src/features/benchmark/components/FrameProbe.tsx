import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { frameCollector } from '../lib/frameCollector'

type TimerExt = { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number }

/**
 * Takes over rendering (a positive-priority `useFrame` disables R3F's automatic render) to
 * time each frame: from the first `useFrame` callback to the end of `gl.render`, plus the
 * GPU time of the render pass via `EXT_disjoint_timer_query_webgl2` where available.
 */
export function FrameProbe() {
  const gl = useThree((s) => s.gl)
  const frameStart = useRef(0)
  const timer = useMemo(() => {
    const ctx = gl.getContext()
    if (!(ctx instanceof WebGL2RenderingContext)) return null
    const ext = ctx.getExtension('EXT_disjoint_timer_query_webgl2') as TimerExt | null
    return ext ? { ctx, ext, pending: [] as WebGLQuery[] } : null
  }, [gl])

  useEffect(() => {
    frameCollector.gpuTimerSupported = timer !== null
    return () => {
      timer?.pending.forEach((q) => timer.ctx.deleteQuery(q))
    }
  }, [timer])

  // Runs first in every frame.
  useFrame(() => {
    frameStart.current = performance.now()
  }, -1_000)

  // Runs last and renders.
  useFrame(({ scene, camera }) => {
    let query: WebGLQuery | null = null
    if (timer && frameCollector.active) {
      query = timer.ctx.createQuery()
      if (query) timer.ctx.beginQuery(timer.ext.TIME_ELAPSED_EXT, query)
    }
    gl.render(scene, camera)
    if (query && timer) {
      timer.ctx.endQuery(timer.ext.TIME_ELAPSED_EXT)
      timer.pending.push(query)
    }
    if (frameCollector.active) frameCollector.cpuMs.push(performance.now() - frameStart.current)

    // Collect finished GPU timings (they arrive a few frames later).
    if (!timer) return
    const { ctx, ext, pending } = timer
    while (pending.length > 0) {
      const q = pending[0]!
      if (!ctx.getQueryParameter(q, ctx.QUERY_RESULT_AVAILABLE)) break
      pending.shift()
      const disjoint = ctx.getParameter(ext.GPU_DISJOINT_EXT) as boolean
      if (!disjoint && frameCollector.active) {
        frameCollector.gpuMs.push((ctx.getQueryParameter(q, ctx.QUERY_RESULT) as number) / 1e6)
      }
      ctx.deleteQuery(q)
    }
  }, 1)

  return null
}
