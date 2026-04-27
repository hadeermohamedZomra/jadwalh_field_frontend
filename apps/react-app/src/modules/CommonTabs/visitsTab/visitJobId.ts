import type { VisitRow } from "./types";

/**
 * Resolves the job id required for `GET .../member/jobs/:jobId/visits/view/:visitId` and related mutations.
 * Client/property visit lists pass `listJobId` as a client id — set `listJobIdIsParentJob` to false so we never
 * fall back to it when the row omits `job` / `job_id`.
 */
export function visitJobIdForApi(
  visit: VisitRow,
  listJobId: string,
  listJobIdIsParentJob: boolean,
): string | null {
  const row = visit as VisitRow & Record<string, unknown>;
  const nestedJob =
    row.job != null && typeof row.job === "object"
      ? (row.job as Record<string, unknown>)
      : null;
  const candidates = [
    row.job_id,
    row.jobId,
    row.parent_job_id,
    nestedJob?.id,
    nestedJob?.job_id,
  ];

  for (const candidate of candidates) {
    const value = String(candidate ?? "").trim();
    if (value && Number.isFinite(Number(value))) {
      return value;
    }
  }
  if (listJobIdIsParentJob && listJobId.trim() !== "") {
    return listJobId;
  }
  return null;
}
