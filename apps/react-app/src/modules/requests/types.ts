import type { StatusBadgeStatus } from "@jadwalh-field/ui";

export interface Request {
  id: string;
  /** Request title / service name */
  title: string;
  /** Client or contact name */
  clientName: string;
  /** Client ID for navigation to client profile */
  clientId?: string;
  /** Company name if it exists */
  companyName?: string;
  /** Location of the request (e.g. address or area) */
  location?: string;
  status: StatusBadgeStatus;
  /** Status id for filtering (e.g. 1 = Pending, 2 = In Progress, 3 = Completed) */
  statusKey: number;
  statusLabel: string;
  /** Created or updated date (used for filtering, not shown on card) */
  createdAt: string;
  /** Optional service type or category (for filtering) */
  serviceType?: string;
}

export interface RequestsFilters {
  date?: string;
  status?: string[];
  search?: string;
}

export interface RequestDetailImage {
  id: string;
  url: string;
  name: string;
}

export interface ScheduleTeamMember {
  id: string;
  name: string;
}

export interface ScheduleAssessment {
  id: string;
  title: string;
  instructions?: string;
  scheduledAt: string;
  isCompleted: boolean;
  teamMembers: ScheduleTeamMember[];
  teamReminderText?: string;
  clientReminders: string[];
}

export interface RequestDetail extends Request {
  requestNumber: string;
  date: string;
  salesPerson: string;
  description: string;
  images?: RequestDetailImage[];
  scheduleAssessments?: ScheduleAssessment[];
}
