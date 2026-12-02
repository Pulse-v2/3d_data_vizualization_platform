import { useEffect } from 'react'
import { COLOR_MODES } from '@/features/visualization/lib/viewOptions'
import { useCameraStore } from '@/store/cameraStore'
import { useSelectionStore } from '@/store/selectionStore'
import { useUiStore } from '@/store/uiStore'
import { useVisualizationStore } from '@/store/visualizationStore'
import { matchShortcut, type ShortcutAction } from '../lib/shortcuts'

function run(action: ShortcutAction): boolean {
  const view = useVisualizationStore.getState()
  const selection = useSelectionStore.getState()
  switch (action.type) {
    case 'mode':
      view.setMode(action.mode)
      return true
    case 'nextColorMode': {
      const next = (COLOR_MODES.indexOf(view.colorMode) + 1) % COLOR_MODES.length
      view.setColorMode(COLOR_MODES[next]!)
      return true
    }
    case 'resetView':
      useCameraStore.getState().resetView()
      return true
    case 'focusSelection':
      if (selection.selectedId === null) return false
      useCameraStore.getState().focusOn(selection.selectedId)
      return true
    case 'clearSelection':
      if (selection.selectedId === null) return false
      selection.clearSelection()
      return true
    case 'help':
      useUiStore.getState().setShortcutsOpen(true)
      return true
  }
}

/** Page-wide keyboard shortcuts of the dashboard (see `SHORTCUT_GROUPS`). */
export function useKeyboardShortcuts() {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const action = matchShortcut(event)
      if (action && run(action)) event.preventDefault()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])
}
