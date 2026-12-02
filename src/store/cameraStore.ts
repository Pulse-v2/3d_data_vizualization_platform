import { create } from 'zustand'

export type CameraCommand =
  | { type: 'reset' }
  | { type: 'focus'; id: string }
  /** Move towards a world-space point, ending `distance` away from it. */
  | { type: 'fly'; point: readonly [number, number, number]; distance: number }

type CameraState = {
  /**
   * Latest camera command for the 3D view to execute. `nonce` makes repeated identical
   * commands (pressing "Reset view" twice) distinguishable.
   */
  command: (CameraCommand & { nonce: number }) | null
  resetView: () => void
  focusOn: (id: string) => void
  flyTo: (point: readonly [number, number, number], distance: number) => void
}

let nonce = 0

/** UI outside the canvas asks for camera moves here; the canvas owns the actual camera. */
export const useCameraStore = create<CameraState>()((set) => ({
  command: null,
  resetView: () => set({ command: { type: 'reset', nonce: ++nonce } }),
  focusOn: (id) => set({ command: { type: 'focus', id, nonce: ++nonce } }),
  flyTo: (point, distance) => set({ command: { type: 'fly', point, distance, nonce: ++nonce } }),
}))
