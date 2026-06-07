import { parseAddRequestNavigationPrefill } from "@/modules/requests/components/addRequest/navigationPrefill";
import type { AddRequestFormLocationState } from "@/modules/requests/types";

/** Client/property prefill when opening `/jobs/new` from client or property views. */
export type AddJobFormLocationState = AddRequestFormLocationState;

export function parseAddJobNavigationPrefill(
  locationState: unknown,
  searchParams: URLSearchParams,
): AddJobFormLocationState | null {
  return parseAddRequestNavigationPrefill(locationState, searchParams);
}
