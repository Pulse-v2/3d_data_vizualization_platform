# VizSpace

Explore complex logistics datasets through interactive 3D visualization.

VizSpace renders thousands of fictional delivery records as a GPU-drawn 3D point cloud —
distance, delivery time and price on three axes — inside an analytics dashboard.

Up to 100,000 records, one draw call, custom GLSL shaders, GPU picking, clustering with level of
detail, and 2D charts that follow the same filters — built with React, TypeScript and Three.js
from [PROJECT_SPEC.md](PROJECT_SPEC.md), all 13 phases.

**Live demo:** [3d-data-vizualization-platform.vercel.app](https://3d-data-vizualization-platform.vercel.app/)

![The dashboard: filters, 10,000 deliveries as a 3D point cloud grouped by status, and the details panel](docs/screenshots/dashboard.webp)

| Map layout, a selected delivery                                                                   | Timeline, coloured by price, filtered to completed                                                       |
| ------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| ![Map layout with the camera focused on a selected delivery](docs/screenshots/map-selection.webp) | ![Timeline layout coloured by price, completed deliveries only](docs/screenshots/timeline-filtered.webp) |

| Analytics: metric cards and charts on the same filtered slice    | Phone                                                                           |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| ![Metric cards and four charts](docs/screenshots/analytics.webp) | <img src="docs/screenshots/mobile.webp" alt="Dashboard on a phone" width="260"> |

Screenshots are taken from the production build by `npm run screenshots`.

## Running locally

Requires Node.js 22+.

```bash
npm install
npm run dev          # http://localhost:5173
```

| Script                  | What it does                                                                 |
| ----------------------- | ---------------------------------------------------------------------------- |
| `npm run build`         | Type-check and build for production                                          |
| `npm run typecheck`     | `tsc -b` (strict mode)                                                       |
| `npm run lint`          | ESLint                                                                       |
| `npm run format`        | Prettier (with Tailwind class sorting)                                       |
| `npm run test`          | Vitest unit + component tests                                                |
| `npm run test:coverage` | Unit + component tests with coverage thresholds                              |
| `npm run test:e2e`      | Playwright (builds, serves on :4173, runs `e2e/`)                            |
| `npm run benchmark`     | Runs `/benchmark` headless, prints Markdown tables (`-- --software`: no GPU) |
| `npm run screenshots`   | Regenerates `docs/screenshots/*.webp` from the production build              |

First-time e2e setup: `npx playwright install chromium`.

## Stack

React 19 · TypeScript (strict) · Vite · Tailwind CSS v4 · shadcn/ui (Radix) · React Router ·
Three.js · React Three Fiber · Drei · Zustand · Recharts · Vitest · Testing Library · Playwright

TypeScript is pinned to `~6.0` because `typescript-eslint` does not support TypeScript 7 yet.

## Architecture

```text
src/
  app/                 router + providers
  pages/               route components (landing, dashboard, benchmark, 404)
  components/
    layout/            header, panels, logo
    ui/                shadcn/ui primitives (generated)
  domain/              types: Delivery, Dataset, DatasetAdapter, FilterState, Analytics, fields
  data/                deterministic demo-data generator (runs in a Web Worker) + reference cities
  services/            dataset adapters (swap generated data for an API here)
  store/               Zustand stores
  hooks/               app-wide React hooks
  features/
    benchmark/         pipeline timings, frame sampler, CPU/GPU per-frame probe, benchmark scene
    dashboard/         dashboard-specific widgets
    details/           selected-delivery details panel
    analytics/
      lib/             one-pass aggregation (statistics, per status/country/week, scatter sample)
      components/      metric cards, Recharts charts with table views (lazy-loaded), canvas dots
    filters/
      lib/             filter evaluation (records → visibility mask), log range-slider mapping
      components/      filter panel: status, vehicle, countries, price/distance/time ranges
    visualization/
      lib/             layouts (modes), colour schemes, clustering, LOD, ticks, materials
      shaders/         GLSL: one shared vertex shader (morph, fade, spotlight) + point, cluster,
                       picking and highlight fragment shaders
      hooks/           GPU picking, shared point uniforms
      components/      R3F canvas, point/cluster clouds, highlights, axes, view controls
  utils/               scales, seeded random, formatting
scripts/benchmark.mjs  headless benchmark runner
```

Data flows one way:

```mermaid
flowchart LR
  subgraph worker["Web Worker"]
    gen["generateDeliveries(count, seed)<br/>+ timestamps (Float64Array)"]
  end
  subgraph state["Zustand stores"]
    ds[(dataset)]
    flt[(filters)]
    view[(view: mode, colours, clusters)]
    sel[(selection)]
  end
  url["URL query + localStorage"] <--> flt & view & sel
  subgraph prep["Pure functions (lib/, cached, unit-tested)"]
    layout["getLayout → Float32Array positions"]
    colour["getColorScheme → Float32Array colours"]
    mask["applyFilters → Uint8Array mask"]
    clusters["buildClusters (8³/16³/32³)"]
    stats["computeAnalytics (one pass)"]
  end
  subgraph gpu["React Three Fiber · WebGL"]
    points["PointCloud: one THREE.Points<br/>custom GLSL (morph, fade, spotlight)"]
    ccloud["ClusterCloud"]
    pick["GPU picking<br/>1×1 target, async readback"]
  end
  charts["Metric cards + Recharts"]
  gen --> ds
  ds --> layout & colour & mask
  view --> layout & colour
  flt --> mask
  layout & colour & mask --> points
  mask --> clusters --> ccloud
  mask --> stats --> charts
  points --> pick --> sel
  sel --> details["Details panel · camera focus"]
```

The same flow in detail:

```text
DatasetAdapter.load()  →  Web Worker (generate + timestamps)  →  datasetStore (immutable records)
                       →  getLayout(records, mode) / getColorScheme(records, colourMode)
                          (Float32Array positions / colours, cached per dataset and mode)
                       →  <PointCloud>  (one THREE.Points + ShaderMaterial, one draw call)
camera distance  →  LOD level  →  buildClusters(positions, mask, colour keys)  →  <ClusterCloud>
filterStore  →  applyFilters(records)  →  Uint8Array mask  →  `pointVisible` attribute
                                                           →  computeAnalytics  →  metric cards, charts
pointer  →  GPU picking pass (1×1 target, async readback)  →  selectionStore (hovered / selected id)
```

- **One draw call for all points.** Records are mapped into flat `Float32Array` buffers and
  rendered by a single `THREE.Points` with a `BufferGeometry` — no per-point React components.
- **Renderer knows nothing about deliveries.** `PointCloud` takes typed arrays only; the mapping
  lives in `features/visualization/lib` and is unit-tested.
- **three.js is code-split.** The canvas chunk is lazy-loaded only on the dashboard, so the landing
  page does not download it.
- **Deterministic data.** `generateDeliveries(count, seed)` uses a seeded PRNG (Mulberry32) and a
  fixed reference date, so the same seed always yields the same dataset.
- **Custom point shader.** Size is set in world units with perspective attenuation and a minimum
  pixel size; edges are anti-aliased with `fwidth`. Size and opacity are uniforms, so changing them
  never rebuilds buffers.
- **GPU picking instead of raycasting.** The cloud is re-rendered with each point's index encoded
  in its colour (`gl_VertexID` → 24-bit RGB) into a 1×1 render target under the pointer. The pixel
  is read back asynchronously (PBO + fence, `readRenderTargetPixelsAsync`), so the main thread never
  waits on the GPU. At most one pick runs per frame, and only after the pointer or camera moved.
- **Highlights as an overlay.** Hovered/selected points are drawn as a separate one-vertex
  `Points` on top of the cloud (no depth test) — moving the highlight copies 6 floats.
- **Tooltip pinned to the point, not the cursor.** The hovered point is projected to screen space
  every frame and written straight to the tooltip's `style.transform`, so camera motion does not
  re-render React; the tooltip only re-renders when the hovered record changes.
- **Camera commands via a store.** UI outside the canvas (details panel, toolbar) issues
  `reset` / `focus` commands; the canvas animates position and orbit target with easing, keeps the
  current viewing direction when focusing, cancels on any user input and skips animation under
  `prefers-reduced-motion`.
- **Filtering without rebuilding buffers.** Filters produce a one-byte-per-record visibility
  mask; it is uploaded as a vertex attribute and the shader moves hidden points outside the clip
  volume. Positions and colours stay untouched, and because the picking pass shares the geometry,
  hidden points cannot be hovered either. Evaluating all filters takes ≈1 ms at 100k records.
  The mask is computed once per (records, filter values) pair and shared by the canvas, status
  bar, empty state and details panel.
- **One filtered slice for 3D and 2D.** Metric cards and charts aggregate over the same mask
  the renderer uses, in a single pass (≈5–8 ms at 100k; the first pass also parses dates, ≈35 ms,
  and caches week numbers per dataset). The result is cached per mask and shared by all widgets.
  The input is deferred with `useDeferredValue`, so dragging a filter slider keeps the 3D view and
  the slider at full speed while charts catch up (shown faded meanwhile).
- **Charts that stay honest at 100k.** The distance/price scatter draws an evenly spaced sample
  of up to 1,500 visible records (SVG cannot draw 100k nodes); its table view aggregates _all_
  visible records into distance bands. Every chart has a table view, bars are ≤ 24px, the status
  chart reuses the 3D status colours and always labels its bars, and single-series charts use
  one colour checked against the dark surface (lightness band, contrast).
- **Selection by id, not index.** A selection survives filtering: the details panel keeps showing
  the delivery and says it is hidden by the current filters.
- **Log range sliders.** Price, distance and delivery time sliders use the same `log10(1 + v)`
  transform as the axes. A thumb dragged back to the end of the track stores an open bound
  (`null`), so the filter keeps working when a dataset with a different extent is loaded.
- **Log scales.** Distance, time and price are long-tailed; scatter axes use `log10(1 + v)` so the
  bulk of the data is not squashed into one corner.
- **Visualization modes as layouts.** Scatter, by status (one band per status, distance within
  the band), map and timeline are pure functions from records to a position buffer plus axis
  titles, ticks and scene labels. Each is built once per dataset (≈15–20 ms at 100k) and cached,
  so switching back is instant. The map uses an equirectangular projection around the mean
  latitude — longitude → X (east right), latitude → Z (north away), price as height — rather
  than the spec's literal "latitude → X", which would mirror and rotate the map.
- **Colour modes that stay put.** Status, vehicle, country, price and delivery time. Categories
  and bins come from the whole dataset, never the filtered slice, so filtering never repaints a
  point. Colours were run through a palette validator against the scene background: a 3D scatter
  shows every pair of colours side by side, so at most three hues are used (vehicle types; the
  three busiest countries plus a neutral "Other"), and price/time use six quantile bins on a
  single-hue ramp with readable thresholds ("€45–80").
- **Clustering with level of detail.** Visible points are aggregated on an 8³/16³/32³ grid in one
  O(n) pass (3–7 ms at 100k; 100k points become at most 512 groups on the coarse grid). A cluster
  sits at its members' centroid, its disc area grows with member count, and it takes the colour
  of its most common key (averaging categorical colours would invent meaningless ones). Camera
  distance picks the level — clusters far away, points in the middle, shaded "sphere" points up
  close — with hysteresis at band edges, and only level changes reach React. Clustering can be
  off, automatic (default) or always on. Hovering a cluster shows its size and dominant value;
  clicking it flies the camera in.
- **Transitions on the GPU.** Changing the mode, colour mode or filters never swaps buffers in:
  each point attribute has a `from` and a `to` copy, and the vertex shader interpolates between
  them. Points fly to a new layout with a per-point start delay (a golden-ratio sequence, so no
  lookup table), colours cross-fade, and filtered points shrink away or grow in. Each change
  uploads the buffers once; every animation frame only updates a uniform. A change that arrives
  mid-flight first bakes what is on screen into `from` (≈8 ms at 100k, CPU mirrors the shader's
  easing exactly), so interrupting a transition never makes points jump. Picking shares the
  same uniform and is paused while points fly; the highlight overlay uses the point's own delay
  to stay glued to it. The point cloud and clusters cross-fade too.
- **Selection effects in the shader.** The selected point gets a ring with a "sonar" ripple, and
  a spotlight dims the rest of the cloud with distance from it, so its neighbourhood stands out.
  All motion is skipped under `prefers-reduced-motion`.

## Sharing, persistence and keyboard

- **Every view is a link.** Mode, colour mode, clustering, all filters, the selected delivery and
  the dataset size live in the query string —
  `/dashboard?mode=geographic&color=vehicleType&status=completed&price=100..500&selected=DLV-104211`.
  Defaults are left out, so the default view is plain `/dashboard`. The URL follows the state
  with `history.replaceState` (debounced 250 ms): slider drags don't flood the history and the
  page never re-renders for a URL change. Opening a link applies it before the dataset starts
  loading, then selects the linked delivery and flies the camera to it; a link is one complete
  view, so parameters it leaves out take their defaults. Unknown or malformed values are
  ignored, never fatal.
- **Settings persist.** View settings (mode, colour mode, clustering, point size, opacity) and
  filters are kept in `localStorage` (Zustand `persist`, versioned, every value validated on the
  way back in). A plain `/dashboard` visit restores them; a link with parameters wins. Hover,
  LOD and other runtime state are never written.
- **Keyboard.** `1`–`4` switch the layout, `C` cycles colour modes, `R` resets the camera, `F`
  flies to the selection, `Esc` clears it, `/` searches, `?` lists all of this. Shortcuts stay
  out of the way of text fields, open popups, dialogs and browser shortcuts. Search is the
  keyboard route to any delivery; a skip link leads past the header.

## Resilience and accessibility

- **Failures stay local.** The 3D view and the charts each sit behind an error boundary: a
  crash there (a shader that fails to compile, a chunk that fails to download) shows a message
  and a restart button while filters, search and analytics keep working. A lost WebGL context
  (GPU reset, too many contexts) shows a notice until three.js restores it, and offers a fresh
  canvas if the browser doesn't. A page that fails to load gets a route error page that tells a
  failed download (likely a new deployment) from a crash. Loading, empty, error and success
  states exist for the dataset, filters, 3D view, details and charts.
- **Small screens.** Below `sm` the overlays fold away (appearance controls collapse, the axis
  legend gives way to the in-scene axis labels), the header search takes the free width and
  its results stay readable. Verified by an e2e test at 390 × 844 with touch.
- **Audited.** axe-core checks every page against WCAG 2.1 A/AA (plus best practices) in
  Playwright: landing, dashboard with a selection, the shortcuts dialog, the no-match state with
  search results open, benchmark and not-found. UI animations honour `prefers-reduced-motion`,
  like the 3D transitions already did.

## Testing

| Layer      | Tool                    | What it covers                                                                                                                                                                                                                                                                   |
| ---------- | ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit       | Vitest                  | Scales and normalization, layouts (coordinate mapping per mode), filters, statistics, colour schemes, clustering, LOD and the frame-budget monitor, transitions, ticks, search ranking, URL state, persistence, shortcuts, stores                                                |
| Shader     | Vitest                  | A small GLSL preprocessor expands every material's `#define`s and checks that each declared uniform is provided and every varying the fragment shader reads is written                                                                                                           |
| Component  | Testing Library (jsdom) | Filters, search (keyboard, mouse, debounce, Escape, `/`), details panel, metric cards, charts and their table views, view controls, visualization panel states (loading, error, empty, no WebGL), routing, benchmark page                                                        |
| End-to-end | Playwright (Chromium)   | The spec's main flow, search, hover / click / drag picking, camera focus, filters with the hidden-selection notice, view and colour modes, clustering by zoom, transitions, shared links, persistence, keyboard, WebGL context loss, phone layout, axe audit, the benchmark page |

`npm run test:coverage` enforces 90% lines / statements / functions and 80% branches (currently
98 / 97 / 95 / 89%). Components that need a real WebGL context — the R3F canvas, point and
cluster clouds, GPU picking, camera and LOD controllers — are excluded from unit coverage and
exercised by Playwright instead; their logic lives in `lib/` and is unit-tested.

The main flow, as the spec words it, is one Playwright test: open the app → the dataset loads
→ filter to completed vans (and check the 3D view, status bar, filter panel and metric cards
agree) → pick a point on the canvas → its details open → switch to the map → reset filters
(the selection survives each step). Playwright runs WebGL in software (SwiftShader), which
uses every core, so the suite runs one test at a time (≈2.5 min) and the benchmark spec runs
last, on its own, as a separate project.

Each test starts with fresh stores (`src/test/setup.ts`); `src/test/helpers.ts` provides
`makeDelivery()` and `setDataset()`.

## Roadmap

Following the phases in [PROJECT_SPEC.md](PROJECT_SPEC.md):

- [x] 1 — Foundation (Vite, React, TS, Tailwind, shadcn, routing, ESLint, Prettier)
- [x] 2 — Dataset (model, deterministic generator, data service, store)
- [x] 3 — Three.js scene (canvas, camera, orbit controls, grid, axes, points)
- [x] 4 — GPU rendering: shader points, size/opacity, hover, selection, benchmark
- [x] 5 — Interaction: tooltip, details panel, camera focus/reset
- [x] 6 — Filters (status, vehicle, countries, price / distance / delivery-time ranges)
- [x] 7 — Analytics: metric cards, charts (status, price by country, weekly volume, distance vs price)
- [x] 8 — Visualization modes (scatter, status, map, timeline), colour modes, clustering, LOD
- [x] 9 — Shaders: animated layout/colour/filter transitions, selection pulse and spotlight
- [x] 10 — Performance: profiling at 10k / 50k / 100k, fixes, adaptive LOD, benchmark page
- [x] 11 — Testing: unit, component, shader-contract and Playwright suites; coverage gates; search
- [x] 12 — Polish: URL state and persistence, keyboard shortcuts, error boundaries and WebGL context loss, loading / empty / error states, phone layout, axe audit, reduced motion
- [x] 13 — Portfolio: landing page (highlights, architecture, measured performance), screenshots, diagram, Vercel config

## Performance

Two tools, both running the production code:

- **`/benchmark` page** (linked from the landing page) — generates 10k / 50k / 100k records,
  times every step of the data → GPU pipeline (median of 5 runs) and measures each rendering
  scenario for 2 s. Frame rate is capped by the display, so it records what a frame _costs_:
  main-thread time per frame (every `useFrame` callback plus the render call) and GPU time of
  the render pass via `EXT_disjoint_timer_query_webgl2`. Results can be copied as JSON.
- **`npm run benchmark`** — runs that page headless and prints the tables below.
  `-- --software` forces SwiftShader (WebGL emulated on the CPU, as in CI) as a worst case.

Measured on 2026-12-02: Windows, Chromium 158, 16 threads, canvas 1120×420 CSS px at DPR 1.

### NVIDIA GeForce RTX 4070

Data pipeline, main thread, median ms:

|                                       | 10,000 | 50,000 | 100,000 |
| ------------------------------------- | -----: | -----: | ------: |
| Generate dataset (worker, wall-clock) |  79 ms | 388 ms |  798 ms |
| Layout · scatter                      | 1.5 ms |  16 ms |   36 ms |
| Layout · map                          | 1.2 ms |  15 ms |   31 ms |
| Layout · timeline                     | 1.8 ms |  14 ms |   30 ms |
| Colours · status                      | 0.4 ms | 2.2 ms |  4.8 ms |
| Colours · price (quantiles)           | 1.2 ms | 7.4 ms |   16 ms |
| Apply filters                         | 0.3 ms | 2.2 ms |  5.1 ms |
| Analytics (one pass)                  | 1.0 ms | 5.7 ms |   11 ms |
| Clusters · 8³                         | 0.2 ms | 0.7 ms |  1.0 ms |
| Clusters · 32³                        | 0.8 ms | 1.3 ms |  1.8 ms |
| Interrupt a transition                | 0.4 ms | 2.9 ms |  6.6 ms |

Per-frame cost (median):

|          |                           10,000 |                           50,000 |                          100,000 |
| -------- | -------------------------------: | -------------------------------: | -------------------------------: |
| idle     | 0.1 ms CPU / 0.02 ms GPU, 60 fps | 0.2 ms CPU / 0.06 ms GPU, 60 fps | 0.1 ms CPU / 0.09 ms GPU, 60 fps |
| orbit    | 0.2 ms CPU / 0.02 ms GPU, 60 fps | 0.2 ms CPU / 0.08 ms GPU, 60 fps | 0.1 ms CPU / 0.09 ms GPU, 60 fps |
| hover    | 0.4 ms CPU / 0.02 ms GPU, 60 fps | 0.3 ms CPU / 0.05 ms GPU, 60 fps | 0.3 ms CPU / 0.10 ms GPU, 60 fps |
| morph    | 0.2 ms CPU / 0.02 ms GPU, 60 fps | 0.2 ms CPU / 0.05 ms GPU, 60 fps | 0.1 ms CPU / 0.10 ms GPU, 60 fps |
| filter   | 0.1 ms CPU / 0.02 ms GPU, 60 fps | 0.1 ms CPU / 0.05 ms GPU, 60 fps | 0.1 ms CPU / 0.09 ms GPU, 60 fps |
| clusters | 0.2 ms CPU / 0.01 ms GPU, 60 fps | 0.1 ms CPU / 0.01 ms GPU, 60 fps | 0.1 ms CPU / 0.01 ms GPU, 60 fps |

Rendering is nowhere near this GPU's limits: 100k points cost ≈0.1 ms of GPU time per frame,
and even the hover scenario (one picking render per frame) stays under 0.5 ms of main-thread
work. Layouts are the largest pipeline step (30–36 ms at 100k), but each is built once per
dataset and mode and then cached.

### SwiftShader (no GPU)

Per-frame cost (median). CPU pipeline steps are 2–3× slower here, because the software
rasterizer competes for the same cores, so they are omitted.

|          |                            10,000 |                            50,000 |                           100,000 |
| -------- | --------------------------------: | --------------------------------: | --------------------------------: |
| idle     | 0.2 ms CPU / 10.70 ms GPU, 60 fps | 0.2 ms CPU / 22.74 ms GPU, 40 fps | 0.2 ms CPU / 40.84 ms GPU, 23 fps |
| orbit    | 0.2 ms CPU / 10.83 ms GPU, 60 fps | 0.2 ms CPU / 22.50 ms GPU, 40 fps | 0.2 ms CPU / 40.82 ms GPU, 23 fps |
| hover    |  0.4 ms CPU / 8.38 ms GPU, 60 fps | 0.3 ms CPU / 22.78 ms GPU, 38 fps | 0.3 ms CPU / 40.12 ms GPU, 23 fps |
| morph    | 0.2 ms CPU / 10.83 ms GPU, 60 fps | 0.2 ms CPU / 23.30 ms GPU, 39 fps | 0.2 ms CPU / 40.73 ms GPU, 23 fps |
| filter   | 0.1 ms CPU / 10.39 ms GPU, 60 fps | 0.2 ms CPU / 22.52 ms GPU, 41 fps | 0.2 ms CPU / 34.39 ms GPU, 26 fps |
| clusters |  0.2 ms CPU / 6.46 ms GPU, 60 fps |  0.1 ms CPU / 6.65 ms GPU, 60 fps |  0.1 ms CPU / 5.86 ms GPU, 60 fps |

Without a GPU, cost grows with the number of points drawn (≈40 ms per frame at 100k), while
clusters stay at ≈6 ms whatever the dataset size. The shader skips idle work (transition
mixes, spotlight) behind uniform branches, which saved only ≈1 ms here: the cost is
rasterizing and blending 100k sprites, not vertex math. Drawing fewer primitives is what
helps, hence the adaptive level of detail below.

### What was found and fixed

Profiled with the Chrome DevTools protocol (CPU profiles + Long Tasks API) on the dashboard at
100k records, before and after:

| Interaction at 100k                  | Before                         | After               |
| ------------------------------------ | ------------------------------ | ------------------- |
| Change a filter / step a slider      | two long tasks of 250–300 ms   | no task over 50 ms  |
| Load the 100k dataset                | long tasks of 752, 359, 269 ms | one task of ≈250 ms |
| Switch view mode / colour / clusters | no long tasks                  | no long tasks       |

- **Charts, not the 3D view, were blocking filters.** A profile showed ≈500 ms in Recharts per
  filter change, rendered twice: the urgent render re-rendered every chart because only the
  `stale` flag changed, then the deferred render did it again with new data. Charts are now
  memoized on their data and the stale fade is a CSS attribute selector, so the urgent render
  never touches Recharts. The remaining cost (≈270 ms) was the distance/price scatter: 1,500
  SVG nodes. Its dots are now drawn on one `<canvas>` inside the chart, positioned with
  Recharts' own axis scales (`useXAxisScale`), with nearest-dot hover; alpha still accumulates
  where dots overlap. Axes, grid and the table view are unchanged.
- **Dataset generation moved to a Web Worker** (≈0.8 s at 100k off the main thread; the loading
  spinner keeps animating). The worker also sends every record's timestamp as a transferred
  `Float64Array`, sparing 100k `Date.parse` calls on the main thread. What remains is the
  structured clone of 100k objects (≈120 ms) plus the first render and buffer upload; removing
  the clone would need a columnar data model, which is not worth it for a one-off load.
- **Adaptive level of detail.** In `auto` clustering, if the median of 90 consecutive frames is
  over 28 ms while every point of a ≥ 50k dataset is drawn, the view switches to clusters
  except close up, and the badge says "reduced for performance". Choosing _Off_ draws every
  point again; a new dataset starts at full quality. Verified: on SwiftShader at 100k it kicks
  in within ~2 s; on the RTX 4070 it never does.

Earlier (phase 4): synchronous `readPixels` picking blocked the main thread for 2.3 / 4.8 /
6.9 ms (10k / 50k / 100k) per pick, because it waits for the GPU queue to drain. The async
readback (PBO + fence) brought that to ≈0.2 ms regardless of point count.

## Deployment

The app is a static SPA; [vercel.json](vercel.json) configures Vercel:

- `npm run build` → `dist/`, framework preset Vite.
- Every route except `/assets/*` is rewritten to `index.html`, so deep links such as
  `/dashboard?mode=geographic` work. A missing asset stays a 404 instead of returning HTML,
  so a tab left open across a deployment gets the "page could not be loaded" screen with a
  reload button rather than a cryptic MIME-type error.
- Hashed files under `/assets/` are cached for a year (`immutable`); `index.html` is not.

To deploy: import the GitHub repository in Vercel (no settings to change), or run
`npx vercel` once to link the project and `npx vercel --prod` to publish. No environment
variables are needed — the dataset is generated in the browser.

## AI usage

Development is assisted by AI coding agents (Claude Code) working from
[PROJECT_SPEC.md](PROJECT_SPEC.md) in small, reviewed increments.
