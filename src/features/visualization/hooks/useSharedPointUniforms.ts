import { useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { PerspectiveCamera } from 'three'
import { computePointScale, createSharedUniforms } from '../lib/pointMaterials'

/**
 * Uniforms shared by every material of one point layer, with the world→pixel factor kept
 * in sync with the canvas size, DPR and camera FOV.
 */
export function useSharedPointUniforms(size: number) {
  const shared = useMemo(() => createSharedUniforms(0.08), [])

  useEffect(() => {
    shared.uSize.value = size
  }, [shared, size])

  const height = useThree((s) => s.size.height)
  const dpr = useThree((s) => s.viewport.dpr)
  const camera = useThree((s) => s.camera)
  const fov = camera instanceof PerspectiveCamera ? camera.fov : 45
  useEffect(() => {
    shared.uScale.value = computePointScale(height * dpr, fov)
    shared.uPixelRatio.value = dpr
  }, [shared, height, dpr, fov])

  return shared
}
