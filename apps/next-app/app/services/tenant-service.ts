import { useQuery } from '@tanstack/react-query'
import instance from '../lib/axios-instance'

export interface ClientHubTenant {
  name: string
}

function getApiBase(): string {
  const base = process.env.NEXT_PUBLIC_API_URL ?? ''
  return base.replace(/\/$/, '')
}

export function clientHubTenantQueryKey(tenant: string) {
  return ['client-hub', 'tenant', tenant] as const
}

export async function fetchClientHubTenant(
  tenant: string
): Promise<ClientHubTenant> {
  const url = `${getApiBase()}/${tenant}/client-hub/tenant`
  const { data } = await instance.get<ClientHubTenant>(url, {
    skipGlobalErrorToast: true,
  })
  return data
}

export function useClientHubTenant(tenant: string) {
  return useQuery({
    queryKey: clientHubTenantQueryKey(tenant),
    queryFn: () => fetchClientHubTenant(tenant),
    enabled: !!tenant,
  })
}
