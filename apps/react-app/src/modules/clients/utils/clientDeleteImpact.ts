/**
 * Delete-confirmation impact from the API: counts may be numbers or pre-formatted strings.
 */
export type ClientDeleteImpact = {
  client_name?: string;
  addresses?: string;
  visits?: string;
  jobs?: string;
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

/** String count/label, or a positive finite number. Zero / empty → no line. */
function toImpactString(v: unknown): string | undefined {
  if (v == null) return undefined;
  if (typeof v === "number" && Number.isFinite(v)) {
    if (v <= 0) return undefined;
    return String(v);
  }
  if (isNonEmptyString(v)) return v.trim();
  if (Array.isArray(v) && v.length > 0) return String(v.length);
  return undefined;
}

function hasImpactValue(v: unknown): boolean {
  if (v == null) return false;
  if (typeof v === "number" && Number.isFinite(v)) return v > 0;
  if (isNonEmptyString(v)) return true;
  if (Array.isArray(v)) return v.length > 0;
  return false;
}

/**
 * Picks an object that looks like delete-impact (string lines or numeric counts; optional `addresses` as array).
 */
function pickDeleteImpactObject(obj: Record<string, unknown>): ClientDeleteImpact | null {
  const client_name = obj.client_name;
  const jobs = obj.jobs;
  const visits = obj.visits;
  const requests = obj.requests;
  const addresses = obj.addresses;

  const addressesStr = toImpactString(addresses);
  const jobsStr = toImpactString(jobs);
  const visitsStr = toImpactString(visits);
  const requestsStr = toImpactString(requests);

  const hasLine =
    addressesStr != null ||
    hasImpactValue(jobs) ||
    hasImpactValue(visits) ||
    hasImpactValue(requests);

  const cname = isNonEmptyString(client_name) ? client_name.trim() : undefined;

  if (!hasLine && cname == null) return null;

  return {
    client_name: cname,
    addresses: addressesStr,
    jobs: jobsStr,
    visits: visitsStr,
    requests: requestsStr,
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
    jobs: a.jobs ?? b.jobs,
    visits: a.visits ?? b.visits,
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
