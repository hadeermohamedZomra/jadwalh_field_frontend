'use client'

import type { ReactNode } from 'react'
import { registerLicense } from '@syncfusion/ej2-base'
import '@syncfusion/ej2-base/styles/material.css'
import '@syncfusion/ej2-buttons/styles/material.css'
import '@syncfusion/ej2-calendars/styles/material.css'
import '@syncfusion/ej2-dropdowns/styles/material.css'
import '@syncfusion/ej2-inputs/styles/material.css'
import '@syncfusion/ej2-inputs/styles/signature/material.css'
import '@syncfusion/ej2-inputs/styles/otp-input/tailwind.css'
import '@syncfusion/ej2-navigations/styles/material.css'
import '@syncfusion/ej2-popups/styles/material.css'
import '@syncfusion/ej2-splitbuttons/styles/material.css'
import '@syncfusion/ej2-grids/styles/material.css'
import '@syncfusion/ej2-react-popups/styles/material.css'

// Register Syncfusion license key
registerLicense('Ngo9BigBOggjHTQxAR8/V1JGaF5cXGpCf1FpRmJGdld5fUVHYVZUTXxaS00DNHVRdkdlWX1edXRUQmdZU0R+VkNWYEs=')

interface SyncfusionProviderProps {
  children: ReactNode
}

/**
 * Syncfusion UI Components Provider
 * Imports all necessary Syncfusion CSS styles and registers the license key
 */
export function SyncfusionProvider({ children }: SyncfusionProviderProps) {
  return <>{children}</>
}
