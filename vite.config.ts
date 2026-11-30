import { defineConfig } from 'vite'
import tailwind from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
export default defineConfig({
  base: './',
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.replace(/\\/g, '/').includes('/node_modules/dexie/')) return 'indexeddb'
        },
      },
      onwarn(warning, warn) {
        // Framer Motion marks its React modules as client-side for server frameworks.
        if (warning.code === 'MODULE_LEVEL_DIRECTIVE' &&
            warning.id?.replace(/\\/g, '/').includes('/node_modules/framer-motion/') &&
            warning.message.includes('"use client"')) return
        warn(warning)
      },
    },
  },
  plugins: [tailwind(), VitePWA({
    registerType: 'autoUpdate',
    workbox: { dontCacheBustURLsMatching: /-[A-Za-z0-9_-]{8}\.(?:js|css)$/ },
    includeAssets: ['logo.svg', 'icon-192.png', 'icon-512.png', 'maskable.png'],
    manifest: {
      name: 'Udhaar Khata', short_name: 'Udhaar', lang: 'en',
      description: 'Offline credit ledger for kirana stores',
      start_url: './', scope: './', display: 'standalone', orientation: 'portrait',
      theme_color: '#164d42', background_color: '#f5f7f3',
      icons: [
        { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
        { src: 'maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    },
  })],
})



