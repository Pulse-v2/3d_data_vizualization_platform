import { CrosshairIcon, EyeOffIcon, MousePointerClickIcon, XIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import type { Delivery } from '@/domain/delivery'
import { STATUS_COLORS } from '@/features/visualization/lib/colors'
import { useCameraStore } from '@/store/cameraStore'
import { useIsFilteredOut } from '@/store/filterStore'
import { useDeliveryById } from '@/store/recordLookup'
import { useSelectionStore } from '@/store/selectionStore'
import { formatDateTime, formatDuration, formatEuro, formatKm } from '@/utils/format'

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-border/60 py-2 last:border-0">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium tabular-nums">{children}</dd>
    </div>
  )
}

function StatusBadge({ status }: { status: Delivery['status'] }) {
  return (
    <span
      className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium capitalize"
      style={{
        color: STATUS_COLORS[status],
        background: `color-mix(in oklab, ${STATUS_COLORS[status]} 12%, transparent)`,
        boxShadow: `inset 0 0 0 1px color-mix(in oklab, ${STATUS_COLORS[status]} 35%, transparent)`,
      }}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {status}
    </span>
  )
}

export function DeliveryDetails() {
  const selectedId = useSelectionStore((s) => s.selectedId)
  const clearSelection = useSelectionStore((s) => s.clearSelection)
  const focusOn = useCameraStore((s) => s.focusOn)
  const delivery = useDeliveryById(selectedId)
  // The selection survives filtering; say so when the point is no longer drawn.
  const hiddenByFilters = useIsFilteredOut(selectedId)

  if (!delivery) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center text-sm text-muted-foreground">
        <MousePointerClickIcon aria-hidden="true" className="size-5" />
        <p>Select a delivery in the 3D view to see its details.</p>
      </div>
    )
  }

  return (
    <div
      // A new key replays the entrance animation when another delivery is selected.
      key={delivery.id}
      className="flex h-full animate-in flex-col duration-200 fade-in-0"
      data-testid="delivery-details"
    >
      <div className="flex items-start justify-between gap-3 px-4 pt-4">
        <div className="min-w-0">
          <p className="font-mono text-xs text-muted-foreground">{delivery.id}</p>
          <p className="truncate text-base font-semibold" title={delivery.customer}>
            {delivery.customer}
          </p>
        </div>
        <StatusBadge status={delivery.status} />
      </div>

      {hiddenByFilters && (
        <p
          role="status"
          className="mx-4 mt-3 flex items-center gap-2 rounded-md bg-muted px-2.5 py-1.5 text-xs text-muted-foreground"
        >
          <EyeOffIcon aria-hidden="true" className="size-3.5 shrink-0" />
          Hidden by the current filters.
        </p>
      )}

      <dl className="flex-1 overflow-y-auto px-4 py-2 text-sm">
        <Field label="Route">
          {delivery.originCity} → {delivery.city}
        </Field>
        <Field label="Country">{delivery.country}</Field>
        <Field label="Distance">{formatKm(delivery.distance)}</Field>
        <Field label="Delivery time">{formatDuration(delivery.deliveryTime)}</Field>
        <Field label="Price">{formatEuro(delivery.price)}</Field>
        <Field label="Vehicle">
          <span className="capitalize">{delivery.vehicleType}</span>
        </Field>
        <Field label="Created">{formatDateTime(delivery.createdAt)}</Field>
      </dl>

      <div className="flex gap-2 border-t p-3">
        <Button
          size="sm"
          className="flex-1"
          onClick={() => focusOn(delivery.id)}
          disabled={hiddenByFilters}
        >
          <CrosshairIcon />
          Focus camera
        </Button>
        <Button size="sm" variant="outline" className="flex-1" onClick={clearSelection}>
          <XIcon />
          Clear selection
        </Button>
      </div>
    </div>
  )
}
