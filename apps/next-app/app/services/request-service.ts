'use client'

import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import instance from '@/app/lib/axios-instance'
import { getAuthTenant } from '../utils/cookie-helper'
import type { Request, RequestDetail } from '../modules/requests/types'

export interface GetServiceRequestsParams {
  page?: number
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

async function fetchServiceRequests(
  params?: GetServiceRequestsParams,
): Promise<{ data: Request[]; meta: NonNullable<ServiceRequestsResponse['meta']> }> {
  const tenant = getAuthTenant()
  const url = `${getAuthApiBase()}/${tenant ?? 'system'}/client-hub/service-requests`

  const queryParams = new URLSearchParams()
  if (params?.page) queryParams.set('page', String(params.page))
  if (params?.search) queryParams.set('search', params.search)
  if (params?.date) queryParams.set('date', params.date)
  if (params?.status?.length) {
    for (const s of params.status) queryParams.append('status', s)
  }

  const { data: body } = await instance.get<ServiceRequestsResponse>(
    `${url}?${queryParams.toString()}`,
  )

  const rows: Request[] = Array.isArray(body)
    ? (body as Request[])
    : (body as ServiceRequestsResponse)?.data ?? []

  const meta = (body as ServiceRequestsResponse)?.meta

  return {
    data: rows,
    meta: meta ?? { current_page: 1, last_page: 1, limit: 15, total: rows.length },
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
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      const m = lastPage.meta
      if (m == null) return undefined
      const current = Number(m.current_page)
      const last = Number(m.last_page)
      if (!Number.isFinite(current) || !Number.isFinite(last) || last < 1) return undefined
      if (current >= last) return undefined
      return current + 1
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
