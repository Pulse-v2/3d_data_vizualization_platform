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
  },
})
