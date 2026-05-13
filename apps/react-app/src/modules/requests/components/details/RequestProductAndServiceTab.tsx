import { JobProductAndServiceTab } from "@/modules/jobs/components/detail/JobProductAndServiceTab";

/**
 * Request detail products / services — same UI and **same** `member/line-items` list as jobs,
 * with `module=service_request&module_id=...` (see `scopedModuleParams`).
 */
export function RequestProductAndServiceTab({
  requestId,
}: {
  requestId: string;
}) {
  return (
    <JobProductAndServiceTab jobId={requestId} moduleType="service_request" />
  );
}
