// Syncfusion license is loaded from index.html (syncfusion-license.ts) before this script
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router-dom'
import './index.css'
import { router } from './routes'
import { Providers } from './providers'

const storedLang = typeof window !== 'undefined' ? localStorage.getItem('lang') : null
if (typeof document !== 'undefined' && storedLang) {
  const dir = storedLang === 'ar' ? 'rtl' : 'ltr'
  document.documentElement.dir = dir
  document.documentElement.lang = storedLang
  document.body.dir = dir
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Providers>
      <RouterProvider router={router} />
    </Providers>
  </StrictMode>,
)
