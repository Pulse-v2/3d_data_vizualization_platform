import { DEFAULT_FILTERS } from '@/domain/filters'
import { FILTERS_STORAGE_KEY, useFilterStore } from './filterStore'
import { useVisualizationStore, VIEW_STORAGE_KEY } from './visualizationStore'

const stored = (key: string) =>
  JSON.parse(localStorage.getItem(key) ?? 'null') as {
    state: Record<string, unknown>
    version: number
  } | null

describe('persisted view settings', () => {
  it('saves view settings, but not what the 3D view reports', () => {
    useVisualizationStore.getState().setMode('time')
    useVisualizationStore.getState().setPointSize(0.2)
    useVisualizationStore.getState().reportLod('clusters-16')
    expect(stored(VIEW_STORAGE_KEY)).toEqual({
      version: 1,
      state: {
        mode: 'time',
        colorMode: 'status',
        clustering: 'auto',
        pointSize: 0.2,
        opacity: 0.9,
      },
    })
  })

  it('restores saved settings and repairs invalid ones', async () => {
    localStorage.setItem(
      VIEW_STORAGE_KEY,
      JSON.stringify({ version: 1, state: { mode: 'geographic', colorMode: 'neon', opacity: 7 } }),
    )
    await useVisualizationStore.persist.rehydrate()
    expect(useVisualizationStore.getState()).toMatchObject({
      mode: 'geographic',
      colorMode: 'status',
      opacity: 1,
    })
  })

  it('survives unreadable storage', async () => {
    localStorage.setItem(VIEW_STORAGE_KEY, '{not json')
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    await useVisualizationStore.persist.rehydrate()
    expect(useVisualizationStore.getState().mode).toBe('scatter')
  })
})

describe('persisted filters', () => {
  it('saves and restores filter values', async () => {
    useFilterStore.getState().setVehicle('truck')
    useFilterStore.getState().toggleCountry('Poland')
    expect(stored(FILTERS_STORAGE_KEY)?.state).toEqual({
      ...DEFAULT_FILTERS,
      vehicle: 'truck',
      countries: ['Poland'],
    })

    useFilterStore.setState(DEFAULT_FILTERS)
    localStorage.setItem(
      FILTERS_STORAGE_KEY,
      JSON.stringify({ version: 1, state: { vehicle: 'truck', status: 'teleported' } }),
    )
    await useFilterStore.persist.rehydrate()
    expect(useFilterStore.getState()).toMatchObject({ vehicle: 'truck', status: null })
    // Actions survive a rehydration.
    useFilterStore.getState().reset()
    expect(useFilterStore.getState().vehicle).toBeNull()
  })
})
