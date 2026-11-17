# VizSpace

Explore complex logistics datasets through interactive 3D visualization.

VizSpace renders thousands of fictional delivery records as a GPU-drawn 3D point cloud —
distance, delivery time and price on three axes — inside an analytics dashboard.

> **Status:** early development. Phases 1–3 of [PROJECT_SPEC.md](PROJECT_SPEC.md) are in place
> (foundation, deterministic dataset, basic 3D scene). Filters, search, selection, charts and the
> rest are not implemented yet — see the roadmap below.

## Running locally

Requires Node.js 22+.

```bash
npm install
npm run dev          # http://localhost:5173
```

| Script              | What it does                                      |
| ------------------- | ------------------------------------------------- |
| `npm run build`     | Type-check and build for production               |
| `npm run typecheck` | `tsc -b` (strict mode)                            |
| `npm run lint`      | ESLint                                            |
| `npm run format`    | Prettier (with Tailwind class sorting)            |
| `npm run test`      | Vitest unit + component tests                     |
| `npm run test:e2e`  | Playwright (builds, serves on :4173, runs `e2e/`) |

First-time e2e setup: `npx playwright install chromium`.

## Stack

React 19 · TypeScript (strict) · Vite · Tailwind CSS v4 · shadcn/ui (Radix) · React Router ·
Three.js · React Three Fiber · Drei · Zustand · Recharts · Vitest · Testing Library · Playwright

TypeScript is pinned to `~6.0` because `typescript-eslint` does not support TypeScript 7 yet.

## Architecture

```text
src/
  app/                 router + providers
  pages/               route components (landing, dashboard, 404)
  components/
    layout/            header, panels, logo
    ui/                shadcn/ui primitives (generated)
  domain/              types: Delivery, Dataset, DatasetAdapter, field metadata
  data/                deterministic demo-data generator + reference cities
  services/            dataset adapters (swap generated data for an API here)
  store/               Zustand stores
  features/
    dashboard/         dashboard-specific widgets
    visualization/
      lib/             data → typed arrays (positions, colors), axes, scales
      components/      R3F canvas, point cloud, axes — no business logic
  utils/               scales, seeded random, formatting
```

Data flows one way:

```text
DatasetAdapter.load()  →  datasetStore (immutable records)
                       →  buildPositions / buildColors  (Float32Array, memoized)
                       →  <PointCloud>  (one THREE.Points, one draw call)
```

- **One draw call for all points.** Records are mapped into flat `Float32Array` buffers and
  rendered by a single `THREE.Points` with a `BufferGeometry` — no per-point React components.
- **Renderer knows nothing about deliveries.** `PointCloud` takes typed arrays only; the mapping
  lives in `features/visualization/lib` and is unit-tested.
- **three.js is code-split.** The canvas chunk is lazy-loaded only on the dashboard, so the landing
  page does not download it.
- **Deterministic data.** `generateDeliveries(count, seed)` uses a seeded PRNG (Mulberry32) and a
  fixed reference date, so the same seed always yields the same dataset.
- **Log scales.** Distance, time and price are long-tailed; scatter axes use `log10(1 + v)` so the
  bulk of the data is not squashed into one corner.

## Roadmap

Following the phases in [PROJECT_SPEC.md](PROJECT_SPEC.md):

- [x] 1 — Foundation (Vite, React, TS, Tailwind, shadcn, routing, ESLint, Prettier)
- [x] 2 — Dataset (model, deterministic generator, data service, store)
- [x] 3 — Three.js scene (canvas, camera, orbit controls, grid, axes, points)
- [ ] 4 — GPU rendering: hover, selection, benchmark
- [ ] 5 — Interaction: tooltip, details panel, camera focus/reset
- [ ] 6 — Filters
- [ ] 7 — Analytics: metric cards, charts
- [ ] 8 — Visualization modes, color modes, clustering, LOD
- [ ] 9 — Custom shaders
- [ ] 10 — Performance + benchmark page
- [ ] 11 — Testing
- [ ] 12 — Polish: responsive, a11y, URL state
- [ ] 13 — Portfolio + deployment

## Performance

No benchmark numbers yet — they will be added from real measurements in phase 10.

## AI usage

Development is assisted by AI coding agents (Claude Code) working from
[PROJECT_SPEC.md](PROJECT_SPEC.md) in small, reviewed increments.
