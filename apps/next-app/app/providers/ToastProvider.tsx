'use client'

import type { ReactNode } from 'react'
import { ToastContainer, cssTransition } from 'react-toastify'
/* Toast CSS loaded from globals.css (ReactToastify + overrides) for stable order */

/* Exit = same animation as enter, reversed (slide up in, slide down out) */
const toastSlideTransition = cssTransition({
  enter: 'toast-slide-in',
  exit: 'toast-slide-out',
  appendPosition: true,
  collapseDuration: 0,
})

interface ToastProviderProps {
  children: ReactNode
}

export function ToastProvider({ children }: ToastProviderProps) {
  return (
    <>
      {children}
      <ToastContainer
        position="bottom-center"
        transition={toastSlideTransition}
        autoClose={4500}
        hideProgressBar
        newestOnTop={false}
        closeOnClick={false}
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="dark"
        closeButton
      />
    </>
  )
}
