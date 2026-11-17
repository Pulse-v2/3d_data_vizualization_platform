import { useDatasetStore } from './datasetStore'

const initial = useDatasetStore.getState()

afterEach(() => useDatasetStore.setState(initial, true))

describe('datasetStore', () => {
  it('loads the logistics dataset', async () => {
    await useDatasetStore.getState().load({ size: 1_000, seed: 3 })
    const { status, dataset, error } = useDatasetStore.getState()
    expect(status).toBe('success')
    expect(error).toBeNull()
    expect(dataset?.records).toHaveLength(1_000)
    expect(dataset?.options).toEqual({ size: 1_000, seed: 3 })
  })

  it('reports an error for unavailable datasets', async () => {
    await useDatasetStore.getState().load({ datasetId: 'sales' })
    const { status, error } = useDatasetStore.getState()
    expect(status).toBe('error')
    expect(error).toMatch(/not available/)
  })

  it('keeps only the latest of overlapping requests', async () => {
    const { load } = useDatasetStore.getState()
    const first = load({ size: 10_000 })
    const second = load({ size: 1_000 })
    await Promise.all([first, second])
    expect(useDatasetStore.getState().dataset?.records).toHaveLength(1_000)
  })
})
