import { useEffect, useRef, type ReactNode } from 'react'
import { ToastComponent } from '@syncfusion/ej2-react-notifications'
import type { ToastModel } from '@syncfusion/ej2-notifications'
import { registerToastHandler, type AppToastPayload } from '@/lib/toast'
import './toastProvider.css'

interface ToastProviderProps {
  children: ReactNode
}

export function ToastProvider({ children }: ToastProviderProps) {
  const toastRef = useRef<ToastComponent | null>(null)

  useEffect(() => {
    return registerToastHandler((payload: AppToastPayload) => {
      const toastModel: ToastModel = {
        content: payload.message,
        cssClass: `app-toast app-toast--${payload.variant}`,
        icon: payload.variant === 'success' ? 'e-icons e-check' : 'e-icons e-warning',
        showCloseButton: true,
      }

      toastRef.current?.show(toastModel)
    })
  }, [])

  return (
    <>
      {children}
      <ToastComponent
        ref={(instance) => {
          toastRef.current = instance
        }}
        position={{ X: 'Center', Y: 'Bottom' }}
        newestOnTop
        showCloseButton
        timeOut={4500}
        animation={{ show: { effect: 'FadeIn' }, hide: { effect: 'FadeOut' } }}
        cssClass="app-toast-container"
      />
    </>
  )
}
