/** Query flag for Client Hub “Preview as Client” (must match next-app). */
export const CLIENT_HUB_PREVIEW_QUERY = "preview=1";

export function buildClientHubQuotePreviewUrl(
  origin: string,
  tenant: string,
  uuid: string,
): string {
  return `${origin.replace(/\/$/, "")}/${tenant}/clienthub/quotes/${encodeURIComponent(uuid)}?${CLIENT_HUB_PREVIEW_QUERY}`;
}
