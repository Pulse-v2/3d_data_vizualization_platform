import { create } from 'zustand'

type SelectionState = {
  /** Id of the record under the pointer. Changes often — subscribe only where needed. */
  hoveredId: string | null
  selectedId: string | null
  setHovered: (id: string | null) => void
  select: (id: string | null) => void
  clearSelection: () => void
}

/**
 * Selection is stored by record id, not buffer index, so it survives re-ordering
 * of the rendered records (filters, dataset reloads).
 */
export const useSelectionStore = create<SelectionState>()((set) => ({
  hoveredId: null,
  selectedId: null,
  setHovered: (hoveredId) => set((s) => (s.hoveredId === hoveredId ? s : { hoveredId })),
  select: (selectedId) => set({ selectedId }),
  clearSelection: () => set({ selectedId: null }),
}))
