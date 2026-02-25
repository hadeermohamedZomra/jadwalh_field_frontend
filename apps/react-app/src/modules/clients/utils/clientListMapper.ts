import type { ClientListItemApi } from "@/services/types";
import type { Client } from "../types";
import type { StatusBadgeStatus } from "@jadwalh-field/ui";

const STATUS_VALUE_MAP: Record<string, StatusBadgeStatus> = {
  lead: "lead",
  active: "client",
  client: "client",
  archived: "archived",
};

function statusValueToBadgeStatus(statusValue: string): StatusBadgeStatus {
  const key = statusValue?.toLowerCase().trim() ?? "";
  return STATUS_VALUE_MAP[key] ?? "client";
}

function formatRelativeDate(dateStr: string): string {
  try {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins} Minute${diffMins !== 1 ? "s" : ""} ago`;
    if (diffHours < 24) return `${diffHours} Hour${diffHours !== 1 ? "s" : ""} ago`;
    if (diffDays < 7) return `${diffDays} Day${diffDays !== 1 ? "s" : ""} ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} Week${Math.floor(diffDays / 7) !== 1 ? "s" : ""} ago`;
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  } catch {
    return dateStr;
  }
}

export function mapClientListItemToClient(item: ClientListItemApi): Client {
  const name = [item.first_name, item.last_name].filter(Boolean).join(" ") || "—";
  return {
    id: String(item.id),
    name,
    subtitle: item.company_name ?? undefined,
    status: statusValueToBadgeStatus(item.status_value),
    lastActiveAt: item.created_at,
    lastActivityLabel: formatRelativeDate(item.created_at),
    addressCount: item.number_of_addresses,
  };
}
