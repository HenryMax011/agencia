import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const root = import.meta.dirname

export default defineConfig({
  // Carrega VITE_* do .env na raiz do monorepo
  envDir: path.resolve(root, '../..'),
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(root, './src'),
      '@agencyos/shared': path.resolve(root, '../../packages/shared/src'),
      '@agencyos/db': path.resolve(root, '../../packages/db/src'),
    },
  },
  server: {
    proxy: {
      '/api/overpass': {
        target: 'https://overpass-api.de',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/api\/overpass/, '/api/interpreter'),
      },
      '/api/overpass-alt': {
        target: 'https://overpass.kumi.systems',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/api\/overpass-alt/, '/api/interpreter'),
      },
      '/api/nominatim': {
        target: 'https://nominatim.openstreetmap.org',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/api\/nominatim/, '/search'),
        headers: {
          'User-Agent': 'AgencyOS/0.1 (internal prospecting)',
        },
      },
    },
  },
})


