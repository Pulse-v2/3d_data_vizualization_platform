
# 3D Data Visualization Platform — Project Specification

## 1. Project Overview

Build a production-quality web application called **VizSpace** — an interactive 3D data visualization platform.

The goal is to demonstrate advanced frontend engineering skills combined with Three.js/WebGL, data visualization, performance optimization, interactive UI, and scalable application architecture.

The application should visualize large datasets as interactive 3D objects.

The user should be able to:

- load a dataset;
- explore thousands of data points in 3D;
- rotate, zoom and pan the scene;
- search and filter data;
- select individual points;
- inspect detailed information;
- change visualization modes;
- color/group data by different properties;
- switch between 3D and 2D representations;
- see statistics about the current dataset;
- interact with the visualization without noticeable performance degradation.

This must feel like a **real data analytics product**, not a Three.js experiment.

---

# 2. Main Concept

Use a fictional logistics dataset representing delivery operations.

Each record represents a delivery:

```ts
type Delivery = {
  id: string;
  customer: string;
  city: string;
  country: string;

  latitude: number;
  longitude: number;

  deliveryTime: number;
  distance: number;
  price: number;

  status: "completed" | "pending" | "cancelled";
  vehicleType: "car" | "van" | "truck";

  createdAt: string;
};
```

The visualization should transform these records into a 3D dataset.

For example:

```text
X → distance
Y → delivery time
Z → price
```

Each delivery becomes a 3D point.

This allows the user to visually identify patterns and outliers.

---

# 3. Core Technology Stack

Use:

### Frontend

- React
- TypeScript
- Vite
- Tailwind CSS
- shadcn/ui

### 3D

- Three.js
- React Three Fiber
- Drei
- WebGL
- GLSL shaders where appropriate

### State

Use:

- Zustand

Do not use Redux unless there is a clear architectural reason.

### Charts

Use:

- Recharts

for traditional 2D charts accompanying the 3D visualization.

### Data

For the initial version:

- local generated dataset
- JSON/TypeScript fixtures

Generate at least:

```text
10,000 records
```

The architecture should make it easy to replace the local dataset with a real API later.

### Testing

- Vitest
- React Testing Library
- Playwright

### Code quality

- ESLint
- Prettier
- strict TypeScript
- clean architecture
- reusable components
- meaningful naming

---

# 4. Application Layout

Create a professional analytics dashboard.

```text
┌──────────────────────────────────────────────────────┐
│ Logo       Dataset       Search        Settings       │
├──────────────┬─────────────────────────┬─────────────┤
│              │                         │             │
│   Filters    │                         │  Details    │
│              │      3D VIEW            │             │
│ Status       │                         │ Selected    │
│ Vehicle      │                         │ Delivery    │
│ Country      │                         │             │
│ Price        │                         │             │
│ Distance     │                         │             │
│              │                         │             │
├──────────────┴─────────────────────────┴─────────────┤
│ Dataset statistics / charts                          │
└──────────────────────────────────────────────────────┘
```

The layout must be responsive.

Desktop should be the primary experience.

Mobile should provide a simplified version of the visualization.

---

# 5. 3D Visualization

The 3D visualization is the core of the application.

Use React Three Fiber.

Implement:

- PerspectiveCamera
- OrbitControls
- lights
- grid
- axes
- environment/background
- responsive canvas

The scene should support:

- rotate
- pan
- zoom
- reset camera
- focus selected object

---

# 6. Data Points

Each delivery should be represented by a 3D point.

Important:

**Do NOT create 10,000 individual React/Three.js mesh components.**

Use GPU-efficient rendering.

Prefer:

```text
THREE.Points
BufferGeometry
ShaderMaterial
InstancedMesh
```

depending on the visualization mode.

The implementation should be designed for:

```text
10k → 50k → 100k+
```

points.

Avoid unnecessary React re-renders.

---

# 7. Coordinate Mapping

Create a reusable transformation system:

```ts
mapDataToPosition(dataPoint)
```

Example:

```text
X = normalized distance
Y = normalized delivery time
Z = normalized price
```

Values should be normalized into a configurable 3D space.

Create reusable utilities:

```ts
normalizeValue()
mapRange()
createScale()
```

The visualization configuration should be independent from the dataset.

Example:

```ts
type AxisConfig = {
  field: keyof Delivery;
  min?: number;
  max?: number;
};
```

---

# 8. Visualization Modes

Implement multiple visualization modes.

### Mode 1 — Scatter Plot

Each delivery = one point.

```text
X → Distance
Y → Delivery Time
Z → Price
```

### Mode 2 — Status Distribution

Group points by status.

```text
Completed
Pending
Cancelled
```

### Mode 3 — Geographic View

Use:

```text
latitude → X
longitude → Z
```

and visualize deliveries geographically.

### Mode 4 — Time Distribution

Use:

```text
X → time
Y → price
Z → distance
```

The user should be able to switch between modes without reloading the page.

---

# 9. Point Appearance

Points should support:

- dynamic size
- dynamic color
- opacity
- hover state
- selected state

Color can be mapped to:

```text
status
vehicleType
country
price
deliveryTime
```

Example configuration:

```ts
type ColorMode =
  | "status"
  | "vehicleType"
  | "country"
  | "price"
  | "deliveryTime";
```

Create a reusable color mapping system.

---

# 10. Hover Interaction

When the user hovers over a point:

Show a tooltip:

```text
Delivery #10231

Paris → Lyon

Distance:
421 km

Delivery time:
5h 42m

Price:
€184

Status:
Completed
```

The interaction must remain performant with thousands of points.

Do not attach expensive event handlers to every point.

---

# 11. Selection

Clicking a point should select it.

Selected point:

- becomes visually highlighted;
- camera can optionally focus on it;
- details panel updates.

Details panel:

```text
Delivery Details

ID
Customer
Route
Country
Distance
Delivery Time
Price
Status
Vehicle
Created At
```

Provide:

```text
Clear selection
Focus camera
```

actions.

---

# 12. Search

Implement global search.

Search by:

```text
ID
customer
city
country
```

When a result is selected:

1. select the corresponding point;
2. focus the camera;
3. open details panel.

Search should be debounced.

---

# 13. Filters

Create filter controls.

Filters:

### Status

```text
All
Completed
Pending
Cancelled
```

### Vehicle

```text
All
Car
Van
Truck
```

### Country

Multi-select.

### Price

Range slider.

### Distance

Range slider.

### Delivery time

Range slider.

Filtering should update the visualization without rebuilding the entire application unnecessarily.

---

# 14. Statistics

Add a bottom statistics section.

Display:

```text
Total Deliveries
Average Distance
Average Delivery Time
Average Price
Completion Rate
```

Use reusable metric cards.

Example:

```text
12,430
Deliveries

382 km
Avg Distance

€146
Avg Price

91.4%
Completion Rate
```

---

# 15. 2D Charts

Add traditional charts below the 3D visualization.

Implement:

### Deliveries by status

Bar chart.

### Average price by country

Bar chart.

### Deliveries over time

Line chart.

### Distance vs price

Scatter chart.

Charts should react to the currently applied filters.

This is important:

**The 3D visualization and 2D charts must use the same filtered dataset/state.**

---

# 16. Performance Architecture

Performance is one of the most important parts of this project.

Implement the following principles.

### Avoid unnecessary React renders

Use:

```text
Zustand
memoization
useMemo
useCallback
selectors
```

where appropriate.

Do not store large datasets directly in frequently changing React state.

---

### GPU rendering

Prefer:

```text
BufferGeometry
Points
InstancedMesh
ShaderMaterial
```

over thousands of independent meshes.

---

### Data processing

For expensive calculations consider:

```text
Web Workers
```

Examples:

- filtering large datasets;
- calculating statistics;
- coordinate transformations;
- clustering.

Do not introduce Web Workers unnecessarily. Use them where they provide measurable architectural value.

---

# 17. Clustering

Implement an optional clustering mode for large datasets.

When there are too many points:

```text
100,000 points
        ↓
cluster
        ↓
500 visual groups
```

Cluster size should depend on zoom level.

Clicking a cluster should zoom into that area.

This should demonstrate handling of large datasets.

---

# 18. LOD — Level of Detail

Implement a basic LOD strategy.

At different camera distances:

```text
Far:
clusters / simplified points

Medium:
individual points

Near:
detailed visualization
```

The goal is to demonstrate that the visualization is designed for scale.

---

# 19. WebGL / Shader Layer

Create at least one custom shader-based feature.

For example:

- animated point glow;
- dynamic point size;
- selection highlight;
- density visualization.

Use GLSL.

Keep shader code isolated:

```text
src/features/visualization/shaders/
```

Example structure:

```text
pointVertex.glsl
pointFragment.glsl
```

Do not over-engineer shaders.

---

# 20. Camera Controls

Implement:

### Reset View

Return to default camera position.

### Fit Data

Automatically calculate camera position based on dataset bounds.

### Focus Selected

Move camera toward selected point.

### Preset Views

```text
Perspective
Top
Front
Side
```

---

# 21. Dataset Management

Create a dataset selector.

Example:

```text
Dataset

Logistics
Sales
Users
```

Initially only Logistics needs to contain real data.

The architecture should allow additional datasets later.

Create:

```ts
DatasetAdapter
```

or equivalent abstraction.

The visualization should not depend directly on the Logistics model.

---

# 22. Data Architecture

Create clear separation:

```text
Data Layer
    ↓
Domain Models
    ↓
Filtering / Transformation
    ↓
Visualization State
    ↓
Three.js Renderer
```

Do not mix API/data processing logic directly into Three.js components.

Example:

```text
src/
  app/
  components/
  features/
    visualization/
    filters/
    search/
    analytics/
  data/
  domain/
  services/
  store/
  shaders/
  workers/
  utils/
```

---

# 23. TypeScript

Use strict TypeScript.

Avoid:

```ts
any
```

unless absolutely necessary.

Create strong types for:

```ts
Delivery
Dataset
FilterState
VisualizationConfig
AxisConfig
ColorMode
VisualizationMode
SelectedDataPoint
Statistics
```

---

# 24. State Architecture

Use Zustand.

Separate state into logical stores or slices:

```text
dataset state
filter state
visualization state
selection state
UI state
```

Do not create one giant global store.

Important:

Large immutable datasets should not cause unnecessary updates throughout the application.

Use selectors carefully.

---

# 25. URL State

Persist useful configuration in the URL.

For example:

```text
/dashboard
  ?mode=scatter
  &color=status
  &vehicle=truck
```

This allows users to share a specific visualization state.

---

# 26. Persistence

Add local persistence for:

- selected visualization mode;
- color mode;
- filters;
- camera preferences.

Use localStorage.

Do not persist the entire dataset.

---

# 27. Accessibility

The UI outside the 3D canvas should follow accessibility standards.

Implement:

- keyboard navigation;
- visible focus states;
- accessible buttons;
- accessible form controls;
- semantic HTML;
- appropriate ARIA labels.

The 3D visualization should have a fallback summary for users who cannot interact with WebGL.

---

# 28. Error Handling

Implement proper states:

```text
Loading
Empty
Error
Success
```

Examples:

```text
Unable to load dataset.
Retry
```

and:

```text
No deliveries match the selected filters.
Clear filters
```

---

# 29. Testing

### Unit tests

Use Vitest.

Test:

```text
data normalization
coordinate mapping
filter logic
statistics calculations
color mapping
```

### Component tests

Test:

```text
filters
search
details panel
statistics cards
```

### E2E

Use Playwright.

Test the main flow:

```text
Open application
↓
Load dataset
↓
Apply filter
↓
Select point
↓
View details
↓
Change visualization mode
↓
Reset filters
```

---

# 30. Performance Testing

Add a development-only performance panel.

Track:

```text
FPS
Draw calls
Rendered points
Filtered records
Memory where practical
```

The application should remain usable with:

```text
10,000 points
50,000 points
100,000 points
```

Do not claim a specific FPS unless it is actually measured.

Create a benchmark page for testing different dataset sizes.

---

# 31. Demo Data Generator

Create a deterministic data generator.

Example:

```ts
generateDeliveries(count, seed)
```

The same seed must produce the same dataset.

Support:

```text
1,000
10,000
50,000
100,000
```

records.

Add a development control:

```text
Dataset size:
[10k] [50k] [100k]
```

---

# 32. Visual Design

The UI should look like a modern analytics product.

Style direction:

- dark-first interface;
- subtle borders;
- clean typography;
- compact controls;
- professional dashboard;
- minimal gradients;
- restrained use of colors;
- high information density.

Do not make it look like a gaming website.

The 3D visualization should be the visual focus.

---

# 33. Responsive Behavior

Desktop:

```text
3-column dashboard
```

Tablet:

```text
2-column layout
```

Mobile:

```text
stacked layout
```

On mobile:

- simplify controls;
- reduce visualization complexity;
- prioritize selected object details;
- preserve basic 3D interaction.

---

# 34. Documentation

Create a strong README.

README must explain:

### Project

What problem it solves.

### Features

List major functionality.

### Architecture

Explain:

```text
React
Three.js
WebGL
Zustand
Data processing
Web Workers
```

### Performance

Explain how large datasets are rendered efficiently.

### Visualization architecture

Explain:

```text
data → transformation → GPU rendering
```

### AI usage

If AI coding agents were used during development, document how they were used without claiming they autonomously built the project.

### Running locally

```bash
npm install
npm run dev
```

### Testing

```bash
npm run test
npm run test:e2e
```

---

# 35. Portfolio Requirements

The project should be portfolio-ready.

Add:

### Landing / intro

Short explanation:

> Explore complex logistics datasets through interactive 3D visualization.

### Demo

Interactive dashboard.

### Technical highlights

Show:

```text
WebGL
Three.js
React
TypeScript
GPU rendering
Large datasets
Web Workers
Data visualization
Performance optimization
```

### Architecture section

Include an architecture diagram.

### Performance section

Show benchmark results from the actual implementation.

Do not use fabricated metrics.

---

# 36. Development Phases

Build the project incrementally.

## Phase 1 — Foundation

Implement:

- Vite
- React
- TypeScript
- Tailwind
- shadcn
- routing
- basic layout
- Git setup
- ESLint
- Prettier

At the end:

```text
Application shell works.
```

---

## Phase 2 — Dataset

Implement:

- Delivery model
- deterministic generator
- 10k dataset
- data service
- TypeScript types

At the end:

```text
Dataset loads successfully.
```

---

## Phase 3 — Three.js

Implement:

- Canvas
- camera
- controls
- grid
- axes
- basic points

Start with:

```text
1,000 points
```

Then move to:

```text
10,000
```

---

## Phase 4 — GPU Rendering

Replace inefficient rendering with:

```text
BufferGeometry / THREE.Points
```

Implement:

- efficient point rendering;
- point size;
- colors;
- hover;
- selection.

Benchmark the result.

---

## Phase 5 — Interaction

Implement:

- hover tooltip;
- point selection;
- details panel;
- camera focus;
- reset camera.

---

## Phase 6 — Filters

Implement:

- status;
- vehicle;
- country;
- price;
- distance;
- delivery time.

Connect filters to:

```text
3D visualization
+
statistics
+
2D charts
```

---

## Phase 7 — Analytics

Implement:

- metric cards;
- Recharts;
- synchronized filtering;
- statistics calculations.

---

## Phase 8 — Advanced Visualization

Implement:

- visualization modes;
- color modes;
- clustering;
- LOD;
- geographic visualization;
- time visualization.

---

## Phase 9 — WebGL / Shader

Implement:

- custom vertex shader;
- custom fragment shader;
- point animation;
- selection effects.

---

## Phase 10 — Performance

Test:

```text
10k
50k
100k
```

Implement optimization where necessary.

Add benchmark page.

---

## Phase 11 — Testing

Implement:

- unit tests;
- component tests;
- Playwright;
- critical user flows.

---

## Phase 12 — Polish

Implement:

- responsive design;
- accessibility;
- loading states;
- empty states;
- error handling;
- animations;
- keyboard support;
- URL state.

---

## Phase 13 — Portfolio

Create:

- README;
- screenshots;
- architecture diagram;
- performance documentation;
- deployment.

Deploy to:

```text
Vercel
```

---

# 37. Important Engineering Rules

Follow these rules throughout development.

### Do not over-engineer.

Prefer simple solutions until complexity is justified.

### Do not create unnecessary abstractions.

Every abstraction should have a clear reason.

### Do not use fake performance metrics.

Only report measured results.

### Do not use `any`.

Keep TypeScript strict.

### Do not put business logic into Three.js components.

Separate data processing from rendering.

### Do not create thousands of React components for visualization points.

Use GPU-oriented rendering.

### Do not sacrifice UX for technical complexity.

The product should remain intuitive.

### Do not implement every feature at once.

Complete each phase and verify it before moving forward.

---

# 38. Claude Code Workflow

Work in small, verifiable increments.

Before implementing a phase:

1. inspect the existing code;
2. explain the implementation plan;
3. implement the smallest reasonable version;
4. run TypeScript checks;
5. run lint;
6. run relevant tests;
7. fix errors;
8. summarize what changed;
9. move to the next phase.

Never rewrite large parts of the project unnecessarily.

Before introducing a new dependency, explain why it is needed and whether the existing stack can solve the problem.

When implementing Three.js functionality, prioritize rendering performance and avoid unnecessary React lifecycle work.

---

# 39. Definition of Done

The project is complete when:

- the application is deployed;
- 10k+ points render interactively;
- filters work;
- search works;
- selection works;
- details panel works;
- multiple visualization modes work;
- 2D charts synchronize with filters;
- clustering/LOD works for large datasets;
- custom WebGL shader is implemented;
- tests cover important logic;
- Playwright covers the main user flow;
- README explains architecture;
- performance is benchmarked;
- UI is responsive;
- code is clean and strongly typed.

Most importantly, the final result should demonstrate that the developer understands **both high-level frontend architecture and low-level WebGL rendering**, rather than simply knowing how to display a Three.js scene.

