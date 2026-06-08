import type { AddRequestFormLocationState } from "@/modules/requests/types";

export function parseAddRequestNavigationPrefill(
  locationState: unknown,
  searchParams: URLSearchParams,
): AddRequestFormLocationState | null {
  if (!locationState && !searchParams.get("client_id")) return null;

  const fromState = locationState as AddRequestFormLocationState | null;
  const clientFromQuery = Number(searchParams.get("client_id"));
  const propertyFromQuery = Number(searchParams.get("property_id"));

  const clientId =
    fromState?.clientId ??
    (Number.isFinite(clientFromQuery) && clientFromQuery > 0
      ? clientFromQuery
      : undefined);

  const propertyId =
    fromState?.propertyId ??
    (Number.isFinite(propertyFromQuery) && propertyFromQuery > 0
      ? propertyFromQuery
      : undefined);

  const hasAnyPrefill =
    clientId != null ||
    fromState?.titlePrefill?.trim() ||
    fromState?.instructionsPrefill?.trim() ||
    (Array.isArray(fromState?.assignedUserIds) && fromState.assignedUserIds.length > 0) ||
    fromState?.schedulePrefill ||
    (Array.isArray(fromState?.lineItemsPrefill) && fromState.lineItemsPrefill.length > 0);

  if (!hasAnyPrefill) return null;

  return {
    ...(clientId != null ? { clientId } : {}),
    ...(propertyId != null ? { propertyId } : {}),
    ...(fromState?.clientName?.trim()
      ? { clientName: fromState.clientName.trim() }
      : {}),
    ...(fromState?.propertyDisplayText?.trim()
      ? { propertyDisplayText: fromState.propertyDisplayText.trim() }
      : {}),
    ...(fromState?.titlePrefill?.trim()
      ? { titlePrefill: fromState.titlePrefill.trim() }
      : {}),
    ...(fromState?.instructionsPrefill?.trim()
      ? { instructionsPrefill: fromState.instructionsPrefill.trim() }
      : {}),
    ...(Array.isArray(fromState?.assignedUserIds) && fromState.assignedUserIds.length > 0
      ? { assignedUserIds: fromState.assignedUserIds }
      : {}),
    ...(fromState?.schedulePrefill ? { schedulePrefill: fromState.schedulePrefill } : {}),
    ...(Array.isArray(fromState?.lineItemsPrefill) && fromState.lineItemsPrefill.length > 0
      ? { lineItemsPrefill: fromState.lineItemsPrefill }
      : {}),
  };
}
