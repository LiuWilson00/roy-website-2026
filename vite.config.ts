/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    // 3D chunk（three＋R3F）本來就大，是 lazy 載入的；預算見 DESIGN.md §9.4
    chunkSizeWarningLimit: 1100,
    rollupOptions: {
      output: {
        // 作品摘要只給 works／belt（延後載入的區域）與 case study 用：獨立一包，不要被併回入口 chunk
        manualChunks: (id) => (/src\/content\/(catalog\.ts|generated\/summary\.json)/.test(id) ? 'catalog' : undefined),
      },
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
