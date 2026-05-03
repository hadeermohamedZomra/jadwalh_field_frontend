import type { StatusBadgeStatus } from "@jadwalh-field/ui";
import { dayjs, formatDateWithRegionalPattern } from "@/utils/date";
import {
  createEmptyVisit,
  type VisitAssignee,
  type VisitRecord,
  type VisitStatusKey,
} from "./types";

export type { VisitRecord, VisitStatusKey };

export function truthyFlag(value: unknown): boolean {
  return (
    value === true ||
    value === 1 ||
    value === "1" ||
    String(value).toLowerCase() === "true"
  );
}

export function formatTimeFromProfile(
  value: string,
  timeFormat?: string,
): string {
  const raw = String(value ?? "").trim();
  if (!raw) return "";
  const match = /^(\d{1,2}):(\d{2})$/.exec(raw);
  if (!match) return raw;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return raw;
  const fmt = String(timeFormat ?? "")
    .trim()
    .toLowerCase();
  const use12Hour =
    fmt.includes("12") ||
    fmt.includes("hh") ||
    fmt.includes("am") ||
    fmt.includes("pm") ||
    fmt.includes("a");
  const hh = String(hour % 12 || 12).padStart(2, "0");
  const mm = String(minute).padStart(2, "0");
  if (use12Hour) {
    return `${hh}:${mm} ${hour >= 12 ? "PM" : "AM"}`;
  }
  return `${String(hour).padStart(2, "0")}:${mm}`;
}

function parseDate(value: string): dayjs.Dayjs | null {
  const s = String(value ?? "").trim();
  if (!s) return null;
  const parsed = dayjs(s);
  return parsed.isValid() ? parsed : null;
}

function parseAssessmentDate(raw: unknown): string {
  return typeof raw === "string" && raw.trim() ? raw.trim() : "";
}

function displayNameFromAssigneeRecord(
  rec: Record<string, unknown>,
  index: number,
): string {
  const direct = String(
    rec.name ??
      rec.full_name ??
      rec.fullName ??
      rec.display_name ??
      rec.user_name ??
      rec.username ??
      "",
  ).trim();
  if (direct) return direct;
  const first = String(rec.first_name ?? rec.firstName ?? "").trim();
  const last = String(rec.last_name ?? rec.lastName ?? "").trim();
  const fromParts = `${first} ${last}`.trim();
  if (fromParts) return fromParts;
  const email = String(rec.email ?? "").trim();
  if (email) return email;
  return `Member ${index + 1}`;
}

export function normalizeAssignees(raw: unknown): VisitAssignee[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((member, index) => {
      if (member && typeof member === "object") {
        const rec = member as Record<string, unknown>;
        const name = displayNameFromAssigneeRecord(rec, index);
        return {
          id: String(
            rec.id ?? rec.user_id ?? rec.userId ?? rec.member_id ?? index + 1,
          ),
          name,
          imageUrl:
            typeof rec.imageUrl === "string"
              ? rec.imageUrl
              : typeof rec.image_url === "string"
                ? rec.image_url
                : undefined,
        };
      }
      // Primitives: API sends `[1, 5, 12]` (user ids) — id must be the value, not the array index.
      const id = String(member ?? "").trim();
      if (!id) {
        return { id: "", name: "" };
      }
      return { id, name: id };
    })
    .filter(
      (member) =>
        member.id.length > 0 && member.name.trim().length > 0,
    );
}

/**
 * Map GET `.../visits/:id` (show) body into a {@link VisitRecord} for the add/edit form.
 */
export function mapVisitShowApiToRecord(raw: unknown): VisitRecord {
  const r = (raw ?? {}) as Record<string, unknown>;
  const userIds = normalizeAssignees(
    r.assigned_team_member_ids ?? r.team_members ?? r.users ?? r.user_ids,
  );
  const id = String(r.id ?? "").trim();
  const start = parseAssessmentDate(r.start_date);
  const end = parseAssessmentDate(r.end_date);
  const startTime = parseAssessmentDate(r.start_time);
  const endTime = parseAssessmentDate(r.end_time);
  const reminderRaw = r.reminder_key;
  const reminderNum =
    reminderRaw == null || String(reminderRaw).trim() === ""
      ? null
      : Number(reminderRaw);
  return {
    id: id || undefined,
    title: String(r.title ?? r.name ?? "").trim(),
    instructions: String(r.instructions ?? r.description ?? "").trim(),
    user_ids: userIds,
    is_schedule_later: truthyFlag(r.is_schedule_later),
    start_date: start,
    end_date: end || start,
    is_any_time: truthyFlag(r.is_any_time),
    start_time: startTime,
    end_time: endTime,
    reminder: Number.isFinite(reminderNum) ? reminderNum : null,
  };
}

export function normalizeVisit(source: unknown, index: number): VisitRecord {
  const raw = (source ?? {}) as Record<string, unknown>;
  const scheduledAt = parseAssessmentDate(raw.scheduledAt ?? raw.scheduled_at);
  const startDate =
    parseAssessmentDate(raw.startDate ?? raw.start_date) ||
    (scheduledAt ? scheduledAt.slice(0, 10) : "");
  const endDate = parseAssessmentDate(raw.endDate ?? raw.end_date) || startDate;
  const startTime =
    parseAssessmentDate(raw.startTime ?? raw.start_time) ||
    (scheduledAt ? scheduledAt.slice(11, 16) : "");
  const endTime = parseAssessmentDate(raw.endTime ?? raw.end_time);

  return {
    ...createEmptyVisit(),
    id: String(raw.id ?? raw.visitId ?? raw.visit_id ?? `visit-${index + 1}`),
    title:
      String(raw.title ?? raw.name ?? raw.subject ?? "Visit").trim() ||
      `Visit ${index + 1}`,
    instructions: String(raw.instructions ?? raw.description ?? "").trim(),
    user_ids: normalizeAssignees(
      raw.user_ids ?? raw.users ?? raw.team_members ?? raw.assigned_team_member_ids,
    ),
    is_schedule_later: truthyFlag(raw.is_schedule_later),
    start_date: startDate,
    end_date: endDate,
    is_any_time:
      truthyFlag(raw.is_any_time),
    start_time: startTime,
    end_time: endTime,
    // repeated:
    //   truthyFlag(raw.repeated) ||
    //   truthyFlag(raw.isRepeated) ||
    //   truthyFlag(raw.is_repeated),
    // repeatEvery: String(raw.repeatEvery ?? raw.repeat_every ?? "week").trim() || "week",
    // repeatMode:
    //   String(raw.repeatMode ?? raw.repeat_mode ?? "").toLowerCase() === "at"
    //     ? "at"
    //     : "after",
    // "ends-after": String(raw.endsAfter ?? raw.ends_after ?? "").trim(),
    // "ends-at": String(raw.endsAt ?? raw.ends_at ?? "").trim(),
  };
}

/** Status for display + sorting (not completed: by date range vs today). */
export function deriveVisitStatus(visit: VisitRecord): VisitStatusKey {
  if (visit.status_key === 1) return "completed";
  if (!visit.start_date?.trim() && !visit.end_date?.trim())
    return "unscheduled";

  const todayStart = dayjs().startOf("day");
  const todayEnd = dayjs().endOf("day");
  const start = (
    parseDate(visit.start_date || visit.end_date) ?? todayStart
  ).startOf("day");
  const end = (parseDate(visit.end_date || visit.start_date) ?? todayEnd).endOf(
    "day",
  );

  if (end.isBefore(todayStart, "day")) return "overdue";
  if (start.isAfter(todayEnd, "day")) return "upcoming";
  return "today";
}

export function sortVisits(a: VisitRecord, b: VisitRecord): number {
  const statusA = deriveVisitStatus(a);
  const statusB = deriveVisitStatus(b);
  if (statusA === "completed" && statusB !== "completed") return 1;
  if (statusB === "completed" && statusA !== "completed") return -1;

  const unscheduledA = statusA === "unscheduled";
  const unscheduledB = statusB === "unscheduled";
  if (unscheduledA && !unscheduledB) return 1;
  if (unscheduledB && !unscheduledA) return -1;

  const dateA = parseDate(a.start_date || a.end_date) ?? dayjs(0);
  const dateB = parseDate(b.start_date || b.end_date) ?? dayjs(0);
  if (dateA.valueOf() !== dateB.valueOf()) {
    return dateA.valueOf() - dateB.valueOf();
  }
  return a.title.localeCompare(b.title);
}

/**
 * Maps visit list API `status_key` (`VisitsStatusEnum`) to `StatusBadge` variants.
 * Not the same as client list `status_key` (0/1/2 lead/active/blocked).
 */
export function visitBadgeStatus(statusKey: unknown): StatusBadgeStatus {
  const n =
    typeof statusKey === "number" && Number.isFinite(statusKey)
      ? Math.trunc(statusKey)
      : typeof statusKey === "string" && /^-?\d+$/.test(String(statusKey).trim())
        ? parseInt(String(statusKey).trim(), 10)
        : NaN;
  switch (n) {
    case 0:
      return "pending"; // incomplete — warm tint, not client “active” green
    case 1:
      return "overdue";
    case 2:
      return "today";
    case 3:
      return "unscheduled";
    case 4:
      return "upcoming";
    case 5:
      return "converted"; // completed — success green
    default:
      return "unscheduled";
  }
}

/** Badge styles aligned with visits list design (overdue red, today/upcoming orange, completed green). */
export function visitStatusBadgeClass(status: VisitStatusKey): string {
  const map: Record<VisitStatusKey, string> = {
    overdue: "bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]",
    today: "bg-[#FFF7ED] text-[#C2410C] border-[#FDBA74]",
    upcoming: "bg-[#FFF7ED] text-[#EA580C] border-[#FED7AA]",
    unscheduled: "bg-[#F3F4F6] text-[#6B7280] border-[#E5E7EB]",
    completed: "bg-[#ECFDF5] text-[#16A34A] border-[#BBF7D0]",
  };
  return map[status];
}

export function formatVisitSchedulePrimaryLine(
  visit: VisitRecord,
  opts: {
    locale: "en" | "ar";
    dateFormat?: string;
    timeFormat?: string;
    unscheduledLabel: string;
    scheduleLaterLabel: string;
  },
): string {
  if (!visit.start_date?.trim() && !visit.end_date?.trim()) {
    return opts.unscheduledLabel;
  }
  if (visit.is_schedule_later) {
    return opts.scheduleLaterLabel;
  }
  const d = parseDate(visit.start_date || visit.end_date);
  if (!d) return opts.unscheduledLabel;

  const dateStr = formatDateWithRegionalPattern(
    d.toDate(),
    opts.dateFormat,
    opts.locale,
  );
  if (visit.is_any_time) {
    return `${dateStr}`;
  }
  const st = formatTimeFromProfile(visit.start_time, opts.timeFormat);
  const et = formatTimeFromProfile(visit.end_time, opts.timeFormat);
  if (st && et) return `${dateStr}, ${st} – ${et}`;
  if (st) return `${dateStr}, ${st}`;
  return dateStr;
}
