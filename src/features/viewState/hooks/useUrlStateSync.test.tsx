import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router'
import { useCameraStore } from '@/store/cameraStore'
import { useDatasetStore } from '@/store/datasetStore'
import { useFilterStore } from '@/store/filterStore'
import { useSelectionStore } from '@/store/selectionStore'
import { useVisualizationStore } from '@/store/visualizationStore'
import { makeDelivery, setDataset } from '@/test/helpers'
import { URL_WRITE_DELAY_MS, useUrlStateSync } from './useUrlStateSync'

let entry = '/'
const visit = (url: string) => {
  entry = url
  window.history.replaceState(null, '', url)
}
const sync = () =>
  renderHook(() => useUrlStateSync(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <MemoryRouter initialEntries={[entry]}>{children}</MemoryRouter>
    ),
  })
const search = () => decodeURIComponent(window.location.search)

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('useUrlStateSync', () => {
  it('applies a shared link before the dataset loads, with defaults for the rest', () => {
    useFilterStore.getState().setStatus('pending') // e.g. restored from localStorage
    visit('/dashboard?mode=time&vehicle=van&size=50000')
    sync()
    expect(useVisualizationStore.getState().mode).toBe('time')
    expect(useFilterStore.getState()).toMatchObject({ vehicle: 'van', status: null })
    expect(useDatasetStore.getState().size).toBe(50_000)
  })

  it('keeps the current state when the link has no dashboard parameters', () => {
    useFilterStore.getState().setStatus('pending')
    visit('/dashboard?utm_source=mail')
    sync()
    expect(useFilterStore.getState().status).toBe('pending')
    // …and writes it into the URL right away, keeping the unrelated parameter.
    expect(search()).toBe('?status=pending&utm_source=mail')
  })

  it('follows state changes after a short delay, without adding history entries', () => {
    visit('/dashboard')
    const historyLength = window.history.length
    sync()
    act(() => {
      useVisualizationStore.getState().setMode('geographic')
      useFilterStore.getState().setRange('price', { min: 10, max: 99 })
    })
    expect(search()).toBe('')
    act(() => void vi.advanceTimersByTime(URL_WRITE_DELAY_MS))
    expect(search()).toBe('?mode=geographic&price=10..99')

    act(() => {
      useVisualizationStore.getState().reportLod('clusters-8') // not part of the URL
      useFilterStore.getState().reset()
      useVisualizationStore.getState().setMode('scatter')
      vi.advanceTimersByTime(URL_WRITE_DELAY_MS)
    })
    expect(window.location.pathname + window.location.search).toBe('/dashboard')
    expect(window.history.length).toBe(historyLength)
  })

  it('selects a linked delivery and flies to it once the data is there', () => {
    visit('/dashboard?selected=DLV-2')
    sync()
    expect(useSelectionStore.getState().selectedId).toBe('DLV-2')
    expect(useCameraStore.getState().command).toBeNull()

    act(() => setDataset([makeDelivery({ id: 'DLV-1' }), makeDelivery({ id: 'DLV-2' })]))
    expect(useCameraStore.getState().command).toMatchObject({ type: 'focus', id: 'DLV-2' })
  })

  it('drops a linked delivery that does not exist', () => {
    visit('/dashboard?selected=DLV-404')
    sync()
    act(() => setDataset([makeDelivery({ id: 'DLV-1' })]))
    expect(useSelectionStore.getState().selectedId).toBeNull()
    expect(useCameraStore.getState().command).toBeNull()
    act(() => void vi.advanceTimersByTime(URL_WRITE_DELAY_MS))
    expect(search()).toBe('')
  })

  it('reloads the dataset when a link asks for another size', () => {
    const load = vi.fn(async () => {})
    useDatasetStore.setState({ status: 'success', size: 10_000, load })
    visit('/dashboard?size=1000')
    sync()
    expect(load).toHaveBeenCalledWith({ size: 1000 })
  })
})
