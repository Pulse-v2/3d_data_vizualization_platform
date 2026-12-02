import type { Delivery, NumericDeliveryField } from '@/domain/delivery'
import { createScale, extent, type ScaleType } from '@/utils/scale'

export type AxisConfig = {
  field: NumericDeliveryField
  /** Defaults to `linear`. */
  scale?: ScaleType
  /** Overrides the data minimum for the axis domain. */
  min?: number
  /** Overrides the data maximum for the axis domain. */
  max?: number
}

export type AxesConfig = { x: AxisConfig; y: AxisConfig; z: AxisConfig }

/** Edge length of the cube that data is mapped into, in world units. */
export const SCENE_SIZE = 10
export const SCENE_HALF = SCENE_SIZE / 2

export type AxisDomain = {
  field: NumericDeliveryField
  scale: ScaleType
  min: number
  max: number
}

export function resolveAxisDomain(records: readonly Delivery[], axis: AxisConfig): AxisDomain {
  const [dataMin, dataMax] = extent(records, (r) => r[axis.field])
  return {
    field: axis.field,
    scale: axis.scale ?? 'linear',
    min: axis.min ?? dataMin,
    max: axis.max ?? dataMax,
  }
}

/** World-space scale of an axis domain onto `[-SCENE_HALF, SCENE_HALF]`, clamped. */
export const scaleFor = (d: AxisDomain) =>
  createScale([d.min, d.max], [-SCENE_HALF, SCENE_HALF], { clampOutput: true, type: d.scale })

/**
 * Maps every record onto a position inside the `[-SCENE_HALF, SCENE_HALF]³` cube and returns
 * a flat `[x0, y0, z0, x1, …]` array ready for a `BufferAttribute`.
 */
export function buildPositions(
  records: readonly Delivery[],
  axes: AxesConfig,
): { positions: Float32Array; domains: { x: AxisDomain; y: AxisDomain; z: AxisDomain } } {
  const domains = {
    x: resolveAxisDomain(records, axes.x),
    y: resolveAxisDomain(records, axes.y),
    z: resolveAxisDomain(records, axes.z),
  }
  const sx = scaleFor(domains.x)
  const sy = scaleFor(domains.y)
  const sz = scaleFor(domains.z)

  const positions = new Float32Array(records.length * 3)
  for (let i = 0; i < records.length; i++) {
    const r = records[i]!
    positions[i * 3] = sx(r[domains.x.field])
    positions[i * 3 + 1] = sy(r[domains.y.field])
    positions[i * 3 + 2] = sz(r[domains.z.field])
  }
  return { positions, domains }
}

/** Fills a flat RGB array (0–1 floats) using `colorOf` for each record. */
export function buildColors(
  records: readonly Delivery[],
  colorOf: (record: Delivery) => readonly [number, number, number],
): Float32Array {
  const colors = new Float32Array(records.length * 3)
  for (let i = 0; i < records.length; i++) {
    const [r, g, b] = colorOf(records[i]!)
    colors[i * 3] = r
    colors[i * 3 + 1] = g
    colors[i * 3 + 2] = b
  }
  return colors
}
