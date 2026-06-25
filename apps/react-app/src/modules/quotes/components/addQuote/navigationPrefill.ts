import { parseAddRequestNavigationPrefill } from "@/modules/requests/components/addRequest/navigationPrefill";
import type { AddRequestFormLocationState } from "@/modules/requests/types";

export type AddQuoteFormLocationState = AddRequestFormLocationState;

export function parseAddQuoteNavigationPrefill(
  locationState: unknown,
  searchParams: URLSearchParams,
): AddQuoteFormLocationState | null {
  return parseAddRequestNavigationPrefill(locationState, searchParams);
}
