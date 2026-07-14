'use client'

import { useQuery } from '@tanstack/react-query'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { getAuthTenant } from '@jadwalh-field/utils'
import instance from '@/app/lib/axios-instance'
import { useAppDispatch } from '../store/hooks'
import { setEnums } from '../store/enums.slice'

function getAuthApiBase(): string {
  const base =
    (typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_API_URL) ||
    (typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_BASE_URL) ||
    ''
  return base.replace(/\/$/, '')
}

export const globalService = {
  async getEnums() {
    const tenant = getAuthTenant()
    const url = `${getAuthApiBase()}/${tenant}/client-hub/enums`
    const { data } = await instance.get<{ data: { enums: Record<string, Record<string, unknown>> } }>(url)
    return data.data
  },
}

export function useGetEnums() {
  const dispatch = useAppDispatch()
  const { i18n } = useTranslation()
  const tenant = getAuthTenant()

  const { data: enumsData } = useQuery<Record<string, Record<string, unknown>>>({
    queryKey: ['enums', tenant, i18n.language],
    queryFn: () => globalService.getEnums(),
    enabled: !!tenant,
  })

  useEffect(() => {
    if (!enumsData) return

    const updatedData: Record<string, Array<{ label: string; value: string }>> = {}
    for (const key in enumsData) {
      if (Object.prototype.hasOwnProperty.call(enumsData, key)) {
        updatedData[key] = Object.entries(enumsData[key]).map(([label, value]) => ({
          label,
          value: String(value),
        }))
      }
    }
    console.log(updatedData, "updatedData");

    dispatch(setEnums(updatedData))
  }, [dispatch, enumsData])

  return enumsData
}
