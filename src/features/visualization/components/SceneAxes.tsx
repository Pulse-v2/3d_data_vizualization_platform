import { Grid, Line } from '@react-three/drei'
import { AXIS_COLORS } from '../lib/axes'
import { SCENE_HALF, SCENE_SIZE } from '../lib/pointBuffers'
import { TextSprite } from './TextSprite'

export type AxisLabels = { x: string; y: string; z: string }

const ORIGIN: [number, number, number] = [-SCENE_HALF, -SCENE_HALF, -SCENE_HALF]

/** Floor grid plus X/Y/Z axis lines anchored at the data cube's minimum corner. */
export function SceneAxes({ labels }: { labels: AxisLabels }) {
  const [ox, oy, oz] = ORIGIN
  const end = SCENE_HALF + 0.6
  const labelOffset = 0.9
  return (
    <group>
      <Grid
        position={[0, -SCENE_HALF - 0.001, 0]}
        args={[SCENE_SIZE, SCENE_SIZE]}
        cellSize={0.5}
        cellThickness={0.5}
        cellColor="#2a3240"
        sectionSize={2.5}
        sectionThickness={1}
        sectionColor="#3b4657"
        fadeDistance={45}
        infiniteGrid
      />
      <Line points={[ORIGIN, [end, oy, oz]]} color={AXIS_COLORS.x} lineWidth={1.5} />
      <Line points={[ORIGIN, [ox, end, oz]]} color={AXIS_COLORS.y} lineWidth={1.5} />
      <Line points={[ORIGIN, [ox, oy, end]]} color={AXIS_COLORS.z} lineWidth={1.5} />
      <TextSprite position={[end + labelOffset, oy, oz]} text={labels.x} color={AXIS_COLORS.x} />
      <TextSprite position={[ox, end + 0.4, oz]} text={labels.y} color={AXIS_COLORS.y} />
      <TextSprite position={[ox, oy, end + labelOffset]} text={labels.z} color={AXIS_COLORS.z} />
    </group>
  )
}
