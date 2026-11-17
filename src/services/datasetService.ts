import { generateDeliveries } from '@/data/generateDeliveries'
import type {
  Dataset,
  DatasetAdapter,
  DatasetId,
  DatasetLoadOptions,
  DatasetSize,
} from '@/domain/dataset'
import type { Delivery } from '@/domain/delivery'

export const DEFAULT_DATASET_SIZE: DatasetSize = 10_000
export const DEFAULT_SEED = 42

/** Generated locally today; replace `load` with an API call to use real data. */
const logisticsAdapter: DatasetAdapter<Delivery> = {
  id: 'logistics',
  label: 'Logistics',
  description: 'European delivery operations: routes, vehicles, timing and pricing.',
  available: true,
  async load({ size, seed }) {
    // Yield once so loading UI can paint before the synchronous generation work.
    await new Promise((resolve) => setTimeout(resolve, 0))
    return generateDeliveries(size, seed)
  },
}

const unavailable = (id: DatasetId, label: string, description: string): DatasetAdapter<never> => ({
  id,
  label,
  description,
  available: false,
  load: () => Promise.reject(new Error(`The ${label} dataset is not available yet.`)),
})

export const DATASET_ADAPTERS = [
  logisticsAdapter,
  unavailable('sales', 'Sales', 'Coming soon.'),
  unavailable('users', 'Users', 'Coming soon.'),
] as const satisfies readonly DatasetAdapter<Delivery>[]

export function getDatasetAdapter(id: DatasetId): DatasetAdapter<Delivery> {
  const adapter = DATASET_ADAPTERS.find((a) => a.id === id)
  if (!adapter) throw new Error(`Unknown dataset: ${id}`)
  return adapter
}

export async function loadDataset(id: DatasetId, options: DatasetLoadOptions): Promise<Dataset> {
  const startedAt = performance.now()
  const records = await getDatasetAdapter(id).load(options)
  return {
    id,
    records: Object.freeze(records),
    options,
    loadTimeMs: performance.now() - startedAt,
  }
}
