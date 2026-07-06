import { parseAddRequestNavigationPrefill } from "@/modules/requests/components/addRequest/navigationPrefill";
import type { AddRequestFormLocationState } from "@/modules/requests/types";

export type AddQuoteFormLocationState = AddRequestFormLocationState;

export type AddQuoteFormNavigationState = AddRequestFormLocationState & {
  quoteTemplateId?: number;
  similarQuotePrefill?: SimilarQuoteNavigationPrefill;
};

export interface SimilarQuoteNavigationPrefill {
  clientId: string;
  propertyId: string;
  clientName?: string;
  propertyDisplayText?: string;
}

export function resolveSimilarQuoteNavigationPrefill(
  locationState: unknown,
): SimilarQuoteNavigationPrefill | null {
  const state = locationState as AddQuoteFormNavigationState | null;
  const prefill = state?.similarQuotePrefill;
  if (!prefill) return null;

  const clientId = String(prefill.clientId ?? "").trim();
  const propertyId = String(prefill.propertyId ?? "").trim();
  if (!clientId || !propertyId) return null;

  return {
    clientId,
    propertyId,
    ...(prefill.clientName?.trim()
      ? { clientName: prefill.clientName.trim() }
      : {}),
    ...(prefill.propertyDisplayText?.trim()
      ? { propertyDisplayText: prefill.propertyDisplayText.trim() }
      : {}),
  };
}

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

export function resolveSourceQuoteId(
  searchParams: URLSearchParams,
): number | null {
  const fromQuery = searchParams.get("source_quote_id")?.trim();
  if (!fromQuery) return null;
  const parsed = Number(fromQuery);
  if (Number.isFinite(parsed) && parsed > 0) return Math.trunc(parsed);
  return null;
}

export function parseAddQuoteNavigationPrefill(
  locationState: unknown,
  searchParams: URLSearchParams,
): AddQuoteFormLocationState | null {
  if (resolveQuoteTemplateId(searchParams, locationState) != null) {
    return null;
  }
  if (resolveSourceQuoteId(searchParams) != null) {
    return null;
  }
  return parseAddRequestNavigationPrefill(locationState, searchParams);
}
