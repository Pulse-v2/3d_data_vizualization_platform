import type { Ref } from 'react'
import { formatInteger, formatPercent } from '@/utils/format'
import { useClusterHoverStore } from '../lib/clusterHoverStore'

/** Tooltip for a hovered cluster; positioned by `<ScreenAnchor>` like the point tooltip. */
export function ClusterTooltip({ ref }: { ref: Ref<HTMLDivElement> }) {
  const cluster = useClusterHoverStore((s) => s.hovered)

  return (
    <div
      ref={ref}
      role="tooltip"
      data-testid="cluster-tooltip"
      className="pointer-events-none invisible absolute top-0 left-0 z-10 min-w-44 rounded-lg bg-popover/95 px-3 py-2 text-xs text-popover-foreground shadow-lg ring-1 ring-border backdrop-blur-sm"
      hidden={!cluster}
    >
      {cluster && (
        <>
          <p className="font-medium">
            {formatInteger(cluster.members)} {cluster.members === 1 ? 'delivery' : 'deliveries'}
          </p>
          <p className="text-muted-foreground">
            Mostly {cluster.dominantLabel} ({formatPercent(cluster.dominantShare)})
          </p>
          <p className="mt-1 text-muted-foreground">Click to zoom in</p>
        </>
      )}
    </div>
  )
}
