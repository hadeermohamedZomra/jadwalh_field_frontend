export interface VisitAddress {
  street: string
  city: string
  province: string
}

export interface VisitApiRow {
  uuid: string
  status: string
  start_date: string | null
  start_time: string | null
  is_confirmed: boolean
  address: VisitAddress
}

export interface Appointment {
  id: string
  refCode: string
  statusLabel: string
  dateTime: string
  location: string
  isConfirmed: boolean
}

export interface AppointmentsFilters {
  search?: string
  status?: string
}
