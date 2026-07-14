import type { Note } from "./components/note/types";

export interface RequestAttachment {
  name: string;
  url: string;
  size: string;
}

export interface RequestAddress {
  title: string;
  street: string;
  city: string;
  province: string;
}

export interface Request {
  uuid: string;
  title: string;
  status_key: number;
  status_value: string;
  address: RequestAddress;
  assessment_date: string;
  attachments: RequestAttachment[];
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
  description?: string;
  scheduleAssessments?: ScheduleAssessment[];
  notes?: Note[];
}
