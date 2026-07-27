'use client'

import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import axios from 'axios'
import instance from '@/app/lib/axios-instance'
import { getAuthTenant } from '../utils/cookie-helper'
import type { Invoice } from '../modules/invoices/types'
import {
  mapInvoiceDetail,
  resolveInvoiceStatusKey,
  resolveInvoiceStatusValue,
  type InvoiceDetail,
} from '../modules/invoices/invoice-detail-types'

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

export type InvoiceDetailErrorKind = 'forbidden' | 'notFound' | 'error'

export class InvoiceDetailError extends Error {
  kind: InvoiceDetailErrorKind
  status: number

  constructor(kind: InvoiceDetailErrorKind, status: number, message?: string) {
    super(message ?? `Invoice detail fetch failed (${status})`)
    this.name = 'InvoiceDetailError'
    this.kind = kind
    this.status = status
  }
}

function getAuthApiBase(): string {
  const base =
    (typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_API_URL) ||
    (typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_BASE_URL) ||
    ''
  return base.replace(/\/$/, '')
}

function classifyInvoiceDetailError(err: unknown): InvoiceDetailError {
  if (err instanceof InvoiceDetailError) return err

  const status = axios.isAxiosError(err)
    ? Number(err.response?.status ?? 0)
    : 0
  const message =
    axios.isAxiosError(err) &&
    typeof err.response?.data === 'object' &&
    err.response.data != null &&
    'message' in err.response.data &&
    typeof (err.response.data as { message?: unknown }).message === 'string'
      ? (err.response.data as { message: string }).message
      : undefined

  if (status === 403 || status === 401) {
    return new InvoiceDetailError('forbidden', status || 403, message)
  }
  if (status === 404) {
    return new InvoiceDetailError('notFound', 404, message)
  }
  return new InvoiceDetailError('error', status || 0, message)
}

async function fetchInvoiceDetail(
  tenant: string,
  uuid: string,
): Promise<InvoiceDetail> {
  const url = `${getAuthApiBase()}/${tenant}/client-hub/invoices/${encodeURIComponent(uuid)}`

  try {
    const { data: body } = await instance.get(url, {
      skipGlobalErrorToast: true,
    })
    const payload = (body ?? {}) as Record<string, unknown>
    let nested =
      payload.data &&
      typeof payload.data === 'object' &&
      !Array.isArray(payload.data)
        ? (payload.data as Record<string, unknown>)
        : payload
    // Some client-hub responses nest the invoice under a second `data` key
    if (
      nested.data &&
      typeof nested.data === 'object' &&
      !Array.isArray(nested.data) &&
      nested.uuid == null &&
      nested.status == null &&
      nested.invoice_number == null
    ) {
      nested = nested.data as Record<string, unknown>
    }
    return mapInvoiceDetail(nested)
  } catch (err: unknown) {
    throw classifyInvoiceDetailError(err)
  }
}

export function useInvoiceDetail(
  tenant: string,
  uuid: string | undefined,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: ['invoices', 'detail', tenant, uuid],
    queryFn: () => fetchInvoiceDetail(tenant, uuid!),
    enabled: !!tenant && !!uuid && options?.enabled !== false,
    retry: false,
  })
}

function mapInvoiceListRow(raw: Record<string, unknown>): Invoice {
  const status_key = resolveInvoiceStatusKey({
    status_key: raw.status_key,
    status_value: raw.status_value,
    status: raw.status,
    is_past_due: raw.is_past_due,
  })
  const status_value = resolveInvoiceStatusValue({
    status_value: raw.status_value,
    status: raw.status,
  })
  const billing = raw.billing_address as Record<string, unknown> | undefined
  return {
    id: String(raw.id ?? raw.uuid ?? ''),
    number: String(raw.number ?? raw.invoice_number ?? raw.ref_code ?? ''),
    status_key,
    status_value,
    status_label: status_value,
    title: String(raw.title ?? raw.subject ?? ''),
    due_date: String(raw.due_date ?? raw.due_at ?? ''),
    location: String(raw.location ?? ''),
    total: String(raw.total ?? raw.total_formatted ?? ''),
    uuid: String(raw.uuid ?? raw.id ?? ''),
    billing_address: {
      title: String(billing?.title ?? ''),
      city: String(billing?.city ?? ''),
      street: String(billing?.street ?? billing?.street_1 ?? ''),
      province: String(billing?.province ?? ''),
    },
  }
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
    rows = (raw as Record<string, unknown>[]).map(mapInvoiceListRow)
  } else if (Array.isArray(raw.data)) {
    rows = (raw.data as Record<string, unknown>[]).map(mapInvoiceListRow)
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
