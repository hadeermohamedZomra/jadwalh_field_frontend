'use client'

import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import instance from '@/app/lib/axios-instance'
import { getAuthTenant } from '../utils/cookie-helper'
import { useAppDispatch } from '@/app/store/hooks'
import { setProfile } from '@/app/store/profile.slice'
import type {
  ClientHubClient,
  ClientHubProfileResponse,
  ClientHubSettings,
  ClientHubBusiness,
  Currency,
} from './types'

export const CLIENT_HUB_PROFILE_QUERY_KEY = ['client-hub', 'profile'] as const

function getAuthApiBase(): string {
  const base = process.env.NEXT_PUBLIC_API_URL ?? ''
  return base.replace(/\/$/, '')
}

function coerceBoolean(value: unknown): boolean {
  return value === true || value === 1
}

function mapSettings(raw: Record<string, unknown>): ClientHubSettings {
  return {
    show_quotes_invoices_menu: coerceBoolean(raw.show_quotes_invoices_menu),
    require_signature_on_approval: coerceBoolean(
      raw.require_signature_on_approval,
    ),
    allow_request_changes_on_quote: coerceBoolean(
      raw.allow_request_changes_on_quote,
    ),
    show_scheduled_appointment: coerceBoolean(raw.show_scheduled_appointment),
  }
}

function mapCurrency(raw: Record<string, unknown>): Currency {
  return {
    symbol: String(raw.symbol ?? ''),
    code: String(raw.code ?? ''),
  }
}

function mapBusiness(raw: Record<string, unknown>): ClientHubBusiness {
  return {
    company_name: String(raw.company_name ?? ''),
    logo_url: String(raw.logo_url ?? ''),
  }
}
function mapClient(raw: Record<string, unknown>): ClientHubClient {
  const titleRaw = raw.title
  const title =
    titleRaw != null &&
    typeof titleRaw === 'object' &&
    'key' in (titleRaw as Record<string, unknown>)
      ? {
          key: Number((titleRaw as Record<string, unknown>).key),
          value: String((titleRaw as Record<string, unknown>).value ?? ''),
        }
      : null

  return {
    uuid: raw.uuid != null ? String(raw.uuid) : null,
    title,
    first_name: String(raw.first_name ?? ''),
    last_name: String(raw.last_name ?? ''),
    email: String(raw.email ?? ''),
  }
}

function mapProfileResponse(payload: unknown): ClientHubProfileResponse {
  debugger
  const raw = (payload ?? {}) as Record<string, unknown>
  const clientRaw = (raw.client ?? {}) as Record<string, unknown>
  const settingsRaw = (raw.settings ?? {}) as Record<string, unknown>
  const businessRaw = (raw.business ?? {}) as Record<string, unknown>
  const currencyRaw = (raw.currency ?? {}) as Record<string, unknown>
  return {
    client: mapClient(clientRaw),
    settings: mapSettings(settingsRaw),
    business: mapBusiness(businessRaw),
    currency: mapCurrency(currencyRaw),
  }
}

function unwrapPayload(body: unknown): unknown {
  if (
    body != null &&
    typeof body === 'object' &&
    'data' in (body as Record<string, unknown>)
  ) {
    return (body as Record<string, unknown>).data
  }
  return body
}

export async function fetchClientHubProfile(): Promise<ClientHubProfileResponse> {
  const tenant = getAuthTenant()
  const url = `${getAuthApiBase()}/${tenant ?? 'system'}/client-hub/profile`
  const { data: body } = await instance.get<unknown>(url)
  return mapProfileResponse(unwrapPayload(body))
}

export async function fetchClientProfile(): Promise<ClientHubClient> {
  const profile = await fetchClientHubProfile()
  return profile.client
}

export async function fetchClientHubSettings(): Promise<ClientHubSettings> {
  const profile = await fetchClientHubProfile()
  return profile.settings
}

export async function fetchClientHubBusiness(): Promise<ClientHubBusiness> {
  const profile = await fetchClientHubProfile()
  return profile.business
}

export function useClientHubProfile() {
  const dispatch = useAppDispatch()

  const query = useQuery({
    queryKey: CLIENT_HUB_PROFILE_QUERY_KEY,
    queryFn: fetchClientHubProfile,
    enabled: !!getAuthTenant(),
  })

  useEffect(() => {
    if (!query.data) return
    dispatch(setProfile(query.data))
  }, [query.data, dispatch])

  return query
}

export function useClientProfile() {
  return useQuery({
    queryKey: CLIENT_HUB_PROFILE_QUERY_KEY,
    queryFn: fetchClientHubProfile,
    enabled: !!getAuthTenant(),
    select: (data) => data.client,
  })
}


export function useClientHubSettings() {
  return useQuery({
    queryKey: CLIENT_HUB_PROFILE_QUERY_KEY,
    queryFn: fetchClientHubProfile,
    enabled: !!getAuthTenant(),
    select: (data) => data.settings,
  })
}
