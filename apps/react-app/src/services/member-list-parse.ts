import type { ServiceRequestApi, ServiceRequestsListResponse } from "./types";

const defaultMemberListMeta = (): ServiceRequestsListResponse["meta"] => ({
  current_page: 1,
  last_page: 1,
  limit: 15,
  total: 0,
});

/**
 * Normalize Laravel-style pagination fields from a meta object or response root.
 * Accepts `per_page` / string numbers; derives `last_page` from total/limit when missing.
 */
function parseMetaFromRecord(
  m: Record<string, unknown>,
  fallbackRowCount: number,
): ServiceRequestsListResponse["meta"] {
  const limit =
    Number(m.limit ?? m.per_page ?? m.page_size) ||
    Math.max(fallbackRowCount, 1) ||
    15;
  const total = Number(m.total) || fallbackRowCount;
  const current_page = Number(m.current_page) || 1;
  let last_page = Number(m.last_page) || 0;
  if (last_page < 1 && total > 0 && limit > 0) {
    last_page = Math.ceil(total / limit);
  }
  if (last_page < 1) {
    last_page = 1;
  }
  return { current_page, last_page, limit, total };
}

function hasPaginationHints(o: Record<string, unknown>): boolean {
  return (
    o.current_page != null ||
    o.last_page != null ||
    o.total != null ||
    o.per_page != null ||
    o.limit != null
  );
}

/**
 * Normalizes member index payloads: `{ service_requests | jobs | invoices }`, Laravel `{ data, meta }`,
 * or nested `{ data: { data, current_page, ... } }`.
 *
 * @param namedListKey — Top-level array key for resource-specific wrappers (`service_requests` vs `jobs` vs `invoices`).
 */
export function parseMemberPaginatedList<T = ServiceRequestApi>(
  body: unknown,
  namedListKey:
    | "service_requests"
    | "jobs"
    | "invoices"
    | "quotes"
    | "credit_notes"
    | "receipt_vouchers",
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
    if (o.meta && typeof o.meta === "object" && !Array.isArray(o.meta)) {
      return {
        rows,
        meta: parseMetaFromRecord(o.meta as Record<string, unknown>, rows.length),
      };
    }
    if (hasPaginationHints(o)) {
      return { rows, meta: parseMetaFromRecord(o, rows.length) };
    }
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
    if (o.meta && typeof o.meta === "object" && !Array.isArray(o.meta)) {
      return {
        rows,
        meta: parseMetaFromRecord(o.meta as Record<string, unknown>, rows.length),
      };
    }
    if (hasPaginationHints(o)) {
      return { rows, meta: parseMetaFromRecord(o, rows.length) };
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
      if (inObj.meta && typeof inObj.meta === "object" && !Array.isArray(inObj.meta)) {
        return {
          rows,
          meta: parseMetaFromRecord(
            inObj.meta as Record<string, unknown>,
            rows.length,
          ),
        };
      }
      if (hasPaginationHints(inObj)) {
        return { rows, meta: parseMetaFromRecord(inObj, rows.length) };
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
