import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import svgr from 'vite-plugin-svgr'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), svgr(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: parseInt(process.env.VITE_DEV_PORT || '3000', 10),
    host: process.env.VITE_DEV_HOST || 'localhost',
    // Avoid stale dev responses when the browser caches localhost (use with DevTools "Disable cache" if needed)
    headers: {
      'Cache-Control': 'no-store',
    },
  },
})
