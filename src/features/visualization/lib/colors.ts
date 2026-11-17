import type { DeliveryStatus } from '@/domain/delivery'

export type RGB = readonly [number, number, number]

/** Parses `#rrggbb` into 0–1 floats. */
export function hexToRgb(hex: string): RGB {
  const match = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex)
  if (!match) throw new Error(`Invalid hex color: ${hex}`)
  return [
    parseInt(match[1]!, 16) / 255,
    parseInt(match[2]!, 16) / 255,
    parseInt(match[3]!, 16) / 255,
  ]
}

export const STATUS_COLORS: Record<DeliveryStatus, string> = {
  completed: '#34d399',
  pending: '#fbbf24',
  cancelled: '#f87171',
}

const STATUS_RGB = Object.fromEntries(
  Object.entries(STATUS_COLORS).map(([k, v]) => [k, hexToRgb(v)]),
) as Record<DeliveryStatus, RGB>

export function statusColor(status: DeliveryStatus): RGB {
  return STATUS_RGB[status]
}
