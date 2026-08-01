'use client'

import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import instance from '@/app/lib/axios-instance'
import { getAuthTenant } from '../utils/cookie-helper'
import type { StatusPillVariant } from '@/app/components/StatusPill'
import type { Appointment, AppointmentDetail, VisitApiRow, VisitDetailApiRow } from '../modules/appointments/types'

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
    statusLabel: row.status.value,
    statusKey: row.status.key,
    dateTime: dateParts.join(' · ') || ' ',
    location: parts.join(', ') || ' ',
    isConfirmed: row.is_confirmed,
  }
}

function mapVisitDetailToAppointmentDetail(row: VisitDetailApiRow): AppointmentDetail {
  const parts: string[] = []
  if (row.address?.street) parts.push(row.address.street)
  if (row.address?.city) parts.push(row.address.city)
  if (row.address?.province) parts.push(row.address.province)

  const dateParts: string[] = []
  if (row.start_date) dateParts.push(row.start_date)
  if (row.start_time) dateParts.push(row.start_time)
  return {
    id: row.uuid,
    refCode: row.uuid.slice(0, 8).toUpperCase(),
    statusLabel: row.status.value,
    statusKey: Number(row.status.key),
    dateTime: dateParts.join(' · ') || ' ',
    startTime: row.start_time ?? null,
    startDate: row.start_date ?? null,
    location: parts.join(', ') || ' ',
    isConfirmed: row.is_confirmed,
    address: row.address,
    teamMembers: row.users ?? [],
  }
}

function mapStatusToVariant(
  statusKey: number,
  statusLabel?: string,
): StatusPillVariant {
  const normalized = statusLabel?.trim().toLowerCase()
  if (normalized === 'upcoming') return 'neutral'
  if (
    normalized === 'completed' ||
    normalized === 'complete' ||
    normalized === 'done'
  ) {
    return 'success'
  }

  if (statusKey === 1) return 'danger'
  if (statusKey === 2) return 'warning'
  if (statusKey === 3) return 'success'
  if (statusKey === 4) return 'neutral'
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
    placeholderData: keepPreviousData,
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      const m = lastPage.meta
      if (m.current_page >= m.last_page) {
        const calcLast = m.total > 0 && m.per_page > 0
          ? Math.ceil(m.total / m.per_page)
          : m.last_page
        if (m.current_page >= calcLast) return undefined
        return m.current_page + 1
      }
      return m.current_page + 1
    },
  })
}

async function fetchAppointmentDetail(
  uuid: string,
): Promise<AppointmentDetail> {
  const tenant = getAuthTenant()
  const url = `${getAuthApiBase()}/${tenant}/client-hub/visits/${uuid}`

  const { data: body } = await instance.get<unknown>(url)

  const raw = (body as Record<string, unknown>) ?? {}
  const row = (raw.data ?? raw) as VisitDetailApiRow

  return mapVisitDetailToAppointmentDetail(row)
}

export function useAppointmentDetail(uuid: string | undefined) {
  return useQuery({
    queryKey: ['appointments', 'detail', uuid],
    queryFn: () => fetchAppointmentDetail(uuid!),
    enabled: !!uuid,
  })
}

async function confirmAppointmentApi(uuid: string): Promise<void> {
  const tenant = getAuthTenant()
  const url = `${getAuthApiBase()}/${tenant}/client-hub/visits/${uuid}/confirm`
  await instance.put(url)
}

export function useConfirmAppointment() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (uuid: string) => confirmAppointmentApi(uuid),
    onSuccess: (_data, uuid) => {
      queryClient.invalidateQueries({
        queryKey: ['appointments', 'detail', uuid],
      })
      queryClient.invalidateQueries({
        queryKey: ['appointments', 'infinite'],
      })
    },
  })
}
