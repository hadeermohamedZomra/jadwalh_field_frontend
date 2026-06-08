/** Delete-confirmation impact for invoices (linked jobs count). */
export type InvoiceDeleteImpact = {
  linkedJobsCount?: number;
};

const NESTED_KEYS = [
  "delete_impact",
  "delete_info",
  "delete_confirmation",
  "deletion_summary",
  "invoice_deletion",
  "deletion",
] as const;

function toPositiveCount(v: unknown): number | undefined {
  if (typeof v === "number" && Number.isFinite(v)) {
    const n = Math.trunc(v);
    return n > 0 ? n : undefined;
  }
  if (typeof v === "string" && v.trim() !== "") {
    const n = Number.parseInt(v.trim(), 10);
    return Number.isFinite(n) && n > 0 ? n : undefined;
  }
  if (Array.isArray(v) && v.length > 0) return v.length;
  return undefined;
}

function pickLinkedJobsCount(obj: Record<string, unknown>): number | undefined {
  for (const key of [
    "jobs",
    "linked_jobs",
    "jobs_count",
    "linked_jobs_count",
    "job_count",
  ]) {
    const count = toPositiveCount(obj[key]);
    if (count != null) return count;
  }

  const jobId = Number(obj.job_id);
  if (Number.isFinite(jobId) && jobId > 0) return 1;

  return undefined;
}

function pickDeleteImpactObject(
  obj: Record<string, unknown>,
): InvoiceDeleteImpact | null {
  const linkedJobsCount = pickLinkedJobsCount(obj);
  if (linkedJobsCount == null) return null;
  return { linkedJobsCount };
}

/**
 * Extracts linked-jobs count from invoice delete-check / activities payloads.
 */
export function extractInvoiceDeleteImpact(
  raw: unknown,
): InvoiceDeleteImpact | null {
  if (raw == null || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;

  let best: InvoiceDeleteImpact | null = null;

  const tryObj = (obj: Record<string, unknown>) => {
    const picked = pickDeleteImpactObject(obj);
    if (picked?.linkedJobsCount != null) {
      best = {
        linkedJobsCount: Math.max(
          best?.linkedJobsCount ?? 0,
          picked.linkedJobsCount,
        ),
      };
    }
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

  return best?.linkedJobsCount != null && best.linkedJobsCount > 0
    ? best
    : null;
}
