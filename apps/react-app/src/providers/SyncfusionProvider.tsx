import type { ReactNode } from 'react'
// License is registered in main.tsx before any Syncfusion components load
import '@syncfusion/ej2-base/styles/tailwind.css'
import '@syncfusion/ej2-buttons/styles/tailwind.css'
import '@syncfusion/ej2-calendars/styles/tailwind.css'
import '@syncfusion/ej2-dropdowns/styles/tailwind.css'
import '@syncfusion/ej2-inputs/styles/tailwind.css'
import '@syncfusion/ej2-inputs/styles/otp-input/tailwind.css'
import '@syncfusion/ej2-navigations/styles/tailwind.css'
import '@syncfusion/ej2-notifications/styles/tailwind.css'
import '@syncfusion/ej2-popups/styles/tailwind.css'
import '@syncfusion/ej2-splitbuttons/styles/tailwind.css'
import '@syncfusion/ej2-grids/styles/tailwind.css'
import '@syncfusion/ej2-react-popups/styles/tailwind.css'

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
