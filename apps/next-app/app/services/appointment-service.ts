'use client'

import { useInfiniteQuery } from '@tanstack/react-query'
import instance from '@/app/lib/axios-instance'
import { getAuthTenant } from '@jadwalh-field/utils'
import type { Appointment, VisitApiRow } from '../modules/appointments/types'

export interface GetAppointmentsParams {
  search?: string
  status?: string
}

export interface AppointmentsPageMeta {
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

function mapVisitToAppointment(row: VisitApiRow): Appointment {
  const parts: string[] = []
  if (row.address?.street) parts.push(row.address.street)
  if (row.address?.city) parts.push(row.address.city)
  if (row.address?.province) parts.push(row.address.province)

  const dateParts: string[] = []
  if (row.start_date) dateParts.push(row.start_date)
  if (row.start_time) dateParts.push(row.start_time)

  return {
    id: row.uuid,
    refCode: `APT-${row.uuid.slice(0, 8).toUpperCase()}`,
    statusLabel: row.status,
    dateTime: dateParts.join(' · ') || ' ',
    location: parts.join(', ') || ' ',
    isConfirmed: row.is_confirmed,
  }
}

function mapStatusToVariant(
  status: string,
): 'warning' | 'success' | 'danger' | 'info' | 'neutral' {
  if (status === 'متأخر') return 'danger'
  if (status === 'اليوم') return 'warning'
  if (status === 'قريباً') return 'neutral'
  if (status === 'مكتمل') return 'success'
  return 'neutral'
}

export { mapStatusToVariant }

async function fetchAppointmentsPage(
  page: number,
  params?: GetAppointmentsParams,
): Promise<{ data: Appointment[]; meta: AppointmentsPageMeta }> {
  const tenant = getAuthTenant()
  const url = `${getAuthApiBase()}/${tenant}/client-hub/visits`

  const queryParams = new URLSearchParams()
  queryParams.set('page', String(page))
  if (params?.search) queryParams.set('search', params.search)
  if (params?.status) queryParams.set('status', params.status)

  const { data: body } = await instance.get<unknown>(
    `${url}?${queryParams.toString()}`,
  )

  const raw = (body as Record<string, unknown>) ?? {}
  const rows = Array.isArray(raw.data)
    ? (raw.data as VisitApiRow[])
    : []

  const metaRaw = raw.meta as Record<string, unknown> | undefined
  const meta: AppointmentsPageMeta = {
    current_page: Number(metaRaw?.current_page) || 1,
    last_page: Number(metaRaw?.last_page) || 1,
    per_page: Number(metaRaw?.per_page) || 20,
    total: Number(metaRaw?.total) || rows.length,
  }

  return {
    data: rows.map(mapVisitToAppointment),
    meta,
  }
}

export function useAppointments(
  params: GetAppointmentsParams | undefined,
  options?: { enabled?: boolean },
) {
  const enabled = options?.enabled !== false
  return useInfiniteQuery({
    queryKey: ['appointments', 'infinite', params],
    queryFn: ({ pageParam }) =>
      fetchAppointmentsPage(pageParam as number, params),
    enabled,
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      const m = lastPage.meta
      if (m.current_page >= m.last_page) return undefined
      return m.current_page + 1
    },
  })
}
