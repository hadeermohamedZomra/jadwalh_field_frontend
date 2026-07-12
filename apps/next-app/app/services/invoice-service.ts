'use client'

import { useQuery } from '@tanstack/react-query'
import instance from '@/app/lib/axios-instance'
import { getAuthTenant } from '@jadwalh-field/utils'
import type { Invoice } from '../modules/invoices/types'

export interface GetInvoicesParams {
  search?: string
  status?: string
}

function getAuthApiBase(): string {
  const base =
    (typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_API_URL) ||
    (typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_BASE_URL) ||
    ''
  return base.replace(/\/$/, '')
}

async function fetchInvoices(
  params?: GetInvoicesParams,
): Promise<Invoice[]> {
  const tenant = getAuthTenant()
  const url = `${getAuthApiBase()}/${tenant ?? 'system'}/member/invoices`

  const queryParams = new URLSearchParams()
  if (params?.search) queryParams.set('search', params.search)
  if (params?.status) queryParams.set('status', params.status)

  const { data: body } = await instance.get<unknown>(
    `${url}?${queryParams.toString()}`,
  )

  const rows: Invoice[] = Array.isArray(body)
    ? (body as Invoice[])
    : (body as Record<string, unknown>)?.data
      ? Array.isArray((body as Record<string, unknown>).data)
        ? ((body as Record<string, unknown>).data as Invoice[])
        : []
      : []

  return rows
}

export function useInvoices(params: GetInvoicesParams | undefined) {
  return useQuery({
    queryKey: ['invoices', params],
    queryFn: () => fetchInvoices(params),
    enabled: params != null,
  })
}
