import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig(({ mode }) => ({
  // Bei einem Projekt unter https://<nutzer>.github.io/<repo>/ den Repository-Namen setzen.
  base: mode === 'production' ? (process.env.GITHUB_PAGES_BASE ?? '/') : '/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Untis Pro',
        short_name: 'Untis Pro',
        description: 'Lokaler, manuell geprüfter Schulplan',
        theme_color: '#f5f2fb',
        background_color: '#f5f2fb',
        display: 'standalone',
        icons: [
          { src: 'untus-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'untus-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' }
        ]
      },
      workbox: { globPatterns: ['**/*.{js,mjs,css,html,svg,png,ico,gz}'], maximumFileSizeToCacheInBytes: 5000000 }
    })
  ]
}))
