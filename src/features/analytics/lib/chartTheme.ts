/**
 * Chart colours as plain hex: Recharts writes them into SVG presentation attributes,
 * where CSS variables are not reliably resolved. Values mirror the dark theme tokens in
 * `index.css` (the app is dark-only).
 */
export const CHART = {
  /** `--card` */
  surface: '#1a1d23',
  /** `--muted-foreground`: axis ticks, secondary text. */
  textSecondary: '#a1a5ad',
  /** Hairline gridlines and axis rules, one step off the surface. */
  grid: '#2c3038',
  /** Single-series colour; validated for the dark surface (lightness band, contrast). */
  series1: '#338ced',
  tickFontSize: 11,
} as const

export const AXIS_PROPS = {
  stroke: CHART.grid,
  tick: { fill: CHART.textSecondary, fontSize: CHART.tickFontSize },
  tickLine: false,
} as const

/** Bars: never thicker than 24px. */
export const MAX_BAR_SIZE = 24
