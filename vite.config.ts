import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// Repo name = URL path on GitHub Pages. Override with FORGE_BASE
// (e.g. FORGE_BASE=/other-repo/ npm run build) if the repo is renamed.
const base = process.env.FORGE_BASE ?? '/Hypertrophy-App-New/'

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'FORGE',
        short_name: 'FORGE',
        description: 'Hypertrophy training with double progression.',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#09090e',
        theme_color: '#09090e',
        start_url: base,
        scope: base,
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
