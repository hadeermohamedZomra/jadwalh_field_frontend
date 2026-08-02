import type { ClientListItemApi } from "@/services/types";

export interface ClientCardOption {
  id: number;
  title?: string;
  firstName: string;
  lastName: string;
  statusKey: number;
  statusLabel: string;
  displayName: string;
}

export function clientListItemToCardOption(
  client: ClientListItemApi,
): ClientCardOption {
  const title =
    client.title_key && client.title_key !== 0
      ? client.title_value?.trim() || undefined
      : undefined;
  const firstName = client.first_name?.trim() ?? "";
  const lastName = client.last_name?.trim() ?? "";
  const personal = [firstName, lastName].filter(Boolean).join(" ").trim();
  const displayName =
    [title, personal].filter(Boolean).join(" ").trim() ||
    client.company_name?.trim() ||
    String(client.id);

  return {
    id: client.id,
    title,
    firstName,
    lastName,
    statusKey: client.status_key,
    statusLabel: client.status_value?.trim() || "",
    displayName,
  };
}
