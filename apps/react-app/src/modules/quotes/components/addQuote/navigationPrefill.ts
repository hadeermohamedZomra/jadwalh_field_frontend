import { parseAddRequestNavigationPrefill } from "@/modules/requests/components/addRequest/navigationPrefill";
import type { AddRequestFormLocationState } from "@/modules/requests/types";

export type AddQuoteFormLocationState = AddRequestFormLocationState;

export type AddQuoteFormNavigationState = AddRequestFormLocationState & {
  quoteTemplateId?: number;
};

export function resolveQuoteTemplateId(
  searchParams: URLSearchParams,
  locationState: unknown,
): number | null {
  const fromQuery = searchParams.get("template_id")?.trim();
  if (fromQuery) {
    const parsed = Number(fromQuery);
    if (Number.isFinite(parsed) && parsed > 0) return Math.trunc(parsed);
  }

  const state = locationState as AddQuoteFormNavigationState | null;
  const fromState = state?.quoteTemplateId;
  if (fromState != null && Number.isFinite(fromState) && fromState > 0) {
    return Math.trunc(fromState);
  }

  return null;
}

export function parseAddQuoteNavigationPrefill(
  locationState: unknown,
  searchParams: URLSearchParams,
): AddQuoteFormLocationState | null {
  if (resolveQuoteTemplateId(searchParams, locationState) != null) {
    return null;
  }
  return parseAddRequestNavigationPrefill(locationState, searchParams);
}
