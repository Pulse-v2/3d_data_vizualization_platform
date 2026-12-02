import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { BufferAttribute, BufferGeometry } from 'three'
import { usePointPicking } from '../hooks/usePointPicking'
import { useSharedPointUniforms } from '../hooks/useSharedPointUniforms'
import type { ClusterSet } from '../lib/clustering'
import { prefersReducedMotion } from '../lib/motion'
import { createClusterMaterial, createPickingMaterial } from '../lib/pointMaterials'
import { TRANSITION_DURATIONS } from '../lib/transitions'

type ClusterCloudProps = {
  clusters: ClusterSet
  opacity: number
  hoveredIndex: number | null
  onHover: (index: number | null) => void
  onSelect: (index: number | null) => void
}

/**
 * Draws clusters as translucent discs whose area grows with member count — one draw call,
 * GPU-picked like the point cloud. Hover only changes a uniform.
 */
export function ClusterCloud({
  clusters,
  opacity,
  hoveredIndex,
  onHover,
  onSelect,
}: ClusterCloudProps) {
  const geometry = useMemo(() => {
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(clusters.positions, 3))
    g.setAttribute('pointColor', new BufferAttribute(clusters.colors, 3))
    g.setAttribute('pointSize', new BufferAttribute(clusters.sizes, 1))
    g.computeBoundingSphere()
    return g
  }, [clusters])
  useEffect(() => () => geometry.dispose(), [geometry])

  const shared = useSharedPointUniforms(0)
  const material = useMemo(() => createClusterMaterial(shared, 1), [shared])
  const pickingMaterial = useMemo(() => createPickingMaterial(shared, { clusters: true }), [shared])
  useEffect(
    () => () => {
      material.dispose()
      pickingMaterial.dispose()
    },
    [material, pickingMaterial],
  )

  useEffect(() => {
    material.uniforms.uOpacity!.value = opacity
  }, [material, opacity])
  useEffect(() => {
    material.uniforms.uHoveredIndex!.value = hoveredIndex ?? -1
  }, [material, hoveredIndex])

  // Fades in while the point cloud fades out (see PointCloud's `hidden`).
  useEffect(() => {
    material.uniforms.uFade!.value = prefersReducedMotion() ? 1 : 0
  }, [material])
  useFrame((_, delta) => {
    const fade = material.uniforms.uFade!
    if (fade.value < 1) fade.value = Math.min(1, fade.value + delta / TRANSITION_DURATIONS.fade)
  })

  usePointPicking({ geometry, material: pickingMaterial, onHover, onSelect })

  // Rendered after the (hidden) point cloud so translucent discs blend over the grid.
  return <points geometry={geometry} material={material} renderOrder={1} />
}
