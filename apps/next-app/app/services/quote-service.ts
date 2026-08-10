'use client'

import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import instance from '@/app/lib/axios-instance'
import { getAuthTenant } from '../utils/cookie-helper'
import type { Quote, QuoteApiRow, QuoteDetail } from '../modules/quotes/types'
import { mapQuoteDetail } from '../modules/quotes/types'
import {
  getNextInfinitePageParam,
  parseListPageMeta,
} from '../utils/list-pagination-meta'

export class QuotePdfError extends Error {
  status: number

  constructor(status: number, message?: string) {
    super(message ?? `PDF fetch failed (${status})`)
    this.name = 'QuotePdfError'
    this.status = status
  }
}

export type QuoteDetailErrorKind = 'forbidden' | 'notFound' | 'error'

export class QuoteDetailError extends Error {
  kind: QuoteDetailErrorKind
  status: number

  constructor(kind: QuoteDetailErrorKind, status: number, message?: string) {
    super(message ?? `Quote detail fetch failed (${status})`)
    this.name = 'QuoteDetailError'
    this.kind = kind
    this.status = status
  }
}

function classifyQuoteDetailError(err: unknown): QuoteDetailError {
  if (err instanceof QuoteDetailError) return err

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
    return new QuoteDetailError('forbidden', status || 403, message)
  }
  if (status === 404) {
    return new QuoteDetailError('notFound', 404, message)
  }
  return new QuoteDetailError('error', status || 0, message)
}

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

const quoteQueryKeys = {
  detailPrefix: ['quotes', 'detail'] as const,
  detail: (tenant: string, uuid: string | undefined) =>
    ['quotes', 'detail', tenant, uuid] as const,
  infinitePrefix: ['quotes', 'infinite'] as const,
  infinite: (params: GetQuotesParams | undefined) =>
    ['quotes', 'infinite', params] as const,
}

function getAuthApiBase(): string {
  const base =
    (typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_API_URL) ||
    (typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_BASE_URL) ||
    ''
  return base.replace(/\/$/, '')
}

function mapQuoteApiRow(row: QuoteApiRow, fallbackKey: string): Quote {
  const street = row.address?.street ?? ''
  const city = row.address?.city ?? ''
  const province = row.address?.province ?? ''
  const location = [street, city, province].filter(Boolean).join(', ')
  const id = row.uuid?.trim() || fallbackKey

  return {
    id,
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

async function fetchQuoteDetail(
  tenant: string,
  uuid: string,
): Promise<QuoteDetail> {
  const url = `${getAuthApiBase()}/${tenant}/client-hub/quotes/${encodeURIComponent(uuid)}`
  try {
    const { data: body } = await instance.get(url, {
      skipGlobalErrorToast: true,
    })
    const payload = (body ?? {}) as Record<string, unknown>
    let nested =
      payload.data && typeof payload.data === 'object' && !Array.isArray(payload.data)
        ? (payload.data as Record<string, unknown>)
        : payload
    // Some client-hub responses nest the quote under a second `data` key
    if (
      nested.data &&
      typeof nested.data === 'object' &&
      !Array.isArray(nested.data) &&
      (nested.uuid == null && nested.status == null)
    ) {
      nested = nested.data as Record<string, unknown>
    }
    return mapQuoteDetail(nested)
  } catch (err: unknown) {
    throw classifyQuoteDetailError(err)
  }
}

export async function fetchQuotePdfAsBlob(
  quoteUuid: string,
  language?: string,
  signal?: AbortSignal,
): Promise<Blob> {
  const tenant = getAuthTenant()
  const params = new URLSearchParams()
  if (language) params.set('lang', language)
  params.set('_', String(Date.now()))

  const url = `${getAuthApiBase()}/${tenant}/client-hub/quotes/${encodeURIComponent(
    quoteUuid,
  )}/pdf?${params.toString()}`

  try {
    const res = await instance.get(url, {
      signal,
      responseType: 'blob',
      skipGlobalErrorToast: true,
      headers: {
        Accept: 'application/pdf',
        'Accept-Language': language ?? '',
        'Cache-Control': 'no-cache',
        Pragma: 'no-cache',
      },
    })
    return res.data as Blob
  } catch (err: unknown) {
    const anyErr = err as any
    const status = Number(anyErr?.response?.status ?? 0)
    const message =
      typeof anyErr?.response?.data?.message === 'string'
        ? anyErr.response.data.message
        : undefined
    throw new QuotePdfError(status || 0, message)
  }
}

export function useQuoteDetail(
  tenant: string,
  uuid: string | undefined,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: quoteQueryKeys.detail(tenant, uuid),
    queryFn: () => fetchQuoteDetail(tenant, uuid!),
    enabled: !!tenant && !!uuid && options?.enabled !== false,
    retry: false,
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
    rows = (raw as QuoteApiRow[]).map((row, index) =>
      mapQuoteApiRow(row, `quote-missing-${page}-${index}`),
    )
  } else if (Array.isArray(raw.data)) {
    rows = (raw.data as QuoteApiRow[]).map((row, index) =>
      mapQuoteApiRow(row, `quote-missing-${page}-${index}`),
    )
  } else {
    rows = []
  }

  const parsed = parseListPageMeta(body, rows.length) as QuotesPageMeta

  return {
    data: rows,
    meta: {
      ...parsed,
      current_page: page,
    },
  }
}

async function approveQuoteApi(uuid: string, formData: FormData): Promise<void> {
  const tenant = getAuthTenant()
  const url = `${getAuthApiBase()}/${tenant}/client-hub/quotes/${encodeURIComponent(
    uuid,
  )}/approve`
  await instance.post(url, formData)
}

export function useApproveQuote() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ uuid, formData }: { uuid: string; formData: FormData }) =>
      approveQuoteApi(uuid, formData),
    onSuccess: (_data, { uuid }) => {
      const tenant = getAuthTenant()
      void queryClient.invalidateQueries({
        queryKey: tenant
          ? quoteQueryKeys.detail(tenant, uuid)
          : quoteQueryKeys.detailPrefix,
      })
      void queryClient.invalidateQueries({
        queryKey: quoteQueryKeys.infinitePrefix,
      })
    },
  })
}

async function requestQuoteChangesApi(uuid: string, formData: FormData): Promise<void> {
  const tenant = getAuthTenant()
  const url = `${getAuthApiBase()}/${tenant}/client-hub/quotes/${encodeURIComponent(
    uuid,
  )}/request-changes`
  await instance.post(url, formData)
}

export function useRequestQuoteChanges() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ uuid, formData }: { uuid: string; formData: FormData }) =>
      requestQuoteChangesApi(uuid, formData),
    onSuccess: (_data, { uuid }) => {
      const tenant = getAuthTenant()
      void queryClient.invalidateQueries({
        queryKey: tenant
          ? quoteQueryKeys.detail(tenant, uuid)
          : quoteQueryKeys.detailPrefix,
      })
      void queryClient.invalidateQueries({
        queryKey: quoteQueryKeys.infinitePrefix,
      })
    },
  })
}

export function useQuotes(
  params: GetQuotesParams | undefined,
  options?: { enabled?: boolean },
) {
  const enabled = options?.enabled !== false
  return useInfiniteQuery({
    queryKey: quoteQueryKeys.infinite(params),
    queryFn: ({ pageParam }) =>
      fetchQuotesPage(pageParam as number, params),
    enabled: enabled && params != null,
    placeholderData: keepPreviousData,
    initialPageParam: 1,
    getNextPageParam: (lastPage, _allPages, lastPageParam) =>
      getNextInfinitePageParam(
        lastPageParam as number,
        lastPage.meta,
        lastPage.data.length,
      ),
  })
}
