import { SCENE_SIZE } from './pointBuffers'

export type Vec3 = readonly [number, number, number]
export type CameraPose = { position: Vec3; target: Vec3 }

export const DEFAULT_POSE: CameraPose = {
  position: [SCENE_SIZE * 1.35, SCENE_SIZE * 0.95, SCENE_SIZE * 1.55],
  target: [0, 0, 0],
}

/** Distance from a focused point to the camera, in world units (the data cube is 10 wide). */
export const FOCUS_DISTANCE = 3.5

/**
 * Pose that looks at `point` from `distance` away while keeping the current viewing
 * direction, so focusing feels like a zoom rather than a jump to a new angle.
 */
export function computeFocusPose(current: CameraPose, point: Vec3, distance = FOCUS_DISTANCE) {
  let dx = current.position[0] - current.target[0]
  let dy = current.position[1] - current.target[1]
  let dz = current.position[2] - current.target[2]
  let length = Math.hypot(dx, dy, dz)
  if (length < 1e-6) {
    // Degenerate: camera sits on its target. Fall back to the default direction.
    ;[dx, dy, dz] = DEFAULT_POSE.position
    length = Math.hypot(dx, dy, dz)
  }
  const k = distance / length
  return {
    position: [point[0] + dx * k, point[1] + dy * k, point[2] + dz * k],
    target: point,
  } satisfies CameraPose
}

export const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

/** Camera transition length; transitions are instant when the user prefers reduced motion. */
export const CAMERA_ANIMATION_MS = 650
