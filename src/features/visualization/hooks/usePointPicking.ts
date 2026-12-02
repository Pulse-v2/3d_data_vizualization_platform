import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import {
  Color,
  type EventDispatcher,
  PerspectiveCamera,
  Points,
  RGBAFormat,
  Scene,
  UnsignedByteType,
  WebGLRenderTarget,
  type BufferGeometry,
  type ShaderMaterial,
} from 'three'
import { decodePickedIndex } from '../lib/pointMaterials'
import { recordPick } from '../lib/renderStats'

/** Pointer travel (CSS px) below which a press+release counts as a click, not a drag. */
const CLICK_TOLERANCE_PX = 4

type PickingOptions = {
  geometry: BufferGeometry
  material: ShaderMaterial
  onHover: (index: number | null) => void
  onSelect: (index: number | null) => void
  /** Anything that changes what is drawn without changing `geometry` (e.g. the filter mask). */
  contentKey?: unknown
  /** When false, nothing is picked and any current hover is cleared. Defaults to true. */
  enabled?: boolean
  /**
   * Checked every frame: while it returns true (e.g. points are animating) picking is
   * suspended and any hover is cleared, without re-rendering React.
   */
  paused?: () => boolean
}

/**
 * GPU picking: renders the cloud with index-encoded colours into a 1×1 render target
 * positioned under the pointer, then reads that single pixel back asynchronously.
 *
 * Cost is independent of the number of points on the CPU side (no raycasting over
 * every vertex), and at most one pick runs per frame — only when the pointer or the
 * camera moved.
 */
export function usePointPicking({
  geometry,
  material,
  onHover,
  onSelect,
  contentKey,
  enabled = true,
  paused,
}: PickingOptions) {
  const gl = useThree((s) => s.gl)
  const camera = useThree((s) => s.camera)
  // drei's <OrbitControls makeDefault> registers here; R3F types it without events.
  const controls = useThree((s) => s.controls) as EventDispatcher<{ change: object }> | null

  const handlers = useRef({ onHover, onSelect, paused })
  useLayoutEffect(() => {
    handlers.current = { onHover, onSelect, paused }
  })

  const target = useMemo(
    () => new WebGLRenderTarget(1, 1, { format: RGBAFormat, type: UnsignedByteType }),
    [],
  )
  const scene = useMemo(() => new Scene(), [])
  useEffect(() => () => target.dispose(), [target])

  useEffect(() => {
    const points = new Points(geometry, material)
    points.frustumCulled = false
    scene.add(points)
    return () => {
      scene.remove(points)
    }
  }, [scene, geometry, material])

  const state = useRef({
    x: 0,
    y: 0,
    inside: false,
    dirty: false,
    pressed: false,
    downX: 0,
    downY: 0,
    lastHover: null as number | null,
    enabled,
    /** A hover pick is waiting for its GPU readback. */
    inFlight: false,
    disposed: false,
  })
  const clearColor = useMemo(() => new Color(), [])

  /**
   * Renders the picking pass synchronously, but reads the pixel back asynchronously
   * (PBO + fence via `readRenderTargetPixelsAsync`), so the main thread never waits for
   * the GPU to drain its queue. The result arrives a frame or two later.
   */
  const pick = useMemo(
    () =>
      async (x: number, y: number): Promise<number | null> => {
        if (!(camera instanceof PerspectiveCamera)) return null
        const started = performance.now()
        const dpr = gl.getPixelRatio()
        const canvas = gl.domElement
        const width = canvas.clientWidth * dpr
        const height = canvas.clientHeight * dpr

        camera.setViewOffset(width, height, Math.floor(x * dpr), Math.floor(y * dpr), 1, 1)
        const previousTarget = gl.getRenderTarget()
        gl.getClearColor(clearColor)
        const previousAlpha = gl.getClearAlpha()

        gl.setRenderTarget(target)
        gl.setClearColor(0x000000, 0)
        gl.clear()
        gl.render(scene, camera)
        // Issues readPixels into a pixel-pack buffer now; resolves once the GPU is done.
        const readback = gl.readRenderTargetPixelsAsync(target, 0, 0, 1, 1, new Uint8Array(4))

        gl.setRenderTarget(previousTarget)
        gl.setClearColor(clearColor, previousAlpha)
        camera.clearViewOffset()
        const blockingMs = performance.now() - started

        const pixel = await readback
        recordPick(blockingMs, performance.now() - started)
        return decodePickedIndex(pixel)
      },
    [gl, camera, scene, target, clearColor],
  )

  const applyHover = useMemo(
    () => (index: number | null) => {
      const s = state.current
      if (index === s.lastHover) return
      s.lastHover = index
      gl.domElement.style.cursor = index === null ? '' : 'pointer'
      handlers.current.onHover(index)
    },
    [gl],
  )

  useEffect(() => {
    const canvas = gl.domElement
    const s = state.current

    const setPointer = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      s.x = e.clientX - rect.left
      s.y = e.clientY - rect.top
    }
    const onMove = (e: PointerEvent) => {
      setPointer(e)
      s.inside = true
      s.dirty = true
    }
    const onLeave = () => {
      s.inside = false
      s.dirty = false
      applyHover(null)
    }
    const onDown = (e: PointerEvent) => {
      setPointer(e)
      s.pressed = true
      s.downX = s.x
      s.downY = s.y
      applyHover(null)
    }
    const onUp = (e: PointerEvent) => {
      if (!s.pressed) return
      s.pressed = false
      setPointer(e)
      s.dirty = true
      const isPaused = handlers.current.paused?.() ?? false
      if (
        s.enabled &&
        !isPaused &&
        Math.hypot(s.x - s.downX, s.y - s.downY) <= CLICK_TOLERANCE_PX
      ) {
        pick(s.x, s.y)
          .then((index) => {
            if (!s.disposed) handlers.current.onSelect(index)
          })
          .catch(() => {})
      }
    }

    s.disposed = false
    canvas.addEventListener('pointermove', onMove)
    canvas.addEventListener('pointerleave', onLeave)
    canvas.addEventListener('pointerdown', onDown)
    canvas.addEventListener('pointerup', onUp)
    return () => {
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerleave', onLeave)
      canvas.removeEventListener('pointerdown', onDown)
      canvas.removeEventListener('pointerup', onUp)
      canvas.style.cursor = ''
      s.disposed = true
    }
  }, [gl, pick, applyHover])

  // Camera motion (damping, zoom) changes what is under a still pointer.
  useEffect(() => {
    if (!controls) return
    const markDirty = () => {
      state.current.dirty = true
    }
    controls.addEventListener('change', markDirty)
    return () => controls.removeEventListener('change', markDirty)
  }, [controls])

  // New dataset or a different set of visible points: the hover result is stale.
  useEffect(() => {
    state.current.dirty = true
  }, [geometry, contentKey])

  useEffect(() => {
    const s = state.current
    s.enabled = enabled
    if (enabled) s.dirty = true
    else if (s.lastHover !== null) applyHover(null)
  }, [enabled, applyHover])

  // At most one hover pick in flight; if the pointer moves meanwhile, `dirty` stays set
  // and the next frame picks again with the latest position.
  useFrame(() => {
    const s = state.current
    if (handlers.current.paused?.()) {
      if (s.lastHover !== null) applyHover(null)
      // Pick again once the pause ends: what is under the pointer has changed.
      s.dirty = true
      return
    }
    if (!s.enabled || !s.dirty || !s.inside || s.pressed || s.inFlight) return
    s.dirty = false
    s.inFlight = true
    pick(s.x, s.y)
      .then((index) => {
        if (!s.disposed && s.enabled && s.inside && !s.pressed) applyHover(index)
      })
      .catch(() => {})
      .finally(() => {
        s.inFlight = false
      })
  })
}
