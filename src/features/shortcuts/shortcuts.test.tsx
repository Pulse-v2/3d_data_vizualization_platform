import { render, renderHook, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useCameraStore } from '@/store/cameraStore'
import { useSelectionStore } from '@/store/selectionStore'
import { useUiStore } from '@/store/uiStore'
import { useVisualizationStore } from '@/store/visualizationStore'
import { ShortcutsDialog } from './components/ShortcutsDialog'
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts'
import { matchShortcut } from './lib/shortcuts'

const key = (init: KeyboardEventInit, target: EventTarget = document.body) => {
  const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init })
  Object.defineProperty(event, 'target', { value: target })
  return event
}

describe('matchShortcut', () => {
  it('maps keys to actions', () => {
    expect(matchShortcut(key({ key: '3' }))).toEqual({ type: 'mode', mode: 'geographic' })
    expect(matchShortcut(key({ key: 'C' }))).toEqual({ type: 'nextColorMode' })
    expect(matchShortcut(key({ key: 'r' }))).toEqual({ type: 'resetView' })
    expect(matchShortcut(key({ key: 'f' }))).toEqual({ type: 'focusSelection' })
    expect(matchShortcut(key({ key: 'Escape' }))).toEqual({ type: 'clearSelection' })
    expect(matchShortcut(key({ key: '?', shiftKey: true }))).toEqual({ type: 'help' })
    expect(matchShortcut(key({ key: '5' }))).toBeNull()
    expect(matchShortcut(key({ key: 'x' }))).toBeNull()
  })

  it('leaves keys to text fields, popups, browser shortcuts and repeats', () => {
    const input = document.createElement('input')
    const listbox = document.createElement('div')
    listbox.setAttribute('role', 'listbox')
    const option = listbox.appendChild(document.createElement('div'))
    expect(matchShortcut(key({ key: '1' }, input))).toBeNull()
    expect(matchShortcut(key({ key: 'Escape' }, option))).toBeNull()
    expect(matchShortcut(key({ key: 'r', ctrlKey: true }))).toBeNull()
    expect(matchShortcut(key({ key: 'c', repeat: true }))).toBeNull()
    const handled = key({ key: '1' })
    handled.preventDefault()
    expect(matchShortcut(handled)).toBeNull()
  })
})

describe('useKeyboardShortcuts', () => {
  it('switches modes, cycles colours and drives the camera and selection', async () => {
    const user = userEvent.setup()
    renderHook(() => useKeyboardShortcuts())

    await user.keyboard('4')
    expect(useVisualizationStore.getState().mode).toBe('time')
    await user.keyboard('cc')
    expect(useVisualizationStore.getState().colorMode).toBe('country')

    await user.keyboard('r')
    expect(useCameraStore.getState().command?.type).toBe('reset')

    // Without a selection, F and Escape do nothing.
    await user.keyboard('f')
    expect(useCameraStore.getState().command?.type).toBe('reset')
    useSelectionStore.getState().select('DLV-7')
    await user.keyboard('f')
    expect(useCameraStore.getState().command).toMatchObject({ type: 'focus', id: 'DLV-7' })
    await user.keyboard('{Escape}')
    expect(useSelectionStore.getState().selectedId).toBeNull()
  })

  it('ignores keys typed into a text field', async () => {
    const user = userEvent.setup()
    renderHook(() => useKeyboardShortcuts())
    render(<input aria-label="Notes" />)
    useSelectionStore.getState().select('DLV-7')
    await user.click(screen.getByLabelText('Notes'))
    await user.keyboard('2{Escape}')
    expect(useVisualizationStore.getState().mode).toBe('scatter')
    expect(useSelectionStore.getState().selectedId).toBe('DLV-7')
  })
})

describe('ShortcutsDialog', () => {
  it('opens from the header button and from "?", and closes with Escape', async () => {
    const user = userEvent.setup()
    renderHook(() => useKeyboardShortcuts())
    render(<ShortcutsDialog />)

    await user.click(screen.getByRole('button', { name: 'Keyboard shortcuts' }))
    const dialog = screen.getByRole('dialog', { name: 'Keyboard shortcuts' })
    expect(dialog).toHaveTextContent('Fly to the selected delivery')
    useSelectionStore.getState().select('DLV-7')
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    // Escape closed the dialog only; the selection stays.
    expect(useSelectionStore.getState().selectedId).toBe('DLV-7')

    await user.keyboard('?')
    expect(useUiStore.getState().shortcutsOpen).toBe(true)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    // Page shortcuts are off while the dialog is open.
    await user.keyboard('3')
    expect(useVisualizationStore.getState().mode).toBe('scatter')
  })
})
