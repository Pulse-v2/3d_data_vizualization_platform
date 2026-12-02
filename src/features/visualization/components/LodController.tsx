import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { Vector3 } from 'three'
import { useVisualizationStore } from '@/store/visualizationStore'
import {
  ADAPTIVE_MIN_POINTS,
  clusterDivisions,
  FrameBudgetMonitor,
  resolveLod,
  type LodLevel,
} from '../lib/lod'

const ORIGIN = new Vector3()

/**
 * Watches the camera's distance to the orbit target every frame and publishes the level
 * of detail to the store — only when it changes, so zooming never re-renders React.
 *
 * In `auto` clustering it also watches the frame rate while every point is drawn: on a
 * device that cannot keep up with a large dataset, it switches to clusters except close up.
 */
export function LodController({
  pointCount,
}: {
  /** Records in the dataset (not just the filtered ones): quality resets per dataset. */
  pointCount: number
}) {
  const camera = useThree((s) => s.camera)
  const controls = useThree((s) => s.controls) as { target?: Vector3 } | null
  const clustering = useVisualizationStore((s) => s.clustering)
  const reduced = useVisualizationStore((s) => s.reducedQuality)
  const reportLod = useVisualizationStore((s) => s.reportLod)
  const reportReduced = useVisualizationStore((s) => s.reportReducedQuality)
  const current = useRef<LodLevel | null>(null)
  const monitor = useMemo(() => new FrameBudgetMonitor(), [])

  // A different clustering mode or quality has different bands: decide again from scratch.
  useEffect(() => {
    current.current = null
    monitor.reset()
  }, [clustering, reduced, monitor])

  // A new dataset gets a fresh chance at full quality.
  useEffect(() => {
    monitor.reset()
    reportReduced(false)
  }, [pointCount, monitor, reportReduced])

  useFrame((_, delta) => {
    const distance = camera.position.distanceTo(controls?.target ?? ORIGIN)
    const next = resolveLod(distance, clustering, current.current, reduced)
    if (next !== current.current) {
      current.current = next
      monitor.reset()
      reportLod(next)
    }

    const drawingAllPoints = clusterDivisions(next) === null
    if (
      clustering === 'auto' &&
      !reduced &&
      drawingAllPoints &&
      pointCount >= ADAPTIVE_MIN_POINTS &&
      monitor.push(delta * 1000)
    ) {
      reportReduced(true)
    }
  })

  return null
}
