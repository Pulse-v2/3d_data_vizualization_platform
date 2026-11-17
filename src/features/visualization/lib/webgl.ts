let cached: boolean | undefined

/** Detects WebGL2 support once per session. */
export function isWebGLAvailable(): boolean {
  if (cached !== undefined) return cached
  try {
    const canvas = document.createElement('canvas')
    cached = Boolean(window.WebGL2RenderingContext && canvas.getContext('webgl2'))
  } catch {
    cached = false
  }
  return cached
}
