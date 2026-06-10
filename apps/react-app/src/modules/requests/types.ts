import type { StatusBadgeStatus } from "@jadwalh-field/ui";
import type { Note } from "./components/note/types";
import type { ClientStatus } from "../clients/types";

export interface Request {
  id: string;
  /** Request title / service name */
  title: string;
  /** Client or contact name */
  clientName: string;
  clientTitle: string;
  /** Optional client avatar image */
  clientImageUrl?: string;
  /** Client ID for navigation to client profile */
  clientId?: string;
  clientStatusKey: number;
  clientStatusLabel: string;
  clientStatus: ClientStatus;
  /** Company name if it exists */
  companyName?: string;
  /** Location of the request (e.g. address or area). Used when street/city/province not provided. */
  location?: string;
  /** Property street (for card: street + city + province) */
  street?: string;
  /** Property city */
  city?: string;
  /** Property province */
  province?: string;
  status: StatusBadgeStatus;
  statusValue: string;
  /** Status id for filtering (e.g. 1 = Pending, 2 = In Progress, 3 = Completed) */
  statusKey: number;
  statusLabel: string;
  /** Created or updated date (used for filtering and "Requested" on card) */
  createdAt: string;
  /** Optional service type or category (for filtering) */
  serviceType?: string;
  /** Request code (e.g. #J53534) shown on card */
  code?: string;
  /** Client email shown on card */
  clientEmail?: string;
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
  /** API may send a formatted string (e.g. "99.33 KB") or a byte size as number */
  size?: string | number;
}

export interface ScheduleTeamMember {
  id: string;
  name: string;
  imageUrl?: string;
}

export interface ScheduleAssessment {
  id: string;
  title: string;
  instructions?: string;
  scheduledAt?: string;
  startDate?: string;
  startTime?: string;
  isCompleted: boolean;
  isArchived: boolean;
  teamMembers: ScheduleTeamMember[];
  teamReminderText?: string;
  clientReminders: string[];
  hasAssessment: boolean;
}

export interface RequestDetail extends Request {
  requestNumber: string;
  date: string;
  description: string;
  images?: RequestDetailImage[];
  attachments?: RequestDetailImage[];
  scheduleAssessments?: ScheduleAssessment[];
  notes?: Note[];
  isAssessmentCompleted: boolean;
}

/** Passed via React Router `location.state` when opening `/requests/new` from client/property views or the quick-create popup. */
export type AddRequestFormLocationState = {
  clientId?: number;
  propertyId?: number;
  clientName?: string;
  propertyDisplayText?: string;
  /** Optional quick-create popup prefill fields */
  titlePrefill?: string;
  jobNumberPrefill?: string;
  instructionsPrefill?: string;
  assignedUserIds?: string[];
  schedulePrefill?: {
    isUnscheduled: boolean;
    isAnytime: boolean;
    startDate: string;
    endDate: string;
    startTime: string;
    endTime: string;
    durationHours: number;
  };
  lineItemsPrefill?: Array<{
    catalogId: string;
    title: string;
    description?: string;
    unitPrice?: number;
    type: "service" | "product";
  }>;
};

/** Optional display labels passed from client/property detail pages into `ViewRequestsList`. */
export type ViewRequestsListPrefill = Pick<
  AddRequestFormLocationState,
  "clientName" | "propertyDisplayText"
>;
