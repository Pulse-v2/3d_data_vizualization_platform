import { create } from 'zustand'
import type { Dataset, DatasetId, DatasetSize } from '@/domain/dataset'
import { DEFAULT_DATASET_SIZE, DEFAULT_SEED, loadDataset } from '@/services/datasetService'

export type DatasetStatus = 'idle' | 'loading' | 'success' | 'error'

type DatasetState = {
  datasetId: DatasetId
  size: DatasetSize
  seed: number
  status: DatasetStatus
  /** Replaced wholesale on load and never mutated, so selectors can compare by reference. */
  dataset: Dataset | null
  error: string | null
  load: (
    params?: Partial<{ datasetId: DatasetId; size: DatasetSize; seed: number }>,
  ) => Promise<void>
}

let requestId = 0

export const useDatasetStore = create<DatasetState>()((set, get) => ({
  datasetId: 'logistics',
  size: DEFAULT_DATASET_SIZE,
  seed: DEFAULT_SEED,
  status: 'idle',
  dataset: null,
  error: null,

  async load(params = {}) {
    const { datasetId, size, seed } = { ...get(), ...params }
    const current = ++requestId
    set({ datasetId, size, seed, status: 'loading', error: null })
    try {
      const dataset = await loadDataset(datasetId, { size, seed })
      // Ignore results of requests superseded by a newer one.
      if (current !== requestId) return
      set({ dataset, status: 'success' })
    } catch (err) {
      if (current !== requestId) return
      set({
        status: 'error',
        error: err instanceof Error ? err.message : 'Unable to load dataset.',
      })
    }
  },
}))
