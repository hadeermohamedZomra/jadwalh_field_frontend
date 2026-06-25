import type { VisitAssignee, VisitRecord } from "@/modules/CommonTabs/visitsTab/types";
import { noteRelatedLinksToApiRecord } from "@/modules/requests/components/note/noteRelatedLinks";
import { productLineTotal } from "@/modules/requests/components/addRequest/moneyRounding";
import {
  resolveCatalogProductId,
  resolvePrivateName,
  resolveProductLineDisplayTitle,
} from "@/modules/requests/components/productService/productLineSerialization";
import { resolvePrivateLineItemType } from "@/utils/private-line-item-type";
import { mapJobTeamReminderToApi } from "@/services/jobs-service";
import type { CreateServiceRequestPayload } from "@/services/request-service";
import { extractServiceRequestEditIds } from "@/services/request-service";
import type { ServiceRequestViewApi } from "@/services/types";
import { mapNoteApiRelatedLinks } from "@/modules/requests/components/note/noteRelatedLinks";

function toBoolean(value: unknown): boolean {
  if (value === true || value === 1 || value === "1") return true;
  return false;
}

function formatDateForApi(val: string | Date | undefined): string {
  if (val == null || val === "") return "";
  if (typeof val === "string") return val;
  if (val instanceof Date) return val.toISOString().slice(0, 10);
  return "";
}

function formatTimeForApi(val: string | Date | undefined): string {
  if (val == null || val === "") return "";
  if (typeof val === "string") return val;
  if (val instanceof Date) {
    const h = val.getHours().toString().padStart(2, "0");
    const m = val.getMinutes().toString().padStart(2, "0");
    return `${h}:${m}`;
  }
  return "";
}

function assigneeIdsFromVisitRecord(
  userIds: VisitAssignee[] | number[],
): number[] {
  return userIds
    .map((entry) => {
      if (typeof entry === "number") return entry;
      return Number(entry.id);
    })
    .filter((id) => !Number.isNaN(id));
}

/**
 * Builds a full service-request update payload from show data, merging assessment
 * fields edited via {@link VisitRecord} (used by calendar request edit in VisitModal).
 */
export function buildRequestAssessmentUpdatePayload(
  showData: ServiceRequestViewApi,
  visitRecord: VisitRecord,
  requestId: string | number,
  titleOverride?: string,
): CreateServiceRequestPayload {
  const { clientId, addressId } = extractServiceRequestEditIds(showData);
  const clientIdNum = clientId ?? 0;
  const addressIdNum = addressId ?? 0;
  const userIds = assigneeIdsFromVisitRecord(visitRecord.user_ids ?? []);
  const reminderNum = mapJobTeamReminderToApi(visitRecord.reminder ?? 0);
  const requestIdNum = Number(requestId);
  const title = (titleOverride ?? visitRecord.title ?? "").trim();
  const emailTeamWhenAssigned = Boolean(
    showData.assessments?.is_send_email_for_users,
  );

  return {
    title,
    client_id: clientIdNum,
    property_id: addressIdNum,
    address_id: addressIdNum,
    overview_details: showData.overview_details?.trim() ?? "",
    attachments: [],
    status: showData.status_key,
    instructions: visitRecord.instructions?.trim() ?? "",
    start_date: formatDateForApi(visitRecord.start_date),
    start_time: formatTimeForApi(visitRecord.start_time),
    end_date: formatDateForApi(visitRecord.end_date),
    end_time: formatTimeForApi(visitRecord.end_time),
    schedule_later: visitRecord.is_schedule_later,
    schedule_anytime: visitRecord.is_any_time,
    is_schedule_later: visitRecord.is_schedule_later ? 1 : 0,
    is_any_time: visitRecord.is_any_time ? 1 : 0,
    email_team_when_assigned: emailTeamWhenAssigned,
    is_send_email_for_users: emailTeamWhenAssigned ? 1 : 0,
    assigned_team_member_ids: userIds,
    user_ids: userIds,
    team_reminder: String(reminderNum),
    has_assessment: toBoolean(showData.has_assessment) ? 1 : 0,
    reminder: reminderNum,
    notes: (showData.notes ?? []).map((n) => {
      const text = n.details?.trim() ?? "";
      const row: CreateServiceRequestPayload["notes"][number] = {
        content: text,
        details: text,
        attachments: [],
      };
      if (n.id != null) row.id = Number(n.id);
      const related = mapNoteApiRelatedLinks(
        (n as { related_links?: unknown }).related_links,
      );
      if (related != null) {
        row.related_links = noteRelatedLinksToApiRecord(related) ?? {};
      }
      return row;
    }),
    products: (showData.products ?? []).map((p, i) => {
      const item = p as Record<string, unknown>;
      const qty = Number(item.quantity) || 0;
      const unitPrice = Number(item.unit_price) || 0;
      const unitCost = Number(item.unit_cost) || 0;
      const markUp = Number(item.markup ?? item.mark_up) || 0;
      const catalogProductId = resolveCatalogProductId(item) ?? 0;
      const privateName = resolvePrivateName(item);
      const isPrivate =
        toBoolean(item.is_private) ||
        (catalogProductId === 0 && privateName !== "");
      const productTitle = resolveProductLineDisplayTitle(item);
      const row: CreateServiceRequestPayload["products"][number] = {
        service_request_id: Number.isFinite(requestIdNum) ? requestIdNum : 0,
        title: productTitle,
        description: typeof item.description === "string" ? item.description : "",
        quantity: qty,
        unit_cost: unitCost,
        markup: markUp,
        unit_price: unitPrice,
        total: productLineTotal(qty, unitPrice),
        attachments: [],
        ...(isPrivate
          ? {
              name: privateName || productTitle,
              is_private: true,
              item_type: resolvePrivateLineItemType(
                item.item_type ?? item.item_type_key,
                1,
              ),
            }
          : catalogProductId > 0
            ? { product_id: catalogProductId }
            : {}),
      };
      void i;
      return row;
    }),
  };
}
