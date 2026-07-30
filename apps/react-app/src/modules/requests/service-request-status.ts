import type { FilterMultiselectOption } from "@jadwalh-field/ui";
import type { StatusBadgeStatus } from "@jadwalh-field/ui";
import { JobsStatusEnum } from "@/modules/jobs/jobs-list-filters";

/** Mirrors backend `service_request_status_enum` (integer values). */
export const ServiceRequestStatusEnum = {
  Archived: 6,
  AssessmentComplete: 5,
  Converted: 7,
  New: 8,
  Overdue: 1,
  Today: 2,
  Unscheduled: 3,
  Upcoming: 4,
} as const;




export type ServiceRequestStatusKey =
  (typeof ServiceRequestStatusEnum)[keyof typeof ServiceRequestStatusEnum];

const LABEL_BY_KEY: Record<ServiceRequestStatusKey, string> = {
  1: "Archived",
  2: "Assessment Complete",
  3: "Converted",
  4: "New",
  5: "Overdue",
  6: "Today",
  7: "Unscheduled",
  8: "Upcoming",
};

/** Badge variant per enum value (colors defined in `StatusBadge`). */
const BADGE_BY_KEY: Record<ServiceRequestStatusKey, StatusBadgeStatus> = {
  1: "archived",
  2: "assessment_complete",
  3: "converted",
  4: "new",
  5: "overdue",
  6: "today",
  7: "unscheduled",
  8: "upcoming",
};

/** Fallback when `system/member/enums` has no service request status list (dev / e2e). */
export const SERVICE_REQUEST_STATUS_FILTER_OPTIONS: FilterMultiselectOption[] =
  (
    [
      ServiceRequestStatusEnum.Archived,
      ServiceRequestStatusEnum.AssessmentComplete,
      ServiceRequestStatusEnum.Converted,
      ServiceRequestStatusEnum.New,
      ServiceRequestStatusEnum.Overdue,
      ServiceRequestStatusEnum.Today,
      ServiceRequestStatusEnum.Unscheduled,
      ServiceRequestStatusEnum.Upcoming,
    ] as const
  ).map((key) => ({
    value: String(key),
    label: LABEL_BY_KEY[key],
  }));

type ApiEnumRow = {
  value?: string | number;
  key?: string | number;
  label?: string;
  name?: string;
  id?: string | number;
};

/**
 * Build status filter options from member enums (same array shape as `client_status_enums`).
 * Tries `service_request_status_enums`, then `service_request_status_enum` (array or key→value object).
 */
export function getServiceRequestStatusFilterOptionsFromEnums(
  enums: Record<string, unknown> | undefined | null,
): FilterMultiselectOption[] {
  const raw =
    (enums?.service_request_status_enums as unknown) ??
    (enums?.service_request_status_enum as unknown);

  if (Array.isArray(raw) && raw.length > 0) {
    const opts = raw
      .filter((o: ApiEnumRow | null) => o != null)
      .map((o: ApiEnumRow) => {
        const id = o.key ?? o.value ?? o.id;
        const label = o.label ?? o.name ?? String(id ?? "");
        return { value: String(id ?? ""), label };
      })
      .filter((o) => o.value !== "");
    return opts.sort(
      (a, b) => Number(a.value) - Number(b.value) || a.label.localeCompare(b.label),
    );
  }

  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    return Object.entries(raw as Record<string, number | string>)
      .map(([text, val]) => ({
        value: String(val),
        label: text.replace(/_/g, " "),
      }))
      .sort(
        (a, b) => Number(a.value) - Number(b.value) || a.label.localeCompare(b.label),
      );
  }

  return SERVICE_REQUEST_STATUS_FILTER_OPTIONS;
}

export interface ResolvedServiceRequestStatus {
  status: StatusBadgeStatus;
  statusKey: ServiceRequestStatusKey;
  statusLabel: string;
}

export interface ResolveServiceRequestStatusInput {
  status_key?: number | null;
  /** Localized label from API (e.g. Arabic). Also used to infer key when `status_key` is missing. */
  status_value?: string | number | null;
  /** Optional extra field on some payloads (checked after `status_value` for display). */
  status?: string | null;
}

/** True when `text` is only the integer enum id (e.g. `"4"`) matching `key` — not a human label. */
function isNumericKeyEcho(
  text: string,
  key: ServiceRequestStatusKey,
): boolean {
  const t = text.trim();
  if (!t) return false;
  const n = parseInt(t, 10);
  if (Number.isNaN(n) || String(n) !== t) return false;
  return n === key;
}

/** Prefer API-provided strings; fall back to English defaults when the item only echoes the numeric key. */
function pickStatusDisplayLabel(
  key: ServiceRequestStatusKey,
  input: ResolveServiceRequestStatusInput,
): string {
  const candidates: string[] = [];
  if (input.status_value != null && String(input.status_value).trim() !== "") {
    candidates.push(String(input.status_value).trim());
  }
  if (input.status != null && String(input.status).trim() !== "") {
    candidates.push(String(input.status).trim());
  }
  for (const c of candidates) {
    if (isNumericKeyEcho(c, key)) continue;
    return c;
  }
  return LABEL_BY_KEY[key];
}

function normalizeKey(
  statusKey: number | undefined | null,
  rawValue: string | number | undefined | null,
): ServiceRequestStatusKey | undefined {
  if (
    typeof statusKey === "number" &&
    statusKey >= 1 &&
    statusKey <= 8 &&
    Number.isInteger(statusKey)
  ) {
    return statusKey as ServiceRequestStatusKey;
  }
  if (rawValue == null || rawValue === "") return undefined;
  const n = parseInt(String(rawValue).trim(), 10);
  if (!Number.isNaN(n) && n >= 1 && n <= 8) {
    return n as ServiceRequestStatusKey;
  }
  return undefined;
}

/** Fallback when API returns a label string instead of an integer. */
function keyFromLabelString(raw: string): ServiceRequestStatusKey | undefined {
  const s = raw.trim().toLowerCase();
  if (!s) return undefined;
  if (s.includes("archiv")) return ServiceRequestStatusEnum.Archived;
  if (s.includes("assessment") && s.includes("complete"))
    return ServiceRequestStatusEnum.AssessmentComplete;
  if (s.includes("convert")) return ServiceRequestStatusEnum.Converted;
  if (s === "new" || /(?:^|\s)new(?:\s|$)/i.test(raw)) return ServiceRequestStatusEnum.New;
  if (s.includes("overdue")) return ServiceRequestStatusEnum.Overdue;
  if (s.includes("today")) return ServiceRequestStatusEnum.Today;
  if (s.includes("unschedul")) return ServiceRequestStatusEnum.Unscheduled;
  if (s.includes("upcoming")) return ServiceRequestStatusEnum.Upcoming;
  return undefined;
}

/**
 * Resolve list/detail API fields: badge color from `status_key` (or inferred key);
 * visible label from `status_value` / `status` when they are human text, else English defaults.
 */
export function resolveServiceRequestStatus(
  input: ResolveServiceRequestStatusInput,
): ResolvedServiceRequestStatus {
  const { status_key, status_value } = input;
  let key = normalizeKey(status_key, status_value);
  if (key == null && status_value != null) {
    key = keyFromLabelString(String(status_value));
  }
  if (key == null && input.status != null) {
    key = keyFromLabelString(String(input.status));
  }
  if (key != null) {
    return {
      status: BADGE_BY_KEY[key],
      statusKey: key,
      statusLabel: pickStatusDisplayLabel(key, input),
    };
  }
  const fallbackLabel =
    status_value != null && String(status_value).trim() !== ""
      ? String(status_value).trim()
      : input.status != null && String(input.status).trim() !== ""
        ? String(input.status).trim()
        : LABEL_BY_KEY[ServiceRequestStatusEnum.New];
  return {
    status: "new",
    statusKey: ServiceRequestStatusEnum.New,
    statusLabel: fallbackLabel,
  };
}

// --- Job status (`member/jobs` uses `JobsStatusEnum` 1–9; badge colors reuse existing `StatusBadge` variants) ---

export type JobStatusKey = (typeof JobsStatusEnum)[keyof typeof JobsStatusEnum];

export interface ResolvedJobStatus {
  status: StatusBadgeStatus;
  statusKey: JobStatusKey;
  statusLabel: string;
}

export interface ResolveJobStatusInput {
  status_key?: number | null;
  status_value?: string | number | null;
  status?: string | null;
}

const JOB_LABEL_BY_KEY: Record<JobStatusKey, string> = {
  [JobsStatusEnum.Late]: "Late",
  [JobsStatusEnum.Today]: "Today",
  [JobsStatusEnum.Upcoming]: "Upcoming",
  [JobsStatusEnum.Unscheduled]: "Unscheduled",
  [JobsStatusEnum["Requires Invoices"]]: "Requires invoices",
  [JobsStatusEnum.Active]: "Active",
  [JobsStatusEnum["On Hold"]]: "On hold",
  [JobsStatusEnum.Archived]: "Archived",
  [JobsStatusEnum["Action Required"]]: "Action required",
};

/** Maps each job enum to an existing badge palette (same tokens as requests where semantics align). */
const JOB_BADGE_BY_KEY: Record<JobStatusKey, StatusBadgeStatus> = {
  [JobsStatusEnum.Late]: "overdue",
  [JobsStatusEnum.Today]: "today",
  [JobsStatusEnum.Upcoming]: "upcoming",
  [JobsStatusEnum.Unscheduled]: "unscheduled",
  [JobsStatusEnum["Requires Invoices"]]: "pending",
  [JobsStatusEnum.Active]: "active",
  [JobsStatusEnum["On Hold"]]: "blocked",
  [JobsStatusEnum.Archived]: "archived",
  [JobsStatusEnum["Action Required"]]: "new",
};

function isNumericKeyEchoJob(text: string, key: JobStatusKey): boolean {
  const t = text.trim();
  if (!t) return false;
  const n = parseInt(t, 10);
  if (Number.isNaN(n) || String(n) !== t) return false;
  return n === key;
}

function pickJobStatusDisplayLabel(
  key: JobStatusKey,
  input: ResolveJobStatusInput,
): string {
  const candidates: string[] = [];
  if (input.status_value != null && String(input.status_value).trim() !== "") {
    candidates.push(String(input.status_value).trim());
  }
  if (input.status != null && String(input.status).trim() !== "") {
    candidates.push(String(input.status).trim());
  }
  for (const c of candidates) {
    if (isNumericKeyEchoJob(c, key)) continue;
    return c;
  }
  return JOB_LABEL_BY_KEY[key];
}

function normalizeJobStatusKey(
  statusKey: number | undefined | null,
  rawValue: string | number | undefined | null,
): JobStatusKey | undefined {
  if (
    typeof statusKey === "number" &&
    statusKey >= 1 &&
    statusKey <= 9 &&
    Number.isInteger(statusKey)
  ) {
    return statusKey as JobStatusKey;
  }
  if (rawValue == null || rawValue === "") return undefined;
  const n = parseInt(String(rawValue).trim(), 10);
  if (!Number.isNaN(n) && n >= 1 && n <= 9) {
    return n as JobStatusKey;
  }
  return undefined;
}

function keyFromJobLabelString(raw: string): JobStatusKey | undefined {
  const s = raw.trim().toLowerCase();
  if (!s) return undefined;
  if (s.includes("archiv")) return JobsStatusEnum.Archived;
  if (s.includes("hold")) return JobsStatusEnum["On Hold"];
  if (s.includes("invoice")) {
    return JobsStatusEnum["Requires Invoices"];
  }
  if (s.includes("action") && s.includes("required")) {
    return JobsStatusEnum["Action Required"];
  }
  if (s.includes("unschedul")) return JobsStatusEnum.Unscheduled;
  if (s.includes("upcoming")) return JobsStatusEnum.Upcoming;
  if (s.includes("today")) return JobsStatusEnum.Today;
  if (s.includes("late") || s.includes("overdue")) {
    return JobsStatusEnum.Late;
  }
  if (s.includes("active")) return JobsStatusEnum.Active;
  return undefined;
}

/**
 * Resolve job list/detail `status_key` / `status_value` to a `StatusBadge` variant and label.
 * Uses `JobsStatusEnum` (1–9), not `ServiceRequestStatusEnum`.
 */
export function resolveJobStatus(input: ResolveJobStatusInput): ResolvedJobStatus {
  const { status_key, status_value } = input;
  let key = normalizeJobStatusKey(status_key, status_value);
  if (key == null && status_value != null) {
    key = keyFromJobLabelString(String(status_value));
  }
  if (key == null && input.status != null) {
    key = keyFromJobLabelString(String(input.status));
  }
  if (key != null) {
    return {
      status: JOB_BADGE_BY_KEY[key],
      statusKey: key,
      statusLabel: pickJobStatusDisplayLabel(key, input),
    };
  }
  const fallbackLabel =
    status_value != null && String(status_value).trim() !== ""
      ? String(status_value).trim()
      : input.status != null && String(input.status).trim() !== ""
        ? String(input.status).trim()
        : JOB_LABEL_BY_KEY[JobsStatusEnum.Active];
  return {
    status: "active",
    statusKey: JobsStatusEnum.Active,
    statusLabel: fallbackLabel,
  };
}
