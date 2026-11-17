import { NUMERIC_FIELD_LABELS, NUMERIC_FIELD_UNITS } from '@/domain/fields'
import type { AxesConfig, AxisConfig } from './pointBuffers'

export const AXIS_KEYS = ['x', 'y', 'z'] as const
export type AxisKey = (typeof AXIS_KEYS)[number]

export const AXIS_COLORS: Record<AxisKey, string> = { x: '#f87171', y: '#4ade80', z: '#60a5fa' }

/** Scatter mode: distance, time and price are long-tailed, so they use log scales. */
export const SCATTER_AXES: AxesConfig = {
  x: { field: 'distance', scale: 'log' },
  y: { field: 'deliveryTime', scale: 'log' },
  z: { field: 'price', scale: 'log' },
}

export function axisLabel(axis: AxisConfig): string {
  const unit = NUMERIC_FIELD_UNITS[axis.field]
  const suffix = axis.scale === 'log' ? `${unit}, log` : unit
  return `${NUMERIC_FIELD_LABELS[axis.field]} (${suffix})`
}
