import type { VisitRecord } from "@/modules/CommonTabs/visitsTab/types";
import { normalizeAssignees } from "@/modules/CommonTabs/visitsTab/visitListUtils";
import { mapApiTeamReminderToForm } from "@/services/jobs-service";
import type { ServiceRequestViewApi } from "@/services/types";
import { apiDateStringToIsoDate } from "@/utils/date";

/**
 * Map GET `/service-requests/:id` (show) body into a {@link VisitRecord} for VisitModal.
 */
export function mapServiceRequestShowToVisitRecord(
  data: ServiceRequestViewApi,
): VisitRecord {
  const assessments = data.assessments;
  const userIds = normalizeAssignees(
    assessments?.users ??
      assessments?.user_ids ??
      data.user_ids,
  );
  const reminderRaw =
    assessments?.reminder_key ??
    assessments?.reminder ??
    (data as { reminder?: unknown }).reminder;
  const reminderNum = mapApiTeamReminderToForm(reminderRaw);

  return {
    id: String(data.id ?? "").trim() || undefined,
    title: String(data.title ?? "").trim(),
    instructions: String(assessments?.instructions ?? "").trim(),
    user_ids: userIds,
    is_schedule_later: Boolean(assessments?.is_schedule_later),
    start_date: apiDateStringToIsoDate(assessments?.start_date ?? undefined),
    end_date: apiDateStringToIsoDate(assessments?.end_date ?? undefined),
    is_any_time: Boolean(assessments?.is_any_time),
    start_time: String(assessments?.start_time ?? "").trim(),
    end_time: String(assessments?.end_time ?? "").trim(),
    reminder: Number.isFinite(reminderNum) ? reminderNum : null,
  };
}
