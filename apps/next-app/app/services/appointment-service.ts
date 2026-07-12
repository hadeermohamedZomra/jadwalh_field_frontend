'use client'

import { useQuery } from '@tanstack/react-query'
import instance from '@/app/lib/axios-instance'
import { getAuthTenant } from '@jadwalh-field/utils'
import type { Appointment } from '../modules/appointments/types'

export interface GetAppointmentsParams {
  search?: string
  status?: string
}

function getAuthApiBase(): string {
  const base =
    (typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_API_URL) ||
    (typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_BASE_URL) ||
    ''
  return base.replace(/\/$/, '')
}

async function fetchAppointments(
  params?: GetAppointmentsParams,
): Promise<Appointment[]> {
  const tenant = getAuthTenant()
  const url = `${getAuthApiBase()}/${tenant ?? 'system'}/member/appointments`

  const queryParams = new URLSearchParams()
  if (params?.search) queryParams.set('search', params.search)
  if (params?.status) queryParams.set('status', params.status)

  const { data: body } = await instance.get<unknown>(
    `${url}?${queryParams.toString()}`,
  )

  const rows: Appointment[] = Array.isArray(body)
    ? (body as Appointment[])
    : (body as Record<string, unknown>)?.data
      ? Array.isArray((body as Record<string, unknown>).data)
        ? ((body as Record<string, unknown>).data as Appointment[])
        : []
      : []

  return rows
}

export function useAppointments(params: GetAppointmentsParams | undefined) {
  return useQuery({
    queryKey: ['appointments', params],
    queryFn: () => fetchAppointments(params),
    enabled: params != null,
  })
}
