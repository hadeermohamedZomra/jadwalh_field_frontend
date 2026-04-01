import type { ServiceRequestApi, ServiceRequestsListResponse } from "./types";

const defaultMemberListMeta = (): ServiceRequestsListResponse["meta"] => ({
  current_page: 1,
  last_page: 1,
  per_page: 15,
  total: 0,
});

/**
 * Normalizes member index payloads: `{ service_requests | jobs }`, Laravel `{ data, meta }`,
 * or nested `{ data: { data, current_page, ... } }`.
 *
 * @param namedListKey — Top-level array key for resource-specific wrappers (`service_requests` vs `jobs`).
 */
export function parseMemberPaginatedList(
  body: unknown,
  namedListKey: "service_requests" | "jobs",
): {
  rows: ServiceRequestApi[];
  meta: ServiceRequestsListResponse["meta"];
} {
  if (body == null) {
    return { rows: [], meta: defaultMemberListMeta() };
  }

  if (Array.isArray(body)) {
    const rows = body as ServiceRequestApi[];
    return {
      rows,
      meta: {
        current_page: 1,
        last_page: 1,
        per_page: Math.max(rows.length, 1),
        total: rows.length,
      },
    };
  }

  if (typeof body !== "object") {
    return { rows: [], meta: defaultMemberListMeta() };
  }

  const o = body as Record<string, unknown>;

  const named = o[namedListKey];
  if (Array.isArray(named)) {
    const rows = named as ServiceRequestApi[];
    return {
      rows,
      meta: {
        current_page: 1,
        last_page: 1,
        per_page: Math.max(rows.length, 1),
        total: rows.length,
      },
    };
  }

  if (Array.isArray(o.data)) {
    const rows = o.data as ServiceRequestApi[];
    if (o.meta && typeof o.meta === "object") {
      const m = o.meta as Record<string, unknown>;
      return {
        rows,
        meta: {
          current_page: Number(m.current_page) || 1,
          last_page: Number(m.last_page) || 1,
          per_page: Number(m.per_page) || 15,
          total: Number(m.total) || rows.length,
        },
      };
    }
    if (typeof o.current_page === "number") {
      return {
        rows,
        meta: {
          current_page: o.current_page,
          last_page: Number(o.last_page) || 1,
          per_page: Number(o.per_page) || 15,
          total: Number(o.total) || rows.length,
        },
      };
    }
    return {
      rows,
      meta: {
        current_page: 1,
        last_page: 1,
        per_page: 15,
        total: rows.length,
      },
    };
  }

  const inner = o.data;
  if (inner && typeof inner === "object" && !Array.isArray(inner)) {
    const inObj = inner as Record<string, unknown>;
    if (Array.isArray(inObj.data)) {
      const rows = inObj.data as ServiceRequestApi[];
      const meta: ServiceRequestsListResponse["meta"] =
        typeof inObj.current_page === "number"
          ? {
              current_page: inObj.current_page as number,
              last_page: Number(inObj.last_page) || 1,
              per_page: Number(inObj.per_page) || 15,
              total: Number(inObj.total) || rows.length,
            }
          : {
              current_page: 1,
              last_page: 1,
              per_page: 15,
              total: rows.length,
            };
      return { rows, meta };
    }
  }

  return { rows: [], meta: defaultMemberListMeta() };
}
