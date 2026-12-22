import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Relative asset paths: the game is served from a subfolder on GitHub Pages.
  base: './',
  plugins: [vue()],
  test: { environment: 'node' },
})
