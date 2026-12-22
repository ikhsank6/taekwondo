import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Relative asset paths: the game is served from a subfolder on GitHub Pages.
  base: './',
  // Three.js alone is past the default 500 kB warning; the whole game stays far under the 12 MB budget.
  build: { chunkSizeWarningLimit: 800 },
  plugins: [vue()],
  test: { environment: 'node' },
})
