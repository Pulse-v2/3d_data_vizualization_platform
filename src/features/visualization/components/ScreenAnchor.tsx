import { useFrame, useThree } from '@react-three/fiber'
import { useMemo, type RefObject } from 'react'
import { Vector3 } from 'three'
import type { Vec3 } from '../lib/camera'
import { placeBeside } from '../lib/placement'

/**
 * Pins a DOM element (positioned absolutely over the canvas) next to a 3D point. The
 * projection runs every frame and writes `style.transform` directly, so camera motion
 * never re-renders React. The element flips sides to stay inside the canvas.
 */
export function ScreenAnchor({
  position,
  target,
}: {
  position: Vec3 | null
  target: RefObject<HTMLElement | null>
}) {
  const camera = useThree((s) => s.camera)
  const size = useThree((s) => s.size)
  const v = useMemo(() => new Vector3(), [])

  useFrame(() => {
    const el = target.current
    if (!el) return
    if (!position) {
      el.style.visibility = 'hidden'
      return
    }
    v.set(position[0], position[1], position[2]).project(camera)
    // Behind the camera or outside the clip volume.
    if (v.z > 1 || v.z < -1) {
      el.style.visibility = 'hidden'
      return
    }
    const { left, top } = placeBeside(
      { x: ((v.x + 1) / 2) * size.width, y: ((1 - v.y) / 2) * size.height },
      { width: el.offsetWidth, height: el.offsetHeight },
      size,
    )
    el.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`
    el.style.visibility = 'visible'
  })

  return null
}
