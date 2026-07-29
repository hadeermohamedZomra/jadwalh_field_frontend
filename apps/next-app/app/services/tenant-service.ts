import { useQuery } from '@tanstack/react-query'
import instance from '../lib/axios-instance'

export interface ClientHubTenant {
  name: string
}

function getApiBase(): string {
  const base = process.env.NEXT_PUBLIC_API_URL ?? ''
  return base.replace(/\/$/, '')
}

function unwrapPayload(body: unknown): unknown {
  if (
    body != null &&
    typeof body === 'object' &&
    'data' in (body as Record<string, unknown>)
  ) {
    return (body as Record<string, unknown>).data
  }
  return body
}

function mapTenant(payload: unknown): ClientHubTenant {
  const raw = (payload ?? {}) as Record<string, unknown>
  const name =
    (typeof raw.name === 'string' && raw.name.trim()) ||
    (typeof raw.company_name === 'string' && raw.company_name.trim()) ||
    ''
  return { name }
}

export function clientHubTenantQueryKey(tenant: string) {
  return ['client-hub', 'company', tenant] as const
}

export async function fetchClientHubTenant(
  tenant: string
): Promise<ClientHubTenant> {
  const url = `${getApiBase()}/${tenant}/client-hub/company`
  const { data: body } = await instance.get<unknown>(url, {
    skipGlobalErrorToast: true,
  })
  return mapTenant(unwrapPayload(body))
}

export function useClientHubTenant(tenant: string) {
  return useQuery({
    queryKey: clientHubTenantQueryKey(tenant),
    queryFn: () => fetchClientHubTenant(tenant),
    enabled: !!tenant,
  })
}
