import type { Delivery } from '@/domain/delivery'
import { useDatasetStore } from '@/store/datasetStore'

/** A complete delivery with sensible defaults; override only what a test cares about. */
export const makeDelivery = (patch: Partial<Delivery> = {}): Delivery => ({
  id: 'DLV-100001',
  customer: 'Atlas Foods',
  originCity: 'Paris',
  city: 'Lyon',
  country: 'France',
  latitude: 45.76,
  longitude: 4.84,
  deliveryTime: 120,
  distance: 400,
  price: 100,
  status: 'completed',
  vehicleType: 'van',
  createdAt: '2026-10-14T10:00:00.000Z',
  ...patch,
})

/** Puts `records` into the dataset store as a successfully loaded dataset. */
export function setDataset(records: readonly Delivery[]) {
  useDatasetStore.setState({
    status: 'success',
    dataset: { id: 'logistics', records, options: { size: 1_000, seed: 1 }, loadTimeMs: 1 },
  })
}
