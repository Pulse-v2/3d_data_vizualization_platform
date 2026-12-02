import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { Vector3, type EventDispatcher } from 'three'
import { useCameraStore } from '@/store/cameraStore'
import {
  CAMERA_ANIMATION_MS,
  computeFocusPose,
  DEFAULT_POSE,
  easeInOutCubic,
  type CameraPose,
  type Vec3,
} from '../lib/camera'
import { prefersReducedMotion } from '../lib/motion'

/** drei's OrbitControls as registered via `makeDefault`, narrowed to what we use. */
type Controls = EventDispatcher<{ start: object }> & { target: Vector3; update: () => void }

type Animation = {
  fromPosition: Vector3
  fromTarget: Vector3
  toPosition: Vector3
  toTarget: Vector3
  start: number
  duration: number
}

/**
 * Executes camera commands from `cameraStore` (reset, focus, fly) as short eased transitions of
 * both the camera position and the orbit target. Any user interaction cancels the transition.
 */
export function CameraController({
  getPointPosition,
}: {
  getPointPosition: (id: string) => Vec3 | null
}) {
  const camera = useThree((s) => s.camera)
  const controls = useThree((s) => s.controls) as Controls | null
  const command = useCameraStore((s) => s.command)
  const animation = useRef<Animation | null>(null)
  /**
   * The last command carried out, and on which camera: each command runs once, but again if
   * the default camera or controls are replaced while the scene mounts.
   */
  const done = useRef<{ nonce: number; camera: object; controls: object } | null>(null)

  useEffect(() => {
    if (!command || !controls) return
    const last = done.current
    if (last?.nonce === command.nonce && last.camera === camera && last.controls === controls)
      return
    const current: CameraPose = {
      position: camera.position.toArray(),
      target: controls.target.toArray(),
    }
    let to: CameraPose | null = null
    if (command.type === 'reset') {
      to = DEFAULT_POSE
    } else if (command.type === 'fly') {
      to = computeFocusPose(current, command.point, command.distance)
    } else {
      const point = getPointPosition(command.id)
      if (point) to = computeFocusPose(current, point)
    }
    // A focus that arrives before the point positions exist (a shared link opening
    // while the scene still mounts) waits: this runs again when `getPointPosition` changes.
    if (!to) return
    done.current = { nonce: command.nonce, camera, controls }
    animation.current = {
      fromPosition: camera.position.clone(),
      fromTarget: controls.target.clone(),
      toPosition: new Vector3(...to.position),
      toTarget: new Vector3(...to.target),
      start: performance.now(),
      duration: prefersReducedMotion() ? 0 : CAMERA_ANIMATION_MS,
    }
  }, [command, controls, camera, getPointPosition])

  useEffect(() => {
    if (!controls) return
    const cancel = () => {
      animation.current = null
    }
    controls.addEventListener('start', cancel)
    return () => controls.removeEventListener('start', cancel)
  }, [controls])

  useFrame(() => {
    const a = animation.current
    if (!a || !controls) return
    const t = a.duration === 0 ? 1 : Math.min(1, (performance.now() - a.start) / a.duration)
    const e = easeInOutCubic(t)
    camera.position.lerpVectors(a.fromPosition, a.toPosition, e)
    controls.target.lerpVectors(a.fromTarget, a.toTarget, e)
    controls.update()
    if (t >= 1) animation.current = null
  })

  return null
}
