/// <reference types="vitest/config" />
import { realpathSync } from 'node:fs'
import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// On Windows the workspace may be opened as `c:\…` while node_modules resolve to `C:\…`.
// Vite/Rolldown then treat the same file as two modules (e.g. two copies of React →
// "Invalid hook call"). `realpathSync.native` returns the canonical casing.
const root = realpathSync.native(import.meta.dirname)

// https://vite.dev/config/
export default defineConfig({
  root,
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': path.join(root, 'src') },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: [path.join(root, 'src/test/setup.ts')],
    include: ['src/**/*.test.{ts,tsx}'],
    css: false,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        '**/*.test.{ts,tsx}',
        'src/test/**',
        'src/main.tsx',
        'src/vite-env.d.ts',
        // Generated shadcn/ui primitives.
        'src/components/ui/**',
        // Runs inside a Web Worker; its client and fallback are unit-tested.
        'src/data/generateDeliveries.worker.ts',
        // Need a real WebGL context (jsdom has none): covered by the Playwright suite, which
        // renders, hovers, picks, animates and clusters in Chromium. Their pure logic lives
        // in `lib/` (layouts, colours, clustering, LOD, transitions, materials) and is
        // unit-tested there.
        'src/features/visualization/components/{VisualizationCanvas,PointCloud,PointHighlight,ClusterCloud,SceneAxes,TextSprite,CameraController,LodController,ScreenAnchor,RenderStatsProbe}.tsx',
        'src/features/visualization/hooks/{usePointPicking,useSharedPointUniforms}.ts',
        'src/features/benchmark/components/**',
        'src/features/analytics/components/CanvasDots.tsx',
      ],
      thresholds: { lines: 90, statements: 90, functions: 90, branches: 80 },
    },
  },
})
