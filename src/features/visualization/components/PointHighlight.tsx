import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { BufferAttribute, BufferGeometry } from 'three'
import { prefersReducedMotion } from '../lib/motion'
import {
  createHighlightMaterial,
  type HighlightStyle,
  type SharedPointUniforms,
} from '../lib/pointMaterials'
import type { AttributeTransition } from '../lib/transitions'

const VARIANTS = {
  hover: { ringColor: '#e6edf3', ringOuter: 1, ringWidth: 0.22, sizeMultiplier: 2.2, pulse: false },
  // A larger sprite whose ring sits at ~2/3 of the radius (the same on-screen ring as
  // before); the outer third is where the pulse ripples out.
  selected: {
    ringColor: '#7dd3fc',
    ringOuter: 0.64,
    ringWidth: 0.2,
    sizeMultiplier: 4.6,
    pulse: true,
  },
} as const satisfies Record<string, HighlightStyle>

type PointHighlightProps = {
  shared: SharedPointUniforms
  /** The cloud's own transitions: the overlay flies and recolours with its point. */
  position: AttributeTransition
  color: AttributeTransition
  index: number | null
  variant: keyof typeof VARIANTS
}

/**
 * A one-vertex overlay drawn on top of the cloud (no depth test), so a highlighted point
 * is never hidden behind its neighbours. Each frame it copies 9 floats for its point; the
 * cloud's buffers are untouched. Sharing the layout-transition uniform and using the
 * point's index for the stagger keeps it glued to its point mid-flight.
 */
export function PointHighlight({ shared, position, color, index, variant }: PointHighlightProps) {
  const geometry = useMemo(() => {
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(new Float32Array(3), 3))
    g.setAttribute('positionFrom', new BufferAttribute(new Float32Array(3), 3))
    g.setAttribute('pointColor', new BufferAttribute(new Float32Array(3), 3))
    return g
  }, [])
  const material = useMemo(
    () => createHighlightMaterial(shared, VARIANTS[variant]),
    [shared, variant],
  )
  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(() => () => material.dispose(), [material])

  const visible = index !== null && index * 3 + 2 < position.to.length

  useFrame((state) => {
    if (!visible) return
    const o = index * 3
    const to = geometry.getAttribute('position') as BufferAttribute
    const from = geometry.getAttribute('positionFrom') as BufferAttribute
    const rgb = geometry.getAttribute('pointColor') as BufferAttribute
    to.setXYZ(0, position.to[o]!, position.to[o + 1]!, position.to[o + 2]!)
    from.setXYZ(0, position.from[o]!, position.from[o + 1]!, position.from[o + 2]!)
    const m = color.mixAt(index)
    const c = (k: number) => color.from[o + k]! + (color.to[o + k]! - color.from[o + k]!) * m
    rgb.setXYZ(0, c(0), c(1), c(2))
    to.needsUpdate = from.needsUpdate = rgb.needsUpdate = true
    material.uniforms.uIndexOffset!.value = index
    material.uniforms.uTime!.value = state.clock.elapsedTime
    material.uniforms.uPulse!.value = VARIANTS[variant].pulse && !prefersReducedMotion() ? 1 : 0
  })

  return (
    <points
      geometry={geometry}
      material={material}
      visible={visible}
      renderOrder={variant === 'selected' ? 11 : 10}
      frustumCulled={false}
    />
  )
}
