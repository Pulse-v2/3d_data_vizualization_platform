import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import { useCameraStore } from '@/store/cameraStore'
import { useDatasetStore } from '@/store/datasetStore'
import { useFilterStore } from '@/store/filterStore'
import { getIdIndex } from '@/store/recordLookup'
import { useSelectionStore } from '@/store/selectionStore'
import { useVisualizationStore } from '@/store/visualizationStore'
import { hasUrlState, mergeQuery, parseUrlState, type UrlState } from '../lib/urlState'

/** How long the URL waits for the state to settle (slider drags, typing). */
export const URL_WRITE_DELAY_MS = 250

function readStores(): UrlState {
  const view = useVisualizationStore.getState()
  const { status, vehicle, countries, ranges } = useFilterStore.getState()
  return {
    mode: view.mode,
    colorMode: view.colorMode,
    clustering: view.clustering,
    filters: { status, vehicle, countries, ranges },
    selectedId: useSelectionStore.getState().selectedId,
    size: useDatasetStore.getState().size,
  }
}

/**
 * Applies a shared link's state to the stores. A link describes one complete view, so
 * parameters it leaves out reset to their defaults; without any dashboard parameters the
 * current (or persisted) state is kept. Returns the id to select once the data is there.
 */
function applyUrlState(search: string): string | null {
  const params = new URLSearchParams(search)
  if (!hasUrlState(params)) return null
  const state = parseUrlState(params)
  useVisualizationStore.setState({
    mode: state.mode,
    colorMode: state.colorMode,
    clustering: state.clustering,
  })
  useFilterStore.setState(state.filters)
  useSelectionStore.getState().select(state.selectedId)
  const dataset = useDatasetStore.getState()
  if (dataset.status === 'idle') useDatasetStore.setState({ size: state.size })
  else if (dataset.size !== state.size) void dataset.load({ size: state.size })
  return state.selectedId
}

/**
 * Two-way binding between the dashboard state and the query string, so a view can be
 * bookmarked or shared. The URL is read once, when the dashboard mounts (before the
 * dataset starts loading), and then follows the stores with `history.replaceState`: no
 * history entry per slider step, and no re-render of the page for a URL change.
 */
export function useUrlStateSync() {
  const { search } = useLocation()
  // Runs during the first render, before any child reads the stores or the dataset loads.
  const [linkedId] = useState(() => applyUrlState(search))
  const pendingFocus = useRef(linkedId)
  const records = useDatasetStore((s) => s.dataset?.records)

  // A linked delivery: fly to it once the data is there, or drop it if it doesn't exist.
  useEffect(() => {
    const id = pendingFocus.current
    if (!records || id === null) return
    pendingFocus.current = null
    if (useSelectionStore.getState().selectedId !== id) return
    if (getIdIndex(records).has(id)) useCameraStore.getState().focusOn(id)
    else useSelectionStore.getState().clearSelection()
  }, [records])

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const write = () => {
      const { pathname, search, hash } = window.location
      const query = mergeQuery(search, readStores())
      const next = `${pathname}${query ? `?${query}` : ''}${hash}`
      if (next !== `${pathname}${search}${hash}`) {
        // Keep the router's history state so back/forward still work.
        window.history.replaceState(window.history.state, '', next)
      }
    }
    write()
    let last = mergeQuery('', readStores())
    const schedule = () => {
      // Hover and LOD updates also notify; only state that ends up in the URL counts.
      const current = mergeQuery('', readStores())
      if (current === last) return
      last = current
      clearTimeout(timer)
      timer = setTimeout(write, URL_WRITE_DELAY_MS)
    }
    const unsubscribe = [
      useVisualizationStore.subscribe(schedule),
      useFilterStore.subscribe(schedule),
      useSelectionStore.subscribe(schedule),
      useDatasetStore.subscribe(schedule),
    ]
    return () => {
      clearTimeout(timer)
      unsubscribe.forEach((u) => u())
    }
  }, [])
}
