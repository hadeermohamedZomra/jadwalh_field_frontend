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
  first_name?: string;
  last_name?: string;
  name?:string | undefined;
  imageUrl?: string | undefined;
}


export interface VisitRow {
  id: number;
  start_date: string | null;
  start_time: string | null;
  status_key: number;
  status_value: string;
  users: VisitAssignee[];
  completed_at?: string | null;
  /** Parent job for job-scoped visit routes (`.../jobs/:jobId/visits/...`). */
  job_id?: number | string;
  jobId?: number | string;
  parent_job_id?: number | string;
  job?: { id?: number | string; job_id?: number | string; title?: string };
}

export interface VisitRecord {
  id?: string;
  title: string;
  instructions?: string;
  /** Resolved members for UI; API payloads may map to ids only. */
  user_ids: VisitAssignee[] | number[];
  is_schedule_later: boolean;
  start_date: string;
  end_date: string;
  is_any_time: boolean;
  start_time: string;
  end_time: string;
  reminder: number | null;
  status_key?: number;
  status_value?: string;
  completed_at?: string | null;
  users?: VisitAssignee[];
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
    title: "",
    instructions: "",
    user_ids: [],
    is_schedule_later: false,
    start_date: new Date().toISOString().split("T")[0],
    end_date: new Date().toISOString().split("T")[0],
    is_any_time: true,
    start_time: "",
    end_time: "",
    reminder: null,
    // repeated: false,
    // repeat_every: "week",
    // repeat_mode: "after",
    // "ends-after": "",
    // "ends-at": "",
    // is_completed: false,
    // completed_at: null,
  };
}
