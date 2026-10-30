import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The client imports the server's pure game engine (types, board geometry)
// and API response types rather than keeping a second copy of the rules.
const serverSrc = path.resolve(import.meta.dirname, '../server/src')

export default defineConfig({
  plugins: [tailwindcss(), react()],
  resolve: {
    alias: { '@server': serverSrc },
  },
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': { target: 'http://localhost:8787', changeOrigin: true },
    },
  },
})
