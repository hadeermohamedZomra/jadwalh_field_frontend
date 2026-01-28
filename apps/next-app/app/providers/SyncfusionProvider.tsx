'use client'

import type { ReactNode } from 'react'
import '@syncfusion/ej2-base/styles/material.css'
import '@syncfusion/ej2-buttons/styles/material.css'
import '@syncfusion/ej2-calendars/styles/material.css'
import '@syncfusion/ej2-dropdowns/styles/material.css'
import '@syncfusion/ej2-inputs/styles/material.css'
import '@syncfusion/ej2-navigations/styles/material.css'
import '@syncfusion/ej2-popups/styles/material.css'
import '@syncfusion/ej2-splitbuttons/styles/material.css'
import '@syncfusion/ej2-grids/styles/material.css'
import '@syncfusion/ej2-react-popups/styles/material.css'

interface SyncfusionProviderProps {
  children: ReactNode
}

/**
 * Syncfusion UI Components Provider
 * Imports all necessary Syncfusion CSS styles
 */
export function SyncfusionProvider({ children }: SyncfusionProviderProps) {
  return <>{children}</>
}
