import { AppShell } from '../components/AppShell'
import type { ReactNode } from 'react'

export default function ClientHubLayout({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>
}