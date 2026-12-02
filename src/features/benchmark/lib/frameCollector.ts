/**
 * Per-frame costs measured inside the render loop by `<FrameProbe>`. Unlike frame
 * intervals, these do not depend on vsync or the display's refresh rate.
 */
export const frameCollector = {
  active: false,
  /** Main-thread ms per frame: every `useFrame` callback (picking, transitions) + render. */
  cpuMs: [] as number[],
  /** GPU ms per frame for the main render pass (timer queries; empty if unsupported). */
  gpuMs: [] as number[],
  gpuTimerSupported: false,
  start() {
    this.cpuMs = []
    this.gpuMs = []
    this.active = true
  },
  stop() {
    this.active = false
  },
}
