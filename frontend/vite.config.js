import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

function offlineShell() {
  return {
    name: 'frostguard-offline',
    apply: 'build',
    generateBundle(_, bundle) {
      const files = [
        ...new Set([
          '/index.html',
          '/manifest.webmanifest',
          '/icon-192.png',
          '/icon-512.png',
          ...Object.keys(bundle).map((path) => '/' + path),
        ]),
      ]
      const worker = readFileSync(new URL('./sw.js', import.meta.url), 'utf8')
      const hash = createHash('sha256').update(worker + JSON.stringify(files))
      for (const asset of Object.values(bundle)) {
        hash.update(asset.type === 'asset' ? asset.source : asset.code)
      }
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source:
          'self.FROSTGUARD_VERSION=' +
          JSON.stringify(hash.digest('hex').slice(0, 16)) +
          ';\n' +
          'self.FROSTGUARD_FILES=' +
          JSON.stringify(files) +
          ';\n' +
          worker,
      })
    },
  }
}

// The app calls /api on its own origin; in development and preview Vite forwards
// those calls to the backend. Set FROSTGUARD_API to use another backend address.
const api = {
  '/api': {
    target: process.env.FROSTGUARD_API || 'http://localhost:8080',
    configure: (proxy) => {
      proxy.on('proxyReq', (proxyReq) => {
        proxyReq.removeHeader('origin')
      })
    },
  },
}
export default defineConfig({
  base: '/',
  plugins: [react(), tailwindcss(), offlineShell()],
  server: { proxy: api, allowedHosts: ['.ngrok-free.app'] },
  preview: { proxy: api, allowedHosts: ['.ngrok-free.app'] },
})
