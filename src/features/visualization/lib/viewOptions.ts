/** User-facing view options of the 3D scene. Plain data, safe to import from stores. */

export const VISUALIZATION_MODES = ['scatter', 'status', 'geographic', 'time'] as const
export type VisualizationMode = (typeof VISUALIZATION_MODES)[number]

export const VISUALIZATION_MODE_LABELS: Record<VisualizationMode, string> = {
  scatter: 'Scatter',
  status: 'By status',
  geographic: 'Map',
  time: 'Timeline',
}

export const COLOR_MODES = ['status', 'vehicleType', 'country', 'price', 'deliveryTime'] as const
export type ColorMode = (typeof COLOR_MODES)[number]

export const COLOR_MODE_LABELS: Record<ColorMode, string> = {
  status: 'Status',
  vehicleType: 'Vehicle',
  country: 'Country',
  price: 'Price',
  deliveryTime: 'Delivery time',
}

/**
 * `off` always draws individual points; `auto` swaps them for clusters when the camera is
 * far away; `on` always draws clusters, finer as the camera gets closer.
 */
export const CLUSTERING_MODES = ['off', 'auto', 'on'] as const
export type ClusteringMode = (typeof CLUSTERING_MODES)[number]

export const CLUSTERING_MODE_LABELS: Record<ClusteringMode, string> = {
  off: 'Off',
  auto: 'Auto',
  on: 'On',
}

export const isOneOf = <T extends string>(options: readonly T[], value: string): value is T =>
  (options as readonly string[]).includes(value)
