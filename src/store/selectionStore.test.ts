import { useSelectionStore } from './selectionStore'

const initial = useSelectionStore.getState()
afterEach(() => useSelectionStore.setState(initial, true))

describe('selectionStore', () => {
  it('selects and clears by id', () => {
    useSelectionStore.getState().select('DLV-1')
    expect(useSelectionStore.getState().selectedId).toBe('DLV-1')
    useSelectionStore.getState().clearSelection()
    expect(useSelectionStore.getState().selectedId).toBeNull()
  })

  it('does not notify subscribers when the hovered id is unchanged', () => {
    const listener = vi.fn()
    const unsubscribe = useSelectionStore.subscribe(listener)
    useSelectionStore.getState().setHovered('DLV-2')
    useSelectionStore.getState().setHovered('DLV-2')
    unsubscribe()
    expect(listener).toHaveBeenCalledTimes(1)
  })
})
