import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { aiStudio } from './server/aiStudio.ts'
import { googlePlaces } from './server/googlePlaces.ts'
import { openStreetMap } from './server/openStreetMap.ts'

const root = import.meta.dirname
// Carrega VITE_* do .env na raiz do monorepo
const envDir = path.resolve(root, '../..')

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, envDir, '')

  return {
    envDir,
    plugins: [
      react(),
      tailwindcss(),
      openStreetMap(),
      googlePlaces(env.GOOGLE_PLACES_API_KEY),
      aiStudio({ apiKey: env.GEMINI_API_KEY, model: env.GEMINI_MODEL, repoRoot: envDir }),
    ],
    resolve: {
      alias: {
        '@': path.resolve(root, './src'),
        '@agencyos/shared': path.resolve(root, '../../packages/shared/src'),
        '@agencyos/db': path.resolve(root, '../../packages/db/src'),
      },
    },
  }
})
