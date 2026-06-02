import type { AddRequestFormLocationState } from "@/modules/requests/types";

export function parseAddRequestNavigationPrefill(
  locationState: unknown,
  searchParams: URLSearchParams,
): AddRequestFormLocationState | null {
  const fromState = locationState as AddRequestFormLocationState | null;
  const clientFromQuery = Number(searchParams.get("client_id"));
  const propertyFromQuery = Number(searchParams.get("property_id"));

  const clientId =
    fromState?.clientId ??
    (Number.isFinite(clientFromQuery) && clientFromQuery > 0
      ? clientFromQuery
      : undefined);

  if (clientId == null || !Number.isFinite(clientId) || clientId <= 0) {
    return null;
  }

  const propertyId =
    fromState?.propertyId ??
    (Number.isFinite(propertyFromQuery) && propertyFromQuery > 0
      ? propertyFromQuery
      : undefined);

  return {
    clientId,
    ...(propertyId != null ? { propertyId } : {}),
    ...(fromState?.clientName?.trim()
      ? { clientName: fromState.clientName.trim() }
      : {}),
    ...(fromState?.propertyDisplayText?.trim()
      ? { propertyDisplayText: fromState.propertyDisplayText.trim() }
      : {}),
  };
}
