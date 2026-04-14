// Syncfusion license is loaded from index.html (syncfusion-license.ts) before this script
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from 'react-router-dom'
import './index.css'
import { router } from './routes'
import { Providers } from './providers'
import { registerLicense } from "@syncfusion/ej2-base";
import { ViewportHeightSync } from './components/ViewportHeightSync';
import { queryClient } from '@/lib/query-client'


const storedLang = typeof window !== 'undefined' ? localStorage.getItem('lang') : null
if (typeof document !== 'undefined' && storedLang) {
  const dir = storedLang === 'ar' ? 'rtl' : 'ltr'
  document.documentElement.dir = dir
  document.documentElement.lang = storedLang
  document.body.dir = dir
}

registerLicense(
  "Ngo9BigBOggjGyl/VkR+XU9Ff1RDX3xKf0x/TGpQb19xflBPallYVBYiSV9jS3hTdEdmWXZfcnZcR2lfUE91XQ==",
);


createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <Providers>
        <ViewportHeightSync />
        <RouterProvider router={router} />
      </Providers>
    </QueryClientProvider>
  </StrictMode>,
)
