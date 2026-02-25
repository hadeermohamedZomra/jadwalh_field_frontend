import type { ClientListItemApi } from "@/services/types";
import type { Client } from "../types";
import type { StatusBadgeStatus } from "@jadwalh-field/ui";

/** Map API status_key to badge status for client list colors. */
const STATUS_KEY_TO_BADGE: Record<number, StatusBadgeStatus> = {
  0: "inactive",  // غير نشط
  1: "active",    // نشط
  2: "pending",   // قيد الانتظار
  3: "blocked",   // محظور
};

function statusKeyToBadgeStatus(statusKey: number): StatusBadgeStatus {
  return STATUS_KEY_TO_BADGE[statusKey] ?? "active";
}

export function mapClientListItemToClient(item: ClientListItemApi): Client {
  const name = [item.first_name, item.last_name].filter(Boolean).join(" ") || "—";
  return {
    id: String(item.id),
    name,
    subtitle: item.company_name ?? undefined,
    status: statusKeyToBadgeStatus(item.status_key),
    statusKey: item.status_key,
    statusLabel: item.status_value?.trim() || "—",
    lastActiveAt: item.created_at ?? '',
    addressCount: item.number_of_addresses,
  };
}
