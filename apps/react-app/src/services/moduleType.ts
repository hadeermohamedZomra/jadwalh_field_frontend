export type ModuleType = "client" | "service_request" | "job" | "quote";

export const MODULE = {
  CLIENT: "client",
  SERVICE_REQUEST: "service_request",
  JOB: "job",
  QUOTE: "quote",
} as const;

export function scopedModuleParams(
  module: ModuleType,
  id: string,
): Record<string, string> {
  if (module === MODULE.JOB) {
    return { job_id: id };
  }
  if (module === MODULE.SERVICE_REQUEST) {
    return { service_request_id: id };
  }
  return {};
}
