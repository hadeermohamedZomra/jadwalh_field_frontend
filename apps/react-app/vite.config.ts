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
    dedupe: [
      'react',
      'react-dom',
      'react/jsx-runtime',
      'react/jsx-dev-runtime',
      'react-dom/client',
      'react-router',
      'react-router-dom',
      '@tanstack/react-query',
      '@tanstack/query-core',
    ],
  },
  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      'react/jsx-runtime',
      'react/jsx-dev-runtime',
      'react-dom/client',
    ],
  },
  server: {
    port: parseInt(process.env.VITE_DEV_PORT || '3000', 10),
    host: process.env.VITE_DEV_HOST || 'localhost',
    // Strong no-cache in dev so normal refresh picks up HMR/edits without Ctrl+Shift+R
    headers: {
      'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
      Pragma: 'no-cache',
      Expires: '0',
    },
  },
  // `vite preview` serves the production build; without this, browsers often cache module graph like dev.
  preview: {
    port: parseInt(process.env.VITE_PREVIEW_PORT || '4173', 10),
    headers: {
      'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
      Pragma: 'no-cache',
      Expires: '0',
    },
  },
})
