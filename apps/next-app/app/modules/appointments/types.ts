export interface VisitAddress {
  street: string
  city: string
  province: string
  title: string
}

export interface TeamMember {
  id: string | number
  first_name: string
  last_name: string
  image?: string | null
}

export interface VisitApiRow {
  uuid: string | null
  status: VisitStatus
  start_date: string | null
  start_time: string | null
  is_confirmed: boolean
  address: VisitAddress
}

export interface VisitDetailApiRow extends VisitApiRow {
  users?: TeamMember[]
}

export interface VisitStatus {
  key: number
  value: string
}

export interface Appointment {
  id: string
  refCode: string
  statusLabel: string
  statusKey: number
  dateTime: string
  location: string
  isConfirmed: boolean
}

export interface AppointmentDetail {
  id: string
  refCode: string
  statusLabel: string
  statusKey: number
  dateTime: string
  startTime: string | null
  startDate: string | null
  location: string
  isConfirmed: boolean
  address: VisitAddress
  teamMembers: TeamMember[]
}

export interface AppointmentsFilters {
  search?: string
  status?: string
}
