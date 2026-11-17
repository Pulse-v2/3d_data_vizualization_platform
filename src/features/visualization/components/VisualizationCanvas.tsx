import { OrbitControls, PerspectiveCamera } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { useMemo } from 'react'
import type { Delivery } from '@/domain/delivery'
import { axisLabel, type AxisKey } from '../lib/axes'
import { statusColor } from '../lib/colors'
import { buildColors, buildPositions, SCENE_SIZE, type AxesConfig } from '../lib/pointBuffers'
import { PointCloud } from './PointCloud'
import { SceneAxes } from './SceneAxes'

const DEFAULT_CAMERA_POSITION: [number, number, number] = [
  SCENE_SIZE * 1.35,
  SCENE_SIZE * 0.95,
  SCENE_SIZE * 1.55,
]

type VisualizationCanvasProps = {
  records: readonly Delivery[]
  axes: AxesConfig
}

export default function VisualizationCanvas({ records, axes }: VisualizationCanvasProps) {
  // Data → typed arrays happens here, outside the renderer, and only when inputs change.
  const { positions } = useMemo(() => buildPositions(records, axes), [records, axes])
  const colors = useMemo(() => buildColors(records, (r) => statusColor(r.status)), [records])

  const labels = useMemo(
    () =>
      Object.fromEntries(
        (Object.keys(axes) as AxisKey[]).map((k) => [k, axisLabel(axes[k])]),
      ) as Record<AxisKey, string>,
    [axes],
  )

  return (
    <Canvas dpr={[1, 2]} gl={{ antialias: true }}>
      <color attach="background" args={['#0d1117']} />
      <PerspectiveCamera
        makeDefault
        position={DEFAULT_CAMERA_POSITION}
        fov={45}
        near={0.1}
        far={500}
      />
      <OrbitControls makeDefault enableDamping dampingFactor={0.08} target={[0, 0, 0]} />
      <SceneAxes labels={labels} />
      <PointCloud positions={positions} colors={colors} />
    </Canvas>
  )
}
