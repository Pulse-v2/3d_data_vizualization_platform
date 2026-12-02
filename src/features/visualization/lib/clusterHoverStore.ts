import { create } from 'zustand'
import type { Vec3 } from './camera'

/** What the cluster tooltip shows; written from inside the canvas, read by the DOM overlay. */
export type HoveredCluster = {
  position: Vec3
  members: number
  /** Legend label of the most common colour key, e.g. "Completed" or "€45–80". */
  dominantLabel: string
  dominantShare: number
}

export const useClusterHoverStore = create<{
  hovered: HoveredCluster | null
  setHovered: (cluster: HoveredCluster | null) => void
}>()((set) => ({
  hovered: null,
  setHovered: (hovered) => set({ hovered }),
}))
