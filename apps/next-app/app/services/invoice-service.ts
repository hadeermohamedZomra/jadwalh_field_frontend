'use client'

import { useInfiniteQuery } from '@tanstack/react-query'
import instance from '@/app/lib/axios-instance'
import { getAuthTenant } from '../utils/cookie-helper'
import type { Invoice } from '../modules/invoices/types'

export interface GetInvoicesParams {
  search?: string
  status?: string
}

export interface InvoicesPageMeta {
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

async function fetchInvoicesPage(
  page: number,
  params?: GetInvoicesParams,
): Promise<{ data: Invoice[]; meta: InvoicesPageMeta }> {
  const tenant = getAuthTenant()
  const url = `${getAuthApiBase()}/${tenant ?? 'system'}/client-hub/invoices`

  const queryParams = new URLSearchParams()
  queryParams.set('page', String(page))
  if (params?.search) queryParams.set('search', params.search)
  if (params?.status) queryParams.set('status', params.status)

  const { data: body } = await instance.get<unknown>(
    `${url}?${queryParams.toString()}`,
  )

  const raw = (body as Record<string, unknown>) ?? {}

  let rows: Invoice[]
  if (Array.isArray(raw)) {
    rows = raw as Invoice[]
  } else if (Array.isArray(raw.data)) {
    rows = raw.data as Invoice[]
  } else {
    rows = []
  }

  const metaRaw = raw.meta as Record<string, unknown> | undefined
  const meta: InvoicesPageMeta = {
    current_page: Number(metaRaw?.current_page) || 1,
    last_page: Number(metaRaw?.last_page) || 1,
    per_page: Number(metaRaw?.per_page) || rows.length || 20,
    total: Number(metaRaw?.total) || rows.length,
  }

  return { data: rows, meta }
}

export function useInvoices(
  params: GetInvoicesParams | undefined,
  options?: { enabled?: boolean },
) {
  const enabled = options?.enabled !== false
  return useInfiniteQuery({
    queryKey: ['invoices', 'infinite', params],
    queryFn: ({ pageParam }) =>
      fetchInvoicesPage(pageParam as number, params),
    enabled: enabled && params != null,
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      const m = lastPage.meta
      if (m.current_page >= m.last_page) return undefined
      return m.current_page + 1
    },
  })
}
