// Uses the global `expect` (test.globals = true) instead of `import { expect } from 'vitest'`:
// on Windows a workspace opened as `c:\…` vs `C:\…` can load two vitest instances, and
// importing 'vitest' here would then extend the wrong one.
import * as matchers from '@testing-library/jest-dom/matchers'
import { useClusterHoverStore } from '@/features/visualization/lib/clusterHoverStore'
import { useCameraStore } from '@/store/cameraStore'
import { useDatasetStore } from '@/store/datasetStore'
import { useFilterStore } from '@/store/filterStore'
import { useSelectionStore } from '@/store/selectionStore'
import { useUiStore } from '@/store/uiStore'
import { useVisualizationStore } from '@/store/visualizationStore'

expect.extend(matchers)

// jsdom has no layout engine; Radix (Slider, Checkbox) only needs the observer to exist.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
}

// Persisted stores read localStorage when their module loads; start from an empty one.
localStorage.clear()

// Every Zustand store starts each test from its initial state, whatever the previous test
// did, so tests can set up only the state they need.
const stores = [
  useCameraStore,
  useDatasetStore,
  useFilterStore,
  useSelectionStore,
  useVisualizationStore,
  useClusterHoverStore,
  useUiStore,
] as const
const initialStates = stores.map((store) => store.getState())
afterEach(() => {
  stores.forEach((store, i) =>
    (store.setState as (s: unknown, replace: true) => void)(initialStates[i], true),
  )
  // After the reset: resetting a persisted store writes it to storage again.
  localStorage.clear()
  window.history.replaceState(null, '', '/')
})
