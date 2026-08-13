import type { ReactNode } from 'react'
import { PublicFormIntlProvider } from '@/app/forms/PublicFormIntlProvider'

export default function ClientHubFormLayout({ children }: { children: ReactNode }) {
  return (
    <PublicFormIntlProvider>
      <div
        className="flex min-h-dvh w-full min-w-0 flex-col bg-[#F9FAFB]"
        style={{ minHeight: '100dvh' }}
      >
        {children}
      </div>
    </PublicFormIntlProvider>
  )
}
