import type { ServiceRequestApi, ServiceRequestsListResponse } from "./types";

const defaultMemberListMeta = (): ServiceRequestsListResponse["meta"] => ({
  current_page: 1,
  last_page: 1,
  limit: 15,
  total: 0,
});

/**
 * Normalizes member index payloads: `{ service_requests | jobs | invoices }`, Laravel `{ data, meta }`,
 * or nested `{ data: { data, current_page, ... } }`.
 *
 * @param namedListKey — Top-level array key for resource-specific wrappers (`service_requests` vs `jobs` vs `invoices`).
 */
export function parseMemberPaginatedList<T = ServiceRequestApi>(
  body: unknown,
  namedListKey: "service_requests" | "jobs" | "invoices" | "quotes" | "credit_notes" | "receipt_vouchers",
): {
  rows: T[];
  meta: ServiceRequestsListResponse["meta"];
} {
  if (body == null) {
    return { rows: [], meta: defaultMemberListMeta() };
  }

  if (Array.isArray(body)) {
    const rows = body as T[];
    return {
      rows,
      meta: {
        current_page: 1,
        last_page: 1,
        limit: Math.max(rows.length, 1),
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
    const rows = named as T[];
    return {
      rows,
      meta: {
        current_page: 1,
        last_page: 1,
        limit: Math.max(rows.length, 1),
        total: rows.length,
      },
    };
  }

  if (Array.isArray(o.data)) {
    const rows = o.data as T[];
    if (o.meta && typeof o.meta === "object") {
      const m = o.meta as Record<string, unknown>;
      return {
        rows,
        meta: {
          current_page: Number(m.current_page) || 1,
          last_page: Number(m.last_page) || 1,
          limit:
            Number(m.limit ?? m.per_page ?? m.page_size) || 15,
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
          limit: Number(o.limit) || 15,
          total: Number(o.total) || rows.length,
        },
      };
    }
    return {
      rows,
      meta: {
        current_page: 1,
        last_page: 1,
        limit: 15,
        total: rows.length,
      },
    };
  }

  const inner = o.data;
  if (inner && typeof inner === "object" && !Array.isArray(inner)) {
    const inObj = inner as Record<string, unknown>;
    if (Array.isArray(inObj.data)) {
      const rows = inObj.data as T[];
      const meta: ServiceRequestsListResponse["meta"] =
        typeof inObj.current_page === "number"
          ? {
              current_page: inObj.current_page as number,
              last_page: Number(inObj.last_page) || 1,
              limit: Number(inObj.limit) || 15,
              total: Number(inObj.total) || rows.length,
            }
          : {
              current_page: 1,
              last_page: 1,
              limit: 15,
              total: rows.length,
            };
      return { rows, meta };
    }
  }

  return { rows: [], meta: defaultMemberListMeta() };
}

/**
 * Reads overview `stats` from member list payloads: top-level `stats` / `overview`,
 * nested `data.stats`, or `meta.stats`. Normalizes array payloads keyed by `status_key`.
 */
export function readMemberListStatsRaw(
  body: unknown,
): Record<string, unknown> | undefined {
  if (body == null || typeof body !== "object") return undefined;
  const o = body as Record<string, unknown>;

  const candidates: unknown[] = [o.stats, o.overview];
  if (o.meta && typeof o.meta === "object" && !Array.isArray(o.meta)) {
    const meta = o.meta as Record<string, unknown>;
    candidates.push(meta.stats, meta.overview);
  }
  if (o.data && typeof o.data === "object" && !Array.isArray(o.data)) {
    const d = o.data as Record<string, unknown>;
    candidates.push(d.stats, d.overview);
  }

  for (const candidate of candidates) {
    if (candidate && typeof candidate === "object" && !Array.isArray(candidate)) {
      return candidate as Record<string, unknown>;
    }
    if (Array.isArray(candidate)) {
      const normalized: Record<string, unknown> = {};
      for (const item of candidate) {
        if (item == null || typeof item !== "object") continue;
        const row = item as Record<string, unknown>;
        const count = row.count ?? row.total ?? row.value ?? row.quantity;
        if (count == null) continue;
        const keys = [
          row.status_key,
          row.statusKey,
          row.status,
          row.key,
          row.id,
          row.slug,
          row.label,
          row.name,
          row.status_value,
        ];
        for (const key of keys) {
          if (key != null && String(key).trim() !== "") {
            normalized[String(key).trim()] = count;
          }
        }
      }
      if (Object.keys(normalized).length > 0) return normalized;
    }
  }

  return undefined;
}
