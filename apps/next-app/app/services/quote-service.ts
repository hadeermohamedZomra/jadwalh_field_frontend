'use client'

import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import instance from '@/app/lib/axios-instance'
import { getAuthTenant } from '../utils/cookie-helper'
import type { Quote, QuoteApiRow, QuoteDetail } from '../modules/quotes/types'
import { mapQuoteDetail } from '../modules/quotes/types'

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

function mapQuoteApiRow(row: QuoteApiRow): Quote {
  const street = row.address?.street ?? ''
  const city = row.address?.city ?? ''
  const province = row.address?.province ?? ''
  const location = [street, city, province].filter(Boolean).join(', ')

  return {
    id: row.uuid,
    title: row.title,
    clientName: '',
    location,
    street,
    city,
    province,
    statusKey: row.status_key,
    statusLabel: row.status_value,
    statusValue: row.status_value,
    status: undefined as any,
    createdAt: row.creation_date,
    code: `${row.quote_number}`,
    amount: row.total_amount,
  }
}

async function fetchQuoteDetail(uuid: string): Promise<QuoteDetail> {
  const tenant = getAuthTenant()
  const url = `${getAuthApiBase()}/${tenant}/client-hub/quotes/${uuid}`
  const { data: body } = await instance.get(url)
  const payload = (body ?? {}) as Record<string, unknown>
  const nested =
    payload.data && typeof payload.data === 'object' && !Array.isArray(payload.data)
      ? (payload.data as Record<string, unknown>)
      : payload
  return mapQuoteDetail(nested)
}

export function useQuoteDetail(
  uuid: string | undefined,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: ['quotes', 'detail', uuid],
    queryFn: () => fetchQuoteDetail(uuid!),
    enabled: !!uuid && options?.enabled !== false,
  })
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
    rows = (raw as QuoteApiRow[]).map(mapQuoteApiRow)
  } else if (Array.isArray(raw.data)) {
    rows = (raw.data as QuoteApiRow[]).map(mapQuoteApiRow)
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
