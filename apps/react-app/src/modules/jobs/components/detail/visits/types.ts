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
  assign_to: VisitAssignee[];
  scheduleLater: boolean;
  startDate: string;
  endDate: string;
  anytime: boolean;
  startTime: string;
  endTime: string;
  repeated: boolean;
  repeatEvery: string;
  repeatMode: string;
  "ends-after": string;
  "ends-at": string;
  isCompleted: boolean;
  completedAt?: string | null;
}

export const VISIT_REPEAT_OPTIONS: SearchableSelectOption[] = [
  { value: "1", text: "Day" },
  { value: "2", text: "Week" },
  { value: "3", text: "Month" },
  { value: "4", text: "Year" },
];

export function createEmptyVisit(): VisitRecord {
  return {
    id: `visit-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    title: "",
    instructions: "",
    assign_to: [],
    scheduleLater: false,
    startDate: "",
    endDate: "",
    anytime: false,
    startTime: "",
    endTime: "",
    repeated: false,
    repeatEvery: "week",
    repeatMode: "after",
    "ends-after": "",
    "ends-at": "",
    isCompleted: false,
    completedAt: null,
  };
}
