import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue(), vueDevTools()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    // Браузер ходить на той самий origin (/api), тож cookie-сесія працює без CORS.
    proxy: {
      '/api': { target: process.env.API_URL ?? 'http://localhost:3100', changeOrigin: false },
    },
  },
  build: {
    rollupOptions: {
      output: {
        // chart.js — найважча залежність, окремий чанк кешується довше за код застосунку.
        manualChunks: (id) => (id.includes('chart.js') || id.includes('vue-chartjs') ? 'charts' : undefined),
      },
    },
  },
})
