import { useVisualizationStore } from '@/store/visualizationStore'
import { formatInteger } from '@/utils/format'
import { clusterDivisions } from '../lib/lod'

/** Small badge naming the level of detail the camera distance currently selects. */
export function LodIndicator() {
  const lod = useVisualizationStore((s) => s.lod)
  const clusterCount = useVisualizationStore((s) => s.clusterCount)
  const reduced = useVisualizationStore((s) => s.reducedQuality)
  const divisions = clusterDivisions(lod)

  const text =
    divisions !== null
      ? `Clusters · ${formatInteger(clusterCount)} ${clusterCount === 1 ? 'group' : 'groups'}`
      : lod === 'detail'
        ? 'Points · detail'
        : 'Points'

  return (
    <p
      role="status"
      data-testid="lod-indicator"
      data-lod={lod}
      className="pointer-events-none rounded-md bg-background/70 px-2 py-1 text-xs text-muted-foreground ring-1 ring-border backdrop-blur-sm"
    >
      {text}
      {reduced && ' · reduced for performance'}
    </p>
  )
}
