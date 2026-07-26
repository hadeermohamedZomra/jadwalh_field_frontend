import { getAuthTenant } from './utils/cookie-helper'
import { tenantPath } from './utils/tenant-routes'

export function tenantRoutes(tenant: string) {
  return {
    home: tenantPath(tenant, '/clienthub'),
    login: tenantPath(tenant, '/clienthub/login'),
    loginVerify: tenantPath(tenant, '/clienthub/login/verify'),
    requests: tenantPath(tenant, '/clienthub/requests'),
    quotes: tenantPath(tenant, '/clienthub/quotes'),
    invoices: tenantPath(tenant, '/clienthub/invoices'),
    appointments: tenantPath(tenant, '/clienthub/appointments'),
  } as const
}

export function tenantQuoteDetailRoute(tenant: string, quoteId: string) {
  return tenantPath(tenant, `/clienthub/quotes/${quoteId}`)
}

export function tenantInvoiceDetailRoute(tenant: string, invoiceUuid: string) {
  return tenantPath(tenant, `/clienthub/invoices/${invoiceUuid}`)
}

export const routes = {
  home: '/',
  unauthorized: '/unauthorized',
} as const

export function getAuthenticatedHomePath(): string | null {
  const tenant = getAuthTenant()
  if (!tenant) return null
  return tenantPath(tenant, '/clienthub/requests')
}

export type Route = typeof routes[keyof typeof routes]
