import { useFrame } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { BufferAttribute, BufferGeometry, type Points, type Vector3 } from 'three'
import { usePointPicking } from '../hooks/usePointPicking'
import { useSharedPointUniforms } from '../hooks/useSharedPointUniforms'
import { prefersReducedMotion } from '../lib/motion'
import {
  createPickingMaterial,
  createPointMaterial,
  MAX_DETAIL_POINT_PIXELS,
  MAX_POINT_PIXELS,
} from '../lib/pointMaterials'
import { AttributeTransition, TRANSITION_DURATIONS } from '../lib/transitions'
import { PointHighlight } from './PointHighlight'

export type PointCloudProps = {
  /** Flat `[x, y, z, …]` positions in world units. */
  positions: Float32Array
  /** Flat `[r, g, b, …]` colours in 0–1 (sRGB). Same length as `positions`. */
  colors: Float32Array
  /** One byte per point: 1 = visible, 0 = hidden (e.g. by filters). `null` shows every point. */
  visibility: Uint8Array | null
  /** Point diameter in world units. */
  size: number
  opacity: number
  /**
   * Hide the cloud (e.g. while clusters stand in for it) without dropping its GPU buffers.
   * Hidden points are not pickable; the selection highlight stays visible.
   */
  hidden?: boolean
  /** Close-up look: larger points shaded as small spheres. */
  detail?: boolean
  hoveredIndex: number | null
  selectedIndex: number | null
  onHover: (index: number | null) => void
  onSelect: (index: number | null) => void
}

const DURATIONS = TRANSITION_DURATIONS

/** Moves `current` towards `target` by at most `step`. */
const approach = (current: number, target: number, step: number) =>
  current < target ? Math.min(target, current + step) : Math.max(target, current - step)

const allVisible = (n: number) => new Uint8Array(n).fill(1)

/**
 * Renders any number of points in a single draw call with a custom shader. It knows
 * nothing about the domain model: callers pass typed arrays and indices.
 *
 * New positions, colours or visibility are not swapped in: the GPU interpolates from what
 * is on screen to the new values (layouts with a per-point stagger), so the buffers are
 * uploaded once per change and every frame of the animation only updates a few uniforms.
 * The geometry itself is rebuilt only when the number of points changes.
 */
export function PointCloud({
  positions,
  colors,
  visibility,
  size,
  opacity,
  hidden = false,
  detail = false,
  hoveredIndex,
  selectedIndex,
  onHover,
  onSelect,
}: PointCloudProps) {
  const count = positions.length / 3

  const buffers = useMemo(() => {
    const zeros = new Float32Array(count * 3)
    const position = new AttributeTransition(zeros, 3, true)
    const color = new AttributeTransition(zeros, 3, false)
    const visible = new AttributeTransition(new Float32Array(count), 1, false)
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(position.to, 3))
    geometry.setAttribute('positionFrom', new BufferAttribute(position.from, 3))
    geometry.setAttribute('pointColor', new BufferAttribute(color.to, 3))
    geometry.setAttribute('pointColorFrom', new BufferAttribute(color.from, 3))
    geometry.setAttribute('pointVisible', new BufferAttribute(visible.to, 1))
    geometry.setAttribute('pointVisibleFrom', new BufferAttribute(visible.from, 1))
    // A fresh geometry shows its first data immediately; later changes animate.
    return {
      geometry,
      position,
      color,
      visible,
      filled: { position: false, color: false, visible: false },
    }
  }, [count])
  const { geometry } = buffers
  useEffect(() => () => geometry.dispose(), [geometry])

  // Materials are created once; props flow in through the shared uniform objects.
  const shared = useSharedPointUniforms(size)
  const material = useMemo(() => createPointMaterial(shared, 1), [shared])
  const pickingMaterial = useMemo(() => createPickingMaterial(shared), [shared])
  useEffect(
    () => () => {
      material.dispose()
      pickingMaterial.dispose()
    },
    [material, pickingMaterial],
  )

  // Layout effects: the new targets are in place before the next frame is drawn.
  useLayoutEffect(() => {
    const animate = buffers.filled.position && !prefersReducedMotion()
    buffers.position.retarget(positions, animate)
    buffers.filled.position = true
    geometry.getAttribute('position').needsUpdate = true
    geometry.getAttribute('positionFrom').needsUpdate = true
    shared.uPositionMix.value = buffers.position.uniformValue
  }, [buffers, geometry, shared, positions])

  useLayoutEffect(() => {
    const animate = buffers.filled.color && !prefersReducedMotion()
    buffers.color.retarget(colors, animate)
    buffers.filled.color = true
    geometry.getAttribute('pointColor').needsUpdate = true
    geometry.getAttribute('pointColorFrom').needsUpdate = true
    material.uniforms.uColorMix!.value = buffers.color.uniformValue
  }, [buffers, geometry, material, colors])

  useLayoutEffect(() => {
    const next = visibility && visibility.length === count ? visibility : allVisible(count)
    const animate = buffers.filled.visible && !prefersReducedMotion()
    buffers.visible.retarget(next, animate)
    buffers.filled.visible = true
    geometry.getAttribute('pointVisible').needsUpdate = true
    geometry.getAttribute('pointVisibleFrom').needsUpdate = true
    material.uniforms.uVisibilityMix!.value = buffers.visible.uniformValue
  }, [buffers, geometry, material, visibility, count])

  useEffect(() => {
    material.uniforms.uOpacity!.value = opacity
  }, [material, opacity])
  useEffect(() => {
    shared.uMaxPixels.value = detail ? MAX_DETAIL_POINT_PIXELS : MAX_POINT_PIXELS
  }, [shared, detail])

  const points = useRef<Points>(null)
  const latest = useRef({ hidden, detail, selectedIndex })
  useLayoutEffect(() => {
    latest.current = { hidden, detail, selectedIndex }
  })

  useFrame((_, delta) => {
    const { hidden, detail, selectedIndex } = latest.current
    const instant = prefersReducedMotion()
    const u = material.uniforms
    const fadeStep = instant ? 1 : delta / DURATIONS.fade

    if (buffers.position.advance(delta, instant ? 0 : DURATIONS.position)) {
      shared.uPositionMix.value = buffers.position.uniformValue
    } else shared.uPositionMix.value = 1
    if (buffers.color.advance(delta, instant ? 0 : DURATIONS.color)) {
      u.uColorMix!.value = buffers.color.uniformValue
    } else u.uColorMix!.value = 1
    if (buffers.visible.advance(delta, instant ? 0 : DURATIONS.visibility)) {
      u.uVisibilityMix!.value = buffers.visible.uniformValue
    } else u.uVisibilityMix!.value = 1

    u.uDetail!.value = approach(u.uDetail!.value as number, detail ? 1 : 0, fadeStep)
    u.uFade!.value = approach(u.uFade!.value as number, hidden ? 0 : 1, fadeStep)
    if (points.current) points.current.visible = (u.uFade!.value as number) > 0

    // Selection spotlight follows the selected point, also while it is flying.
    const focused = selectedIndex !== null && !hidden
    u.uFocusStrength!.value = approach(u.uFocusStrength!.value as number, focused ? 1 : 0, fadeStep)
    if (focused) {
      const m = buffers.position.mixAt(selectedIndex)
      const o = selectedIndex * 3
      const { from, to } = buffers.position
      ;(u.uFocusPoint!.value as Vector3).set(
        from[o]! + (to[o]! - from[o]!) * m,
        from[o + 1]! + (to[o + 1]! - from[o + 1]!) * m,
        from[o + 2]! + (to[o + 2]! - from[o + 2]!) * m,
      )
    }
  })

  usePointPicking({
    geometry,
    material: pickingMaterial,
    onHover,
    onSelect,
    contentKey: visibility,
    enabled: !hidden,
    // While points fly, what is under the pointer changes every frame and the tooltip
    // would point at the destination: pause hovering until they land.
    paused: () => buffers.position.running,
  })

  return (
    <>
      <points
        ref={points}
        geometry={geometry}
        material={material}
        // Positions animate inside the shader, so three's bounding sphere would be stale.
        frustumCulled={false}
      />
      <PointHighlight
        shared={shared}
        position={buffers.position}
        color={buffers.color}
        index={hidden || hoveredIndex === selectedIndex ? null : hoveredIndex}
        variant="hover"
      />
      <PointHighlight
        shared={shared}
        position={buffers.position}
        color={buffers.color}
        index={selectedIndex}
        variant="selected"
      />
    </>
  )
}
