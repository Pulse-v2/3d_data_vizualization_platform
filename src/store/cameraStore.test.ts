import { useCameraStore } from './cameraStore'

describe('cameraStore', () => {
  it('issues distinguishable commands even when repeated', () => {
    const { resetView, focusOn } = useCameraStore.getState()
    resetView()
    const first = useCameraStore.getState().command
    resetView()
    const second = useCameraStore.getState().command
    expect(first?.type).toBe('reset')
    expect(second?.nonce).not.toBe(first?.nonce)

    focusOn('DLV-1')
    expect(useCameraStore.getState().command).toMatchObject({ type: 'focus', id: 'DLV-1' })
  })

  it('flies to a point at a given distance', () => {
    useCameraStore.getState().flyTo([1, 2, 3], 6)
    expect(useCameraStore.getState().command).toMatchObject({
      type: 'fly',
      point: [1, 2, 3],
      distance: 6,
    })
  })
})
