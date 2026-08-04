'use client'

import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query'
import instance from '@/app/lib/axios-instance'
import { getAuthTenant } from '../utils/cookie-helper'
import type { Request, RequestDetail } from '../modules/requests/types'
import {
  parseListPageMeta,
  getNextInfinitePageParam,
  type ListPageMeta,
} from '../utils/list-pagination-meta'

export interface GetServiceRequestsParams {
  page?: number
  limit?: number
  search?: string
  date?: string
  status?: string
}

function getAuthApiBase(): string {
  const base =
    (typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_API_URL) ||
    (typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_BASE_URL) ||
    ''
  return base.replace(/\/$/, '')
}

interface ServiceRequestsResponse {
  data: Request[]
  meta?: {
    current_page: number
    last_page: number
    limit: number
    total: number
  }
}

function normalizeServiceRequestRow(
  row: Request,
  page: number,
  index: number,
): Request {
  const uuid = row.uuid?.trim()
  if (uuid) return row
  return { ...row, uuid: `request-missing-${page}-${index}` }
}

async function fetchServiceRequests(
  params?: GetServiceRequestsParams,
): Promise<{ data: Request[]; meta: NonNullable<ServiceRequestsResponse['meta']> }> {
  const tenant = getAuthTenant()
  const url = `${getAuthApiBase()}/${tenant ?? 'system'}/client-hub/service-requests`

  const queryParams = new URLSearchParams()
  if (params?.page) queryParams.set('page', String(params.page))
  if (params?.limit) queryParams.set('limit', String(params.limit))
  if (params?.search) queryParams.set('search', params.search)
  if (params?.date) queryParams.set('date', params.date)
  if (params?.status?.length) {
    for (const s of params.status) {
      queryParams.append('status', s)
    }
  }

  const { data: body } = await instance.get<ServiceRequestsResponse>(
    `${url}?${queryParams.toString()}`,
  )

  const rows: Request[] = Array.isArray(body)
    ? (body as Request[])
    : (body as ServiceRequestsResponse)?.data ?? []

  const parsed = parseListPageMeta(body, rows.length)
  const page = params?.page ?? parsed.current_page

  return {
    data: rows.map((row, index) =>
      normalizeServiceRequestRow(row, page, index),
    ),
    meta: {
      current_page: page,
      last_page: parsed.last_page,
      limit: parsed.per_page,
      total: parsed.total,
    },
  }
}

export function useInfiniteServiceRequests(
  params: Omit<GetServiceRequestsParams, 'page'> | undefined,
  options?: { enabled?: boolean },
) {
  const enabled = options?.enabled !== false
  return useInfiniteQuery({
    queryKey: ['service-requests', 'infinite', params],
    queryFn: ({ pageParam }) =>
      fetchServiceRequests({ ...params, page: pageParam as number }),
    enabled: enabled && params != null,
    placeholderData: keepPreviousData,
    initialPageParam: 1,
    getNextPageParam: (lastPage, _allPages, lastPageParam) => {
      const m = lastPage.meta
      if (m == null) return undefined
      const listMeta: ListPageMeta = {
        current_page: lastPageParam as number,
        last_page: Number(m.last_page) || 1,
        per_page: Number(m.limit) || 15,
        total: Number(m.total) || 0,
      }
      return getNextInfinitePageParam(
        lastPageParam as number,
        listMeta,
        lastPage.data.length,
      )
    },
  })
}

interface ServiceRequestDetailResponse {
  data: RequestDetail
}

async function fetchServiceRequestDetail(
  uuid: string,
): Promise<RequestDetail> {
  const tenant = getAuthTenant()
  const url = `${getAuthApiBase()}/${tenant}/client-hub/service-requests/${uuid}`

  const { data: body } = await instance.get<ServiceRequestDetailResponse>(url)

  const detail = (body as ServiceRequestDetailResponse)?.data ?? (body as unknown as RequestDetail)
 
  return detail
}

export function useServiceRequestDetail(uuid: string | undefined) {
  return useQuery({
    queryKey: ['service-requests', 'detail', uuid],
    queryFn: () => fetchServiceRequestDetail(uuid!),
    enabled: !!uuid,
  })
}
