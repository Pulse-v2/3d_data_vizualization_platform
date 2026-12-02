import { create } from 'zustand'

type UiState = {
  shortcutsOpen: boolean
  setShortcutsOpen: (open: boolean) => void
}

/** Transient UI state shared by distant components (a header button and a page shortcut). */
export const useUiStore = create<UiState>()((set) => ({
  shortcutsOpen: false,
  setShortcutsOpen: (shortcutsOpen) => set({ shortcutsOpen }),
}))
