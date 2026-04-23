/**
 * Pre-formatted delete-confirmation lines from the API (GET view or delete-info).
 */
export type ClientDeleteImpact = {
  client_name?: string;
  addresses?: string;
  jobs_and_visits?: string;
  requests?: string;
};

const NESTED_KEYS = [
  "delete_impact",
  "delete_info",
  "delete_confirmation",
  "deletion_summary",
  "client_deletion",
  "deletion",
] as const;

function isNonEmptyString(v: unknown): v is string {
  return typeof v === "string" && v.trim() !== "";
}

/**
 * Picks an object that looks like delete-impact (string lines, not `addresses` as an array).
 */
function pickDeleteImpactObject(obj: Record<string, unknown>): ClientDeleteImpact | null {
  const client_name = obj.client_name;
  const jobs_and_visits =
    obj.jobs_and_visits ?? (obj as { jobsAndVisits?: unknown }).jobsAndVisits;
  const requests = obj.requests;
  const rawAddresses = obj.addresses;

  const addressesStr =
    isNonEmptyString(rawAddresses) ? rawAddresses : undefined;

  const hasLine =
    addressesStr != null ||
    isNonEmptyString(jobs_and_visits) ||
    isNonEmptyString(requests);

  const cname = isNonEmptyString(client_name) ? client_name.trim() : undefined;

  if (!hasLine && cname == null) return null;

  return {
    client_name: cname,
    addresses: addressesStr,
    jobs_and_visits: isNonEmptyString(jobs_and_visits)
      ? String(jobs_and_visits)
      : undefined,
    requests: isNonEmptyString(requests) ? String(requests) : undefined,
  };
}

/**
 * Merges partial objects: first defined string wins per key (later sources fill gaps).
 */
function mergeImpact(
  a: ClientDeleteImpact | null,
  b: ClientDeleteImpact | null,
): ClientDeleteImpact | null {
  if (a == null) return b;
  if (b == null) return a;
  return {
    client_name: a.client_name ?? b.client_name,
    addresses: a.addresses ?? b.addresses,
    jobs_and_visits: a.jobs_and_visits ?? b.jobs_and_visits,
    requests: a.requests ?? b.requests,
  };
}

/** `primary` overwrites per-field; missing fields are filled from `secondary`. */
export function coalesceClientDeleteImpact(
  primary: ClientDeleteImpact | null,
  secondary: ClientDeleteImpact | null,
): ClientDeleteImpact | null {
  return mergeImpact(primary, secondary);
}

/**
 * Extracts delete-confirmation text from a client view or delete-info JSON payload.
 * Handles: flat shape, nested under common keys, Laravel `{ data: { ... } }` first level.
 */
export function extractClientDeleteImpact(raw: unknown): ClientDeleteImpact | null {
  if (raw == null || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;

  let best: ClientDeleteImpact | null = null;

  const tryObj = (obj: Record<string, unknown>) => {
    const p = pickDeleteImpactObject(obj);
    if (p) best = mergeImpact(best, p);
  };

  tryObj(o);

  for (const k of NESTED_KEYS) {
    const n = o[k];
    if (n != null && typeof n === "object" && !Array.isArray(n)) {
      tryObj(n as Record<string, unknown>);
    }
  }

  if (o.data != null && typeof o.data === "object" && !Array.isArray(o.data)) {
    const inner = o.data as Record<string, unknown>;
    tryObj(inner);
    for (const k of NESTED_KEYS) {
      const n = inner[k];
      if (n != null && typeof n === "object" && !Array.isArray(n)) {
        tryObj(n as Record<string, unknown>);
      }
    }
  }

  return best;
}
