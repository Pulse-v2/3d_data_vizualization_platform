import type { Ref } from 'react'
import type { Delivery } from '@/domain/delivery'
import { useSelectionStore } from '@/store/selectionStore'
import { findRecord } from '@/store/recordLookup'
import { formatDuration, formatEuro, formatKm } from '@/utils/format'
import { STATUS_COLORS } from '../lib/colors'

export function TooltipContent({ delivery }: { delivery: Delivery }) {
  return (
    <>
      <p className="font-mono text-[11px] text-muted-foreground">{delivery.id}</p>
      <p className="mb-1.5 font-medium">
        {delivery.originCity} → {delivery.city}
      </p>
      <dl className="grid grid-cols-[auto_auto] gap-x-4 gap-y-0.5">
        <dt className="text-muted-foreground">Distance</dt>
        <dd className="text-right tabular-nums">{formatKm(delivery.distance)}</dd>
        <dt className="text-muted-foreground">Delivery time</dt>
        <dd className="text-right tabular-nums">{formatDuration(delivery.deliveryTime)}</dd>
        <dt className="text-muted-foreground">Price</dt>
        <dd className="text-right tabular-nums">{formatEuro(delivery.price)}</dd>
        <dt className="text-muted-foreground">Status</dt>
        <dd className="flex items-center justify-end gap-1.5 capitalize">
          <span
            aria-hidden="true"
            className="size-2 rounded-full"
            style={{ background: STATUS_COLORS[delivery.status] }}
          />
          {delivery.status}
        </dd>
      </dl>
    </>
  )
}

/**
 * Hover tooltip shell. Its position is driven imperatively by `<ScreenAnchor>` inside the
 * canvas; this component only re-renders when the hovered record changes.
 */
export function PointTooltip({
  records,
  ref,
}: {
  records: readonly Delivery[]
  ref: Ref<HTMLDivElement>
}) {
  const hoveredId = useSelectionStore((s) => s.hoveredId)
  const delivery = findRecord(records, hoveredId)

  return (
    <div
      ref={ref}
      role="tooltip"
      data-testid="point-tooltip"
      // `invisible` until <ScreenAnchor> positions it (its inline visibility overrides the
      // class and React never touches inline styles here). Never intercepts the pointer.
      className="pointer-events-none invisible absolute top-0 left-0 z-10 min-w-48 rounded-lg bg-popover/95 px-3 py-2 text-xs text-popover-foreground shadow-lg ring-1 ring-border backdrop-blur-sm"
      hidden={!delivery}
    >
      {delivery && <TooltipContent delivery={delivery} />}
    </div>
  )
}
