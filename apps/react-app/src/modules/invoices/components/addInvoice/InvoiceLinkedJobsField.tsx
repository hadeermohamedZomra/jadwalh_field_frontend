import { useMemo } from "react";
import { useIntl } from "react-intl";
import { Link } from "react-router-dom";
import type { Control } from "react-hook-form";
import { Controller } from "react-hook-form";
import type { AddInvoiceFormData } from "./constants";
import type { SelectedInvoiceJobLink } from "@/modules/invoices/types/invoice-selectable-job";

export interface InvoiceLinkedJobsFieldProps {
  jobs: SelectedInvoiceJobLink[];
  control: Control<AddInvoiceFormData>;
}

function formatJobNumberLabel(
  intl: ReturnType<typeof useIntl>,
  jobNumber: string,
): string {
  const num = jobNumber.trim().replace(/^#+/, "");
  return intl.formatMessage(
    { id: "invoices.form.linkedJobLabel" },
    { number: num },
  );
}

/** Read-only field showing linked jobs as comma-separated “Job #number” links. */
export function InvoiceLinkedJobsField({
  jobs,
  control,
}: InvoiceLinkedJobsFieldProps) {
  const intl = useIntl();

  const uniqueJobs = useMemo(() => {
    const seen = new Set<number>();
    return jobs.filter((job) => {
      if (seen.has(job.id)) return false;
      seen.add(job.id);
      return true;
    });
  }, [jobs]);

  if (uniqueJobs.length === 0) return null;

  return (
    <div className="flex w-full flex-col gap-1 mt-5">
      <label
        htmlFor="invoice-linked-jobs"
        className="text-sm font-medium text-[#374151]"
      >
        {intl.formatMessage({ id: "invoices.form.linkedJobs" })}
      </label>
      <Controller
        name="job_id"
        control={control}
        render={({ field }) => (
          <>
            <input type="hidden" {...field} value={field.value ?? ""} />
            <div
              id="invoice-linked-jobs"
              className="flex w-full flex-wrap items-center gap-x-0 gap-y-1 text-sm text-[#111827]"
              aria-readonly
            >
              {uniqueJobs.map((job, index) => {
                const label = formatJobNumberLabel(intl, job.jobNumber);
                return (
                  <span key={String(job.id)}>
                    {index > 0 ? (
                      <span className="text-[#6B7280]">, </span>
                    ) : null}
                    <Link
                      to={`/jobs/${job.id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-[#2563EB] underline hover:text-[#1D4ED8]"
                    >
                      {label}
                    </Link>
                  </span>
                );
              })}
            </div>
          </>
        )}
      />
    </div>
  );
}
