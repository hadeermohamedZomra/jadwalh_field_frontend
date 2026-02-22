import type { StatusBadgeStatus } from '@jadwalh-field/ui'

// ─── Client list types ────────────────────────────────────────────────────────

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

// ─── Client detail types ──────────────────────────────────────────────────────

export interface ClientTag {
  id: string
  label: string
  color: string
}

export interface ClientDetail {
  id: string
  name: string
  company: string
  tags: ClientTag[]
  createdAt: string
}

export interface Contact {
  id: string
  name: string
  phone: string
}

export interface NoteImage {
  id: string
  url: string
  name: string
}

export interface Note {
  id: string
  authorFirstName: string
  authorLastName: string
  authorAvatar?: string
  createdAt: string
  content: string
  images?: NoteImage[]
  linkedTo?: {
    requests: boolean
    quotes: boolean
    jobs: boolean
    invoices: boolean
  }
}
