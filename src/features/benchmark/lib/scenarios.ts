export const RENDER_SCENARIOS = ['idle', 'orbit', 'hover', 'morph', 'filter', 'clusters'] as const
export type RenderScenario = (typeof RENDER_SCENARIOS)[number]

export const RENDER_SCENARIO_LABELS: Record<RenderScenario, { label: string; detail: string }> = {
  idle: { label: 'Idle', detail: 'static camera, every point drawn' },
  orbit: { label: 'Orbit', detail: 'camera circling the data' },
  hover: { label: 'Hover', detail: 'pointer moving every frame → one GPU pick per frame' },
  morph: { label: 'Layout morph', detail: 'scatter ↔ map transition every 1.2 s' },
  filter: { label: 'Filter toggle', detail: 'mask re-upload + fade every 0.5 s' },
  clusters: { label: 'Clusters', detail: '16³ grid instead of points' },
}
