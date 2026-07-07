import type { StatusBadgeStatus } from "@jadwalh-field/ui";
import type { Note } from "./components/note/types";
import type { ClientStatus } from "../clients/types";

export interface Request {
  id: string;
  title: string;
  clientName: string;
  clientTitle: string;
  clientImageUrl?: string;
  clientId?: string;
  clientStatusKey: number;
  clientStatusLabel: string;
  clientStatus: ClientStatus;
  companyName?: string;
  location?: string;
  street?: string;
  city?: string;
  province?: string;
  status: StatusBadgeStatus;
  statusValue: string;
  statusKey: number;
  statusLabel: string;
  createdAt: string;
  serviceType?: string;
  code?: string;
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
