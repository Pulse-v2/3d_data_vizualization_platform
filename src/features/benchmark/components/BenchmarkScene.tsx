import { OrbitControls, PerspectiveCamera } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useState } from 'react'
import type { Delivery } from '@/domain/delivery'
import { applyFilters } from '@/features/filters/lib/applyFilters'
import { ClusterCloud } from '@/features/visualization/components/ClusterCloud'
import { PointCloud } from '@/features/visualization/components/PointCloud'
import { DEFAULT_POSE } from '@/features/visualization/lib/camera'
import { buildClusters } from '@/features/visualization/lib/clustering'
import { getColorScheme } from '@/features/visualization/lib/colorModes'
import { getLayout } from '@/features/visualization/lib/layouts'
import { BENCHMARK_FILTERS } from '../lib/cpuSuite'
import type { RenderScenario } from '../lib/scenarios'
import { FrameProbe } from './FrameProbe'

const noop = () => {}

/** Rotates the camera around the data while the orbit scenario runs. */
function CameraOrbit({ active }: { active: boolean }) {
  const camera = useThree((s) => s.camera)
  useFrame((state) => {
    if (!active) return
    const t = state.clock.elapsedTime * 0.6
    const r = Math.hypot(DEFAULT_POSE.position[0], DEFAULT_POSE.position[2])
    camera.position.set(Math.cos(t) * r, DEFAULT_POSE.position[1], Math.sin(t) * r)
    camera.lookAt(0, 0, 0)
  })
  return null
}

/** Moves a synthetic pointer across the canvas every frame, so a pick runs each frame. */
function PointerSweep({ active }: { active: boolean }) {
  const gl = useThree((s) => s.gl)
  useFrame((state) => {
    if (!active) return
    const rect = gl.domElement.getBoundingClientRect()
    const t = state.clock.elapsedTime
    gl.domElement.dispatchEvent(
      new PointerEvent('pointermove', {
        clientX: rect.left + rect.width * (0.5 + 0.3 * Math.sin(t * 1.7)),
        clientY: rect.top + rect.height * (0.5 + 0.3 * Math.sin(t * 2.3)),
      }),
    )
  })
  return null
}

/**
 * The production point and cluster renderers, driven by a benchmark scenario instead of
 * user input.
 */
export function BenchmarkScene({
  records,
  scenario,
}: {
  records: readonly Delivery[]
  scenario: RenderScenario | null
}) {
  const scatter = getLayout(records, 'scatter').positions
  const map = getLayout(records, 'geographic').positions
  const scheme = getColorScheme(records, 'status')
  const filterMask = useMemo(() => applyFilters(records, BENCHMARK_FILTERS).mask, [records])
  const clusters = useMemo(
    () =>
      buildClusters({
        positions: scatter,
        visibility: null,
        keys: scheme.keys,
        palette: scheme.palette,
        divisions: 16,
      }),
    [scatter, scheme],
  )

  // Toggled by timers in the morph / filter scenarios.
  const [flip, setFlip] = useState(false)
  useEffect(() => {
    const period = scenario === 'morph' ? 1_200 : scenario === 'filter' ? 500 : null
    if (period === null) return
    const timer = setInterval(() => setFlip((f) => !f), period)
    return () => clearInterval(timer)
  }, [scenario])

  const positions = scenario === 'morph' && flip ? map : scatter
  const visibility = scenario === 'filter' && flip ? filterMask : null

  return (
    <Canvas dpr={[1, 2]} gl={{ antialias: true }}>
      <color attach="background" args={['#0d1117']} />
      <PerspectiveCamera
        makeDefault
        position={DEFAULT_POSE.position}
        fov={45}
        near={0.1}
        far={500}
      />
      <OrbitControls makeDefault enabled={false} target={DEFAULT_POSE.target} />
      <PointCloud
        positions={positions}
        colors={scheme.colors}
        visibility={visibility}
        size={0.08}
        opacity={0.9}
        hidden={scenario === 'clusters'}
        hoveredIndex={null}
        selectedIndex={null}
        onHover={noop}
        onSelect={noop}
      />
      {scenario === 'clusters' && (
        <ClusterCloud
          clusters={clusters}
          opacity={0.9}
          hoveredIndex={null}
          onHover={noop}
          onSelect={noop}
        />
      )}
      <CameraOrbit active={scenario === 'orbit'} />
      <PointerSweep active={scenario === 'hover'} />
      <FrameProbe />
    </Canvas>
  )
}
