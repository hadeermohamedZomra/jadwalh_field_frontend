'use client'

import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import instance from '@/app/lib/axios-instance'
import { getAuthTenant } from '../utils/cookie-helper'
import type { StatusPillVariant } from '@/app/components/StatusPill'
import type { Appointment, AppointmentDetail, VisitApiRow, VisitDetailApiRow } from '../modules/appointments/types'
import {
  parseListPageMeta,
} from '../utils/list-pagination-meta'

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

function resolveVisitRowId(row: VisitApiRow, fallbackKey: string): string {
  const uuid = row.uuid?.trim()
  return uuid || fallbackKey
}

function mapVisitToAppointment(row: VisitApiRow, fallbackKey: string): Appointment {
  const parts: string[] = []
  if (row.address?.street) parts.push(row.address.street)
  if (row.address?.city) parts.push(row.address.city)
  if (row.address?.province) parts.push(row.address.province)

  const dateParts: string[] = []
  if (row.start_date) dateParts.push(row.start_date)
  if (row.start_time) dateParts.push(row.start_time)

  const id = resolveVisitRowId(row, fallbackKey)
  const refCode =
    row.uuid?.trim()
      ? `APT-${row.uuid.trim().slice(0, 8).toUpperCase()}`
      : 'APT-UNKNOWN'

  return {
    id,
    refCode,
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
    id: resolveVisitRowId(row, 'visit-missing-detail'),
    refCode: row.uuid?.trim()
      ? row.uuid.trim().slice(0, 8).toUpperCase()
      : 'UNKNOWN',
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

  const parsed = parseListPageMeta(body, rows.length)

  return {
    data: rows.map((row, index) =>
      mapVisitToAppointment(row, `visit-missing-${page}-${index}`),
    ),
    meta: {
      ...parsed,
      current_page: page,
    },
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
    getNextPageParam: (lastPage, _allPages, lastPageParam) => {
      if (lastPage.data.length === 0) return undefined
      const page = lastPageParam as number
      const { last_page, total, per_page } = lastPage.meta
      const effectiveLastPage =
        last_page > 0
          ? last_page
          : total > 0 && per_page > 0
            ? Math.ceil(total / per_page)
            : page
      if (page >= effectiveLastPage) return undefined
      return page + 1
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
