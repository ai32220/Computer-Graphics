import { defineConfig } from 'vite'

export default defineConfig({
  // Relative paths, so the production build works from any folder or host.
  base: './',
  build: { chunkSizeWarningLimit: 1200 },
})
