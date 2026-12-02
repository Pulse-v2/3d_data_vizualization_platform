import { OrbitControls, PerspectiveCamera } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import type { Delivery } from '@/domain/delivery'
import type { FilterResult } from '@/features/filters/lib/applyFilters'
import { Button } from '@/components/ui/button'
import { useCameraStore } from '@/store/cameraStore'
import { getIdIndex } from '@/store/recordLookup'
import { useSelectionStore } from '@/store/selectionStore'
import { useVisualizationStore } from '@/store/visualizationStore'
import { DEV_TOOLS_ENABLED } from '@/utils/env'
import { DEFAULT_POSE, type Vec3 } from '../lib/camera'
import { useClusterHoverStore } from '../lib/clusterHoverStore'
import { buildClusters, type ClusterSet } from '../lib/clustering'
import { getColorScheme } from '../lib/colorModes'
import { getLayout } from '../lib/layouts'
import { clusterDivisions } from '../lib/lod'
import { renderStats } from '../lib/renderStats'
import { CameraController } from './CameraController'
import { ClusterCloud } from './ClusterCloud'
import { ClusterTooltip } from './ClusterTooltip'
import { LodController } from './LodController'
import { PointCloud } from './PointCloud'
import { PointTooltip } from './PointTooltip'
import { RenderStatsProbe } from './RenderStatsProbe'
import { SceneAxes } from './SceneAxes'
import { ScreenAnchor } from './ScreenAnchor'

type VisualizationCanvasProps = {
  records: readonly Delivery[]
  /** Which records pass the current filters. `null` shows everything. */
  filter: FilterResult | null
}

const positionAt = (positions: Float32Array, index: number | null): Vec3 | null =>
  index === null || index * 3 + 2 >= positions.length
    ? null
    : [positions[index * 3]!, positions[index * 3 + 1]!, positions[index * 3 + 2]!]

/** Closest the camera gets when zooming into a cluster, world units. */
const MIN_CLUSTER_ZOOM_DISTANCE = 4

/** Bridges domain records and stores to the domain-agnostic `PointCloud` / `ClusterCloud`. */
function DeliveryPoints({
  records,
  filter,
  tooltipRef,
  clusterTooltipRef,
}: VisualizationCanvasProps & {
  tooltipRef: RefObject<HTMLDivElement | null>
  clusterTooltipRef: RefObject<HTMLDivElement | null>
}) {
  const visibility = filter?.mask ?? null
  const mode = useVisualizationStore((s) => s.mode)
  const colorMode = useVisualizationStore((s) => s.colorMode)
  const lod = useVisualizationStore((s) => s.lod)
  const pointSize = useVisualizationStore((s) => s.pointSize)
  const opacity = useVisualizationStore((s) => s.opacity)
  const reportClusterCount = useVisualizationStore((s) => s.reportClusterCount)

  // Data → typed arrays happens here, outside the renderer; both are cached per dataset.
  const { positions } = getLayout(records, mode)
  const scheme = getColorScheme(records, colorMode)

  const divisions = clusterDivisions(lod)
  const clusters = useMemo(() => {
    if (divisions === null) return null
    const started = performance.now()
    const result = buildClusters({
      positions,
      visibility,
      keys: scheme.keys,
      palette: scheme.palette,
      divisions,
    })
    renderStats.clusterBuildMs = performance.now() - started
    return result
  }, [positions, visibility, scheme, divisions])
  useEffect(() => reportClusterCount(clusters?.count ?? 0), [clusters, reportClusterCount])

  const indexById = getIdIndex(records)
  const hoveredId = useSelectionStore((s) => s.hoveredId)
  const selectedId = useSelectionStore((s) => s.selectedId)
  const setHovered = useSelectionStore((s) => s.setHovered)
  const select = useSelectionStore((s) => s.select)

  // A filtered-out record keeps its selection (the details panel says it is hidden), but
  // gets no highlight or tooltip anchor in the scene.
  const visibleIndex = (id: string | null) => {
    const index = id === null ? undefined : indexById.get(id)
    if (index === undefined) return null
    return visibility && visibility[index] === 0 ? null : index
  }
  const hoveredIndex = clusters ? null : visibleIndex(hoveredId)
  const selectedIndex = visibleIndex(selectedId)

  const onHover = useCallback(
    (index: number | null) => setHovered(index === null ? null : (records[index]?.id ?? null)),
    [records, setHovered],
  )
  const onSelect = useCallback(
    (index: number | null) => select(index === null ? null : (records[index]?.id ?? null)),
    [records, select],
  )
  const getPointPosition = useCallback(
    (id: string) => positionAt(positions, indexById.get(id) ?? null),
    [positions, indexById],
  )

  // Cluster hover lives in its own store: the tooltip re-renders, the scene does not.
  // Stored with the set it indexes into, so a recomputed set never shows a stale hover.
  const [clusterHover, setClusterHover] = useState<{ set: ClusterSet; index: number } | null>(null)
  const hoveredCluster = clusterHover && clusterHover.set === clusters ? clusterHover.index : null
  const setClusterTooltip = useClusterHoverStore((s) => s.setHovered)
  const flyTo = useCameraStore((s) => s.flyTo)
  const onClusterHover = useCallback(
    (index: number | null) => {
      setClusterHover(index === null || !clusters ? null : { set: clusters, index })
      if (index === null || !clusters) return setClusterTooltip(null)
      const key = clusters.dominant[index]!
      setClusterTooltip({
        position: positionAt(clusters.positions, index)!,
        members: clusters.members[index]!,
        dominantLabel: scheme.legend[key]?.label ?? '',
        dominantShare: clusters.dominantShare[index]!,
      })
    },
    [clusters, scheme, setClusterTooltip],
  )
  const onClusterSelect = useCallback(
    (index: number | null) => {
      if (index === null || !clusters) return
      const point = positionAt(clusters.positions, index)!
      flyTo(point, Math.max(MIN_CLUSTER_ZOOM_DISTANCE, clusters.radius[index]! * 2.5))
    },
    [clusters, flyTo],
  )
  // A new cluster set invalidates the tooltip of the previous one.
  useEffect(() => setClusterTooltip(null), [clusters, setClusterTooltip])

  return (
    <>
      <PointCloud
        positions={positions}
        colors={scheme.colors}
        visibility={visibility}
        size={pointSize}
        opacity={opacity}
        hidden={clusters !== null}
        detail={lod === 'detail'}
        hoveredIndex={hoveredIndex}
        selectedIndex={selectedIndex}
        onHover={onHover}
        onSelect={onSelect}
      />
      {clusters && (
        <ClusterCloud
          clusters={clusters}
          opacity={opacity}
          hoveredIndex={hoveredCluster}
          onHover={onClusterHover}
          onSelect={onClusterSelect}
        />
      )}
      <ScreenAnchor position={positionAt(positions, hoveredIndex)} target={tooltipRef} />
      <ScreenAnchor
        position={clusters ? positionAt(clusters.positions, hoveredCluster) : null}
        target={clusterTooltipRef}
      />
      <CameraController getPointPosition={getPointPosition} />
      <LodController pointCount={records.length} />
    </>
  )
}

function Axes({ records }: { records: readonly Delivery[] }) {
  const mode = useVisualizationStore((s) => s.mode)
  const layout = getLayout(records, mode)
  return <SceneAxes axes={layout.axes} labels={layout.labels} />
}

/** How long a lost WebGL context may take to come back before offering a restart. */
export const CONTEXT_RESTORE_TIMEOUT_MS = 3000

/**
 * Tracks WebGL context loss (GPU reset, driver update, too many contexts in other tabs).
 * three.js restores the context and re-uploads resources itself when the browser allows
 * it; until then the canvas is blank, so the view says what happened.
 */
function useContextLoss() {
  const [state, setState] = useState<'ok' | 'lost' | 'stuck'>('ok')
  const cleanup = useRef<(() => void) | null>(null)
  useEffect(() => () => cleanup.current?.(), [])

  const watch = useCallback((canvas: HTMLCanvasElement) => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const onLost = () => {
      setState('lost')
      clearTimeout(timer)
      timer = setTimeout(() => setState('stuck'), CONTEXT_RESTORE_TIMEOUT_MS)
    }
    const onRestored = () => {
      clearTimeout(timer)
      setState('ok')
    }
    canvas.addEventListener('webglcontextlost', onLost)
    canvas.addEventListener('webglcontextrestored', onRestored)
    cleanup.current = () => {
      clearTimeout(timer)
      canvas.removeEventListener('webglcontextlost', onLost)
      canvas.removeEventListener('webglcontextrestored', onRestored)
    }
  }, [])
  return [state, watch] as const
}

export default function VisualizationCanvas({
  records,
  filter,
  onRestart,
}: VisualizationCanvasProps & { onRestart?: () => void }) {
  const statsRef = useRef<HTMLPreElement>(null)
  const tooltipRef = useRef<HTMLDivElement>(null)
  const clusterTooltipRef = useRef<HTMLDivElement>(null)
  const [context, watchContext] = useContextLoss()

  return (
    <div className="relative h-full w-full overflow-hidden">
      <Canvas
        dpr={[1, 2]}
        gl={{ antialias: true }}
        onCreated={({ gl }) => watchContext(gl.domElement)}
      >
        <color attach="background" args={['#0d1117']} />
        <PerspectiveCamera
          makeDefault
          position={DEFAULT_POSE.position}
          fov={45}
          near={0.1}
          far={500}
        />
        <OrbitControls
          makeDefault
          enableDamping
          dampingFactor={0.08}
          minDistance={1.5}
          maxDistance={60}
          target={DEFAULT_POSE.target}
        />
        <Axes records={records} />
        <DeliveryPoints
          records={records}
          filter={filter}
          tooltipRef={tooltipRef}
          clusterTooltipRef={clusterTooltipRef}
        />
        {DEV_TOOLS_ENABLED && (
          <RenderStatsProbe
            points={records.length}
            visible={filter?.count ?? records.length}
            filterMs={filter?.durationMs ?? 0}
            target={statsRef}
          />
        )}
      </Canvas>
      {context !== 'ok' && (
        <div
          role="alert"
          data-testid="context-lost"
          className="absolute inset-0 flex animate-in flex-col items-center justify-center gap-3 bg-[#0d1117]/90 p-6 text-center duration-200 fade-in-0"
        >
          <p className="text-sm font-medium">The graphics context was lost.</p>
          <p className="max-w-xs text-xs text-muted-foreground">
            {context === 'lost'
              ? 'Waiting for the browser to restore it…'
              : 'The browser did not restore it. Restarting the 3D view creates a new one.'}
          </p>
          {context === 'stuck' && onRestart && (
            <Button size="sm" variant="outline" onClick={onRestart}>
              Restart 3D view
            </Button>
          )}
        </div>
      )}
      <PointTooltip records={records} ref={tooltipRef} />
      <ClusterTooltip ref={clusterTooltipRef} />
      {DEV_TOOLS_ENABLED && (
        <pre
          ref={statsRef}
          data-testid="render-stats"
          aria-hidden="true"
          className="pointer-events-none absolute bottom-3 left-3 rounded-md bg-background/70 px-2 py-1.5 font-mono text-[10px] leading-snug text-muted-foreground ring-1 ring-border"
        />
      )}
    </div>
  )
}
