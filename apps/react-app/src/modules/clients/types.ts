import type { StatusBadgeStatus } from '@jadwalh-field/ui'

export type ClientStatus = StatusBadgeStatus

export interface Client {
  id: string
  name: string
  /** Subtitle or role (e.g. "Sales holdings") */
  subtitle?: string
  status: ClientStatus
  /** Last activity timestamp for "Last active at" and relative time */
  lastActiveAt: string
  /** Relative time label (e.g. "1 Minute ago") */
  lastActivityLabel: string
  addressCount: number
}

export interface ClientsFilters {
  date?: string
  status?: ClientStatus | ''
  search?: string
}
