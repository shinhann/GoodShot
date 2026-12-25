import { defineConfig } from 'vite';

export default defineConfig({
  // Use relative base so GitHub Pages subpath and Chrome Extension both resolve assets cleanly
  base: './',
  build: {
    outDir: 'dist',
    emptyOutDir: true
  }
});
