'use client'

import { useParams } from 'next/navigation'
import type { ReactNode } from 'react'
import { ProtectedRoute } from '@/app/components/ProtectedRoute'

/** Bare layout for full-screen PDF viewing — no AppShell header/sidebar. */
export default function PdfViewerLayout({ children }: { children: ReactNode }) {
  const params = useParams()
  const tenant = params.tenant as string

  return <ProtectedRoute tenant={tenant}>{children}</ProtectedRoute>
}
