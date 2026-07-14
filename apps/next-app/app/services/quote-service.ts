'use client'

import { useInfiniteQuery } from '@tanstack/react-query'
import instance from '@/app/lib/axios-instance'
import { getAuthTenant } from '@jadwalh-field/utils'
import type { Quote } from '../modules/quotes/types'

export interface GetQuotesParams {
  search?: string
  status?: string
}

export interface QuotesPageMeta {
  current_page: number
  last_page: number
  per_page: number
  total: number
}

function getAuthApiBase(): string {
  const base =
    (typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_API_URL) ||
    (typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_BASE_URL) ||
    ''
  return base.replace(/\/$/, '')
}

async function fetchQuotesPage(
  page: number,
  params?: GetQuotesParams,
): Promise<{ data: Quote[]; meta: QuotesPageMeta }> {
  const tenant = getAuthTenant()
  const url = `${getAuthApiBase()}/${tenant ?? 'system'}/client-hub/quotes`

  const queryParams = new URLSearchParams()
  queryParams.set('page', String(page))
  if (params?.search) queryParams.set('search', params.search)
  if (params?.status) queryParams.set('status', params.status)

  const { data: body } = await instance.get<unknown>(
    `${url}?${queryParams.toString()}`,
  )

  const raw = (body as Record<string, unknown>) ?? {}

  let rows: Quote[]
  if (Array.isArray(raw)) {
    rows = raw as Quote[]
  } else if (Array.isArray(raw.data)) {
    rows = raw.data as Quote[]
  } else {
    rows = []
  }

  const metaRaw = raw.meta as Record<string, unknown> | undefined
  const meta: QuotesPageMeta = {
    current_page: Number(metaRaw?.current_page) || 1,
    last_page: Number(metaRaw?.last_page) || 1,
    per_page: Number(metaRaw?.per_page) || rows.length || 20,
    total: Number(metaRaw?.total) || rows.length,
  }

  return { data: rows, meta }
}

export function useQuotes(
  params: GetQuotesParams | undefined,
  options?: { enabled?: boolean },
) {
  const enabled = options?.enabled !== false
  return useInfiniteQuery({
    queryKey: ['quotes', 'infinite', params],
    queryFn: ({ pageParam }) =>
      fetchQuotesPage(pageParam as number, params),
    enabled: enabled && params != null,
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      const m = lastPage.meta
      if (m.current_page >= m.last_page) return undefined
      return m.current_page + 1
    },
  })
}
