import { Suspense } from 'react'
import { InvoicesPage } from '@/app/modules/invoices/InvoicesPage'

export default function InvoicesRoute() {
  return (
    <Suspense fallback={<div className="p-4 text-gray-500">Loading...</div>}>
      <InvoicesPage />
    </Suspense>
  )
}
