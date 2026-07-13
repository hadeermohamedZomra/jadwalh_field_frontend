import type { ReactNode } from 'react'
import { ClientHubAuthLayout } from '@/app/components/ClientHubAuthLayout'

export default function LoginLayout({ children }: { children: ReactNode }) {
  return <ClientHubAuthLayout>{children}</ClientHubAuthLayout>
}
