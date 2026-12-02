/**
 * Dev tooling (dataset size switcher, render stats overlay). On in `vite dev`; can be
 * enabled in a production build with `VITE_DEV_TOOLS=true` to benchmark optimized code.
 */
export const DEV_TOOLS_ENABLED: boolean =
  import.meta.env.DEV || import.meta.env.VITE_DEV_TOOLS === 'true'
