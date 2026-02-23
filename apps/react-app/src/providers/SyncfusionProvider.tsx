import type { ReactNode } from 'react'
import { registerLicense } from '@syncfusion/ej2-base'
import '@syncfusion/ej2-base/styles/tailwind.css'
import '@syncfusion/ej2-buttons/styles/tailwind.css'
import '@syncfusion/ej2-calendars/styles/tailwind.css'
import '@syncfusion/ej2-dropdowns/styles/tailwind.css'
import '@syncfusion/ej2-inputs/styles/tailwind.css'
import '@syncfusion/ej2-inputs/styles/otp-input/tailwind.css'
import '@syncfusion/ej2-navigations/styles/tailwind.css'
import '@syncfusion/ej2-popups/styles/tailwind.css'
import '@syncfusion/ej2-splitbuttons/styles/tailwind.css'
import '@syncfusion/ej2-grids/styles/tailwind.css'
import '@syncfusion/ej2-react-popups/styles/tailwind.css'

// Register Syncfusion license key
registerLicense('Ngo9BigBOggjHTQxAR8/V1JGaF5cXGpCf1FpRmJGdld5fUVHYVZUTXxaS00DNHVRdkdlWX1cc3RTRGVdVkxzX0dWYEs=')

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
