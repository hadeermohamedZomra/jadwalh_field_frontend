import type { SearchableSelectOption } from "@jadwalh-field/ui";

export type VisitStatusKey =
  | "overdue"
  | "today"
  | "upcoming"
  | "unscheduled"
  | "completed";

export type VisitRepeatMode = "after" | "at";

export interface VisitAssignee {
  id: string;
  name: string;
  imageUrl?: string;
}

export interface VisitRecord {
  id: string;
  title: string;
  instructions?: string;
  /** Resolved members for UI; API payloads may map to ids only. */
  assigned_team_member_ids: VisitAssignee[];
  schedule_later: boolean;
  start_date: string;
  end_date: string;
  schedule_anytime: boolean;
  start_time: string;
  end_time: string;
  email_team_when_assigned: boolean;
  team_reminder: string;
  status: number;
  // repeated: boolean;
  // repeatEvery: string;
  // repeatMode: string;
  // "ends-after": string;
  // "ends-at": string;
  // isCompleted: boolean;
  // completedAt?: string | null;
}

export const VISIT_REPEAT_OPTIONS: SearchableSelectOption[] = [
  { value: "1", text: "Day" },
  { value: "2", text: "Week" },
  { value: "3", text: "Month" },
  { value: "4", text: "Year" },
];

export function createEmptyVisit(): VisitRecord {
  return {
    id: "",
    title: "",
    instructions: "",
    assigned_team_member_ids: [],
    schedule_later: true,
    start_date: "",
    end_date: "",
    schedule_anytime: true,
    start_time: "",
    end_time: "",
    email_team_when_assigned: false,
    team_reminder: "",
    status: 0,
    // repeated: false,
    // repeat_every: "week",
    // repeat_mode: "after",
    // "ends-after": "",
    // "ends-at": "",
    // is_completed: false,
    // completed_at: null,
  };
}
