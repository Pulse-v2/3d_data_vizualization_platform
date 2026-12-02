import { Color, NoBlending, ShaderMaterial, Vector3, type IUniform } from 'three'
import clusterFragment from '../shaders/clusterFragment.glsl?raw'
import highlightFragment from '../shaders/highlightFragment.glsl?raw'
import pickingFragment from '../shaders/pickingFragment.glsl?raw'
import pointFragment from '../shaders/pointFragment.glsl?raw'
import pointVertex from '../shaders/pointVertex.glsl?raw'

/** Uniforms whose `{ value }` objects are shared by every material of one point cloud. */
export type SharedPointUniforms = {
  uSize: IUniform<number>
  /** `drawingBufferHeight / (2 * tan(fov / 2))` — converts world size to pixels at depth 1. */
  uScale: IUniform<number>
  uPixelRatio: IUniform<number>
  /** CSS px cap on a point's on-screen diameter (before highlight multipliers). */
  uMaxPixels: IUniform<number>
  /**
   * Linear progress of the layout transition. Shared so the picking pass and the highlight
   * overlay see points exactly where the cloud draws them mid-flight.
   */
  uPositionMix: IUniform<number>
}

export const MAX_POINT_PIXELS = 24
/** Larger cap at the `detail` level of detail, where points are drawn as small spheres. */
export const MAX_DETAIL_POINT_PIXELS = 40

export function createSharedUniforms(size: number): SharedPointUniforms {
  return {
    uSize: { value: size },
    uScale: { value: 1 },
    uPixelRatio: { value: 1 },
    uMaxPixels: { value: MAX_POINT_PIXELS },
    uPositionMix: { value: 1 },
  }
}

/** Value for `uScale` given the drawing-buffer height and a vertical FOV in degrees. */
export function computePointScale(drawingBufferHeight: number, fovDegrees: number): number {
  return drawingBufferHeight / (2 * Math.tan((fovDegrees * Math.PI) / 360))
}

/**
 * The cloud and picking materials read the per-point `pointVisible` attribute (filter
 * mask); the highlight material draws a single point that is only shown when visible.
 */
export function createPointMaterial(shared: SharedPointUniforms, opacity: number) {
  return new ShaderMaterial({
    name: 'PointCloudMaterial',
    vertexShader: pointVertex,
    fragmentShader: pointFragment,
    defines: { USE_VISIBILITY: '', USE_MORPH: '', USE_COLOR_MORPH: '', USE_FOCUS: '' },
    uniforms: {
      ...shared,
      uMinPixels: { value: 2 },
      uSizeMultiplier: { value: 1 },
      uOpacity: { value: opacity },
      uDetail: { value: 0 },
      uFade: { value: 1 },
      uIndexOffset: { value: 0 },
      uColorMix: { value: 1 },
      uVisibilityMix: { value: 1 },
      uFocusPoint: { value: new Vector3() },
      uFocusStrength: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
  })
}

/** Largest on-screen cluster diameter, CSS px. */
export const MAX_CLUSTER_PIXELS = 110

/**
 * Translucent discs sized by the per-vertex `pointSize` attribute. `uHoveredIndex`
 * brightens one cluster without touching any buffer.
 */
export function createClusterMaterial(shared: SharedPointUniforms, opacity: number) {
  return new ShaderMaterial({
    name: 'ClusterMaterial',
    vertexShader: pointVertex,
    fragmentShader: clusterFragment,
    defines: { USE_SIZE_ATTRIBUTE: '', CLUSTER: '' },
    uniforms: {
      ...shared,
      uMaxPixels: { value: MAX_CLUSTER_PIXELS },
      uMinPixels: { value: 6 },
      uSizeMultiplier: { value: 1 },
      uOpacity: { value: opacity },
      uFade: { value: 1 },
      uHoveredIndex: { value: -1 },
    },
    transparent: true,
    depthWrite: false,
  })
}

/** Minimum on-screen radius used for picking, so tiny points are still easy to hover. */
export const PICKING_MIN_PIXELS = 10

/**
 * Index-encoded colours for GPU picking. Points read the filter mask; clusters (already
 * built from visible points only) read their per-vertex size instead.
 */
export function createPickingMaterial(
  shared: SharedPointUniforms,
  { clusters = false }: { clusters?: boolean } = {},
) {
  return new ShaderMaterial({
    name: clusters ? 'ClusterPickingMaterial' : 'PointPickingMaterial',
    vertexShader: pointVertex,
    fragmentShader: pickingFragment,
    defines: clusters
      ? { PICKING: '', USE_SIZE_ATTRIBUTE: '' }
      : { PICKING: '', USE_VISIBILITY: '', USE_MORPH: '' },
    uniforms: {
      ...shared,
      uIndexOffset: { value: 0 },
      uVisibilityMix: { value: 1 },
      ...(clusters && { uMaxPixels: { value: MAX_CLUSTER_PIXELS } }),
      uMinPixels: { value: clusters ? 6 : PICKING_MIN_PIXELS },
      uSizeMultiplier: { value: 1 },
    },
    blending: NoBlending,
  })
}

export type HighlightStyle = {
  ringColor: string
  /** Where the ring ends, as a fraction of the sprite radius; room outside it is for the pulse. */
  ringOuter: number
  ringWidth: number
  sizeMultiplier: number
  /** Animated "sonar" ripple running outward from the ring. */
  pulse: boolean
}

/**
 * One-vertex overlay. It shares the layout transition uniform with the cloud, and
 * `uIndexOffset` makes it use the highlighted point's own stagger delay.
 */
export function createHighlightMaterial(
  shared: SharedPointUniforms,
  { ringColor, ringOuter, ringWidth, sizeMultiplier, pulse }: HighlightStyle,
) {
  return new ShaderMaterial({
    name: 'PointHighlightMaterial',
    vertexShader: pointVertex,
    fragmentShader: highlightFragment,
    defines: { USE_MORPH: '' },
    uniforms: {
      ...shared,
      uMinPixels: { value: 7 },
      uSizeMultiplier: { value: sizeMultiplier },
      uIndexOffset: { value: 0 },
      uRingColor: { value: new Color(ringColor) },
      uRingOuter: { value: ringOuter },
      uRingWidth: { value: ringWidth },
      uTime: { value: 0 },
      uPulse: { value: pulse ? 1 : 0 },
    },
    transparent: true,
    depthTest: false,
    depthWrite: false,
  })
}

/** Inverse of the encoding in `pointVertex.glsl`: RGB bytes → point index, or `null` for background. */
export function decodePickedIndex(pixel: ArrayLike<number>): number | null {
  const id = (pixel[0] ?? 0) + (pixel[1] ?? 0) * 256 + (pixel[2] ?? 0) * 65536
  return id === 0 ? null : id - 1
}

/** JS mirror of the shader encoding, used by tests. */
export function encodePickIndex(index: number): [number, number, number] {
  const id = index + 1
  return [id % 256, Math.floor(id / 256) % 256, Math.floor(id / 65536)]
}
