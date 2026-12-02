import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { LodLevel } from '@/features/visualization/lib/lod'
import type {
  ClusteringMode,
  ColorMode,
  VisualizationMode,
} from '@/features/visualization/lib/viewOptions'
import {
  DEFAULT_VIEW_SETTINGS,
  OPACITY_RANGE,
  POINT_SIZE_RANGE,
  sanitizeViewSettings,
  type ViewSettings,
} from '@/features/viewState/lib/sanitize'
import { clamp } from '@/utils/scale'

export { OPACITY_RANGE, POINT_SIZE_RANGE }

export const VIEW_STORAGE_KEY = 'vizspace:view'

type VisualizationState = {
  mode: VisualizationMode
  colorMode: ColorMode
  clustering: ClusteringMode
  /** Point diameter in world units (the data cube is 10 units wide). */
  pointSize: number
  opacity: number
  /**
   * Level of detail currently drawn, decided by the 3D view from the camera distance and
   * `clustering`; `clusterCount` is the number of clusters on screen at cluster levels.
   */
  lod: LodLevel
  clusterCount: number
  /**
   * Set by the 3D view when drawing every point was too slow in `auto` clustering; cleared
   * when the user picks a clustering mode or a new dataset loads.
   */
  reducedQuality: boolean
  setMode: (mode: VisualizationMode) => void
  setColorMode: (mode: ColorMode) => void
  setClustering: (mode: ClusteringMode) => void
  setPointSize: (size: number) => void
  setOpacity: (opacity: number) => void
  /** Written by the 3D view only. */
  reportLod: (lod: LodLevel) => void
  reportClusterCount: (count: number) => void
  reportReducedQuality: (reduced: boolean) => void
}

export const useVisualizationStore = create<VisualizationState>()(
  // View settings survive reloads; what the 3D view reports (LOD, cluster count) does not.
  persist(
    (set) => ({
      ...DEFAULT_VIEW_SETTINGS,
      lod: 'points',
      clusterCount: 0,
      reducedQuality: false,
      setMode: (mode) => set({ mode }),
      setColorMode: (colorMode) => set({ colorMode }),
      setClustering: (clustering) => set({ clustering, reducedQuality: false }),
      setPointSize: (size) => set({ pointSize: clamp(size, ...POINT_SIZE_RANGE) }),
      setOpacity: (opacity) => set({ opacity: clamp(opacity, ...OPACITY_RANGE) }),
      reportLod: (lod) => set({ lod }),
      reportClusterCount: (clusterCount) => set({ clusterCount }),
      reportReducedQuality: (reducedQuality) => set({ reducedQuality }),
    }),
    {
      name: VIEW_STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: ({ mode, colorMode, clustering, pointSize, opacity }): ViewSettings => ({
        mode,
        colorMode,
        clustering,
        pointSize,
        opacity,
      }),
      // Stored values may be from another version or edited by hand.
      merge: (stored, current) => ({ ...current, ...sanitizeViewSettings(stored) }),
    },
  ),
)
