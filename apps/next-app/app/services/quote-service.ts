'use client'

import { useQuery } from '@tanstack/react-query'
import instance from '@/app/lib/axios-instance'
import { getAuthTenant } from '@jadwalh-field/utils'
import type { Quote } from '../modules/quotes/types'

export interface GetQuotesParams {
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

async function fetchQuotes(
  params?: GetQuotesParams,
): Promise<Quote[]> {
  const tenant = getAuthTenant()
  const url = `${getAuthApiBase()}/${tenant ?? 'system'}/member/quotes`

  const queryParams = new URLSearchParams()
  if (params?.search) queryParams.set('search', params.search)
  if (params?.status) queryParams.set('status', params.status)

  const { data: body } = await instance.get<unknown>(
    `${url}?${queryParams.toString()}`,
  )

  const rows: Quote[] = Array.isArray(body)
    ? (body as Quote[])
    : (body as Record<string, unknown>)?.data
      ? Array.isArray((body as Record<string, unknown>).data)
        ? ((body as Record<string, unknown>).data as Quote[])
        : []
      : []

  return rows
}

export function useQuotes(params: GetQuotesParams | undefined) {
  return useQuery({
    queryKey: ['quotes', params],
    queryFn: () => fetchQuotes(params),
    enabled: params != null,
  })
}
