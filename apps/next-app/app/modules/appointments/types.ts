export interface Appointment {
  id: string;
  refCode: string;
  statusValue: string;
  statusLabel: string;
  dateTime: string;
  location: string;
}

export interface AppointmentsFilters {
  search?: string;
  status?: string[];
}
