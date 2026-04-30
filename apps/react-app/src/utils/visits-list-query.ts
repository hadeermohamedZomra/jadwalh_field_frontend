/**
 * Query string for visit list GETs: `status=2&page=1` (no `[]` in the key).
 * Use as axios `paramsSerializer` for GET /visits.
 */
export type VisitsListQueryInput = {
  page?: number;
  search?: string;
  date?: string;
  /** Serialized as one or more `status` query parameters. */
  status?: number[];
  limit?: number;
};

export function serializeVisitsListQueryParams(
  params: VisitsListQueryInput | undefined,
): string {
  if (params == null || typeof params !== "object") return "";
  const sp = new URLSearchParams();
  if (params.page != null) {
    sp.set("page", String(params.page));
  }
  if (params.search != null && params.search !== "") {
    sp.set("search", String(params.search));
  }
  if (params.date != null && params.date !== "") {
    sp.set("date", String(params.date));
  }
  if (params.limit != null) {
    sp.set("limit", String(params.limit));
  }
  if (params.status != null && params.status.length > 0) {
    for (const s of params.status) {
      sp.append("status", String(s));
    }
  }
  return sp.toString();
}
