import { Grid, Line } from '@react-three/drei'
import { AXIS_COLORS, type AxisKey } from '../lib/axes'
import type { AxisGuide, SceneLabel } from '../lib/layouts'
import { SCENE_HALF, SCENE_SIZE } from '../lib/pointBuffers'
import { TextSprite } from './TextSprite'

const ORIGIN: [number, number, number] = [-SCENE_HALF, -SCENE_HALF, -SCENE_HALF]
const TICK_COLOR = '#9aa4b2'
const LABEL_COLOR = '#c9d1d9'

/** World position of tick `at` on each axis, nudged outside the data cube. */
const tickPosition: Record<AxisKey, (at: number) => [number, number, number]> = {
  x: (at) => [at, -SCENE_HALF - 0.35, -SCENE_HALF - 0.4],
  y: (at) => [-SCENE_HALF - 0.7, at, -SCENE_HALF],
  z: (at) => [-SCENE_HALF - 0.7, -SCENE_HALF - 0.35, at],
}

/**
 * Floor grid plus X/Y/Z axis lines anchored at the data cube's minimum corner, with axis
 * titles, tick labels and any labels the current layout places in the scene.
 */
export function SceneAxes({
  axes,
  labels,
}: {
  axes: Record<AxisKey, AxisGuide>
  labels: readonly SceneLabel[]
}) {
  const [ox, oy, oz] = ORIGIN
  const end = SCENE_HALF + 0.6
  const titleOffset = 0.9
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
      <TextSprite
        position={[end + titleOffset, oy, oz]}
        text={axes.x.label}
        color={AXIS_COLORS.x}
      />
      <TextSprite position={[ox, end + 0.4, oz]} text={axes.y.label} color={AXIS_COLORS.y} />
      <TextSprite
        position={[ox, oy, end + titleOffset]}
        text={axes.z.label}
        color={AXIS_COLORS.z}
      />
      {(['x', 'y', 'z'] as const).flatMap((k) =>
        axes[k].ticks.map((t) => (
          <TextSprite
            key={`${k}-${t.label}`}
            position={tickPosition[k](t.at)}
            text={t.label}
            height={0.42}
            color={TICK_COLOR}
          />
        )),
      )}
      {labels.map((l) => (
        <TextSprite
          key={l.text}
          position={l.position as [number, number, number]}
          text={l.text}
          height={0.5}
          color={LABEL_COLOR}
        />
      ))}
    </group>
  )
}
