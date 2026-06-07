import { Fragment, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useIntl } from "react-intl";
import {
  Modal,
  StatusBadge,
  SyncfusionCheckbox,
} from "@jadwalh-field/ui";
import type { InvoiceSelectableJob } from "@/modules/invoices/types/invoice-selectable-job";
import {
  buildInitialJobSelection,
  displayUninvoicedAmount,
  getRecurringJobSelectableVisits,
  uninvoicedColumnLabelKey,
} from "@/modules/invoices/utils/invoiceJobSelection";
import { formatCurrency } from "@/modules/requests/components/addRequest";
import { RecurringJobVisitInlineRow } from "./RecurringJobVisitInlineRow";
import { SelectJobsToInvoiceModalSkeleton } from "./SelectJobsToInvoiceModalSkeleton";

export interface SelectJobsToInvoiceModalProps {
  isOpen: boolean;
  clientName: string;
  jobs: InvoiceSelectableJob[];
  isLoading?: boolean;
  isApplying?: boolean;
  initialSelectedJobIds?: number[];
  onClose: () => void;
  onContinue: (selected: InvoiceSelectableJob[]) => void;
}

function cloneVisitSelection(
  source: Map<number, Set<number>>,
): Map<number, Set<number>> {
  const next = new Map<number, Set<number>>();
  for (const [jobId, visitIds] of source) {
    next.set(jobId, new Set(visitIds));
  }
  return next;
}

export function SelectJobsToInvoiceModal({
  isOpen,
  clientName,
  jobs,
  isLoading = false,
  isApplying = false,
  initialSelectedJobIds = [],
  onClose,
  onContinue,
}: SelectJobsToInvoiceModalProps) {
  const intl = useIntl();
  const initialSelectionSyncedRef = useRef(false);
  const [selectedJobIds, setSelectedJobIds] = useState<Set<number>>(
    () => new Set(),
  );
  const [selectedVisitIdsByJob, setSelectedVisitIdsByJob] = useState<
    Map<number, Set<number>>
  >(() => new Map());

  useLayoutEffect(() => {
    if (!isOpen) {
      initialSelectionSyncedRef.current = false;
      setSelectedJobIds(new Set());
      setSelectedVisitIdsByJob(new Map());
      return;
    }
    if (isLoading) return;
    if (initialSelectedJobIds.length === 0 || jobs.length === 0) return;

    const selection = buildInitialJobSelection(jobs, initialSelectedJobIds);
    if (selection.selectedJobIds.size === 0) return;

    if (initialSelectionSyncedRef.current) return;
    initialSelectionSyncedRef.current = true;
    setSelectedJobIds(new Set(selection.selectedJobIds));
    setSelectedVisitIdsByJob(cloneVisitSelection(selection.selectedVisitIdsByJob));
  }, [isOpen, isLoading, initialSelectedJobIds, jobs]);

  const isVisitChecked = (jobId: number, visitId: number) =>
    selectedVisitIdsByJob.get(jobId)?.has(visitId) ?? false;

  const isJobRowChecked = (job: InvoiceSelectableJob) => {
    const visits = getRecurringJobSelectableVisits(job);
    if (visits.length === 0) return selectedJobIds.has(job.id);
    const selectedVisits = selectedVisitIdsByJob.get(job.id);
    return (
      visits.length > 0 &&
      selectedVisits != null &&
      visits.every((visit) => selectedVisits.has(visit.id))
    );
  };

  const toggleJob = (job: InvoiceSelectableJob, checked: boolean) => {
    initialSelectionSyncedRef.current = true;
    const visits = getRecurringJobSelectableVisits(job);

    if (visits.length > 0) {
      setSelectedVisitIdsByJob((prev) => {
        const next = cloneVisitSelection(prev);
        if (checked) {
          next.set(job.id, new Set(visits.map((visit) => visit.id)));
        } else {
          next.delete(job.id);
        }
        return next;
      });
      setSelectedJobIds((prev) => {
        const next = new Set(prev);
        if (checked) next.add(job.id);
        else next.delete(job.id);
        return next;
      });
      return;
    }

    setSelectedJobIds((prev) => {
      const next = new Set(prev);
      if (checked) next.add(job.id);
      else next.delete(job.id);
      return next;
    });
  };

  const toggleVisit = (
    job: InvoiceSelectableJob,
    visitId: number,
    checked: boolean,
  ) => {
    initialSelectionSyncedRef.current = true;
    setSelectedVisitIdsByJob((prev) => {
      const next = cloneVisitSelection(prev);
      const visitSet = new Set(next.get(job.id) ?? []);
      if (checked) visitSet.add(visitId);
      else visitSet.delete(visitId);
      if (visitSet.size === 0) next.delete(job.id);
      else next.set(job.id, visitSet);

      setSelectedJobIds((prevJobs) => {
        const nextJobs = new Set(prevJobs);
        if (visitSet.size > 0) nextJobs.add(job.id);
        else nextJobs.delete(job.id);
        return nextJobs;
      });

      return next;
    });
  };

  const selectedJobs = useMemo(() => {
    const result: InvoiceSelectableJob[] = [];

    for (const job of jobs) {
      const visits = getRecurringJobSelectableVisits(job);
      if (visits.length === 0) {
        if (selectedJobIds.has(job.id)) result.push(job);
        continue;
      }

      const selectedVisitIds = selectedVisitIdsByJob.get(job.id);
      if (!selectedVisitIds?.size) continue;

      for (const visit of visits) {
        if (!selectedVisitIds.has(visit.id)) continue;
        result.push({ ...job, pendingVisit: visit });
      }
    }

    return result;
  }, [jobs, selectedJobIds, selectedVisitIdsByJob]);

  const selectedJobsRef = useRef(selectedJobs);
  selectedJobsRef.current = selectedJobs;
  const onContinueRef = useRef(onContinue);
  onContinueRef.current = onContinue;

  const continueDisabled =
    isLoading || isApplying || selectedJobs.length === 0;

  const handleContinue = () => {
    if (continueDisabled) return;
    onContinueRef.current(selectedJobsRef.current);
  };

  const renderUninvoicedCell = (job: InvoiceSelectableJob) => {
    const labelKey = uninvoicedColumnLabelKey(job);
    if (labelKey) {
      if (labelKey === "invoices.selectJobs.completedVisitsZero") {
        return intl.formatMessage({ id: labelKey });
      }
      return intl.formatMessage(
        { id: labelKey },
        { count: job.notInvoicedCompletedVisitsCount ?? 0 },
      );
    }
    return formatCurrency(displayUninvoicedAmount(job), intl);
  };

  const renderTitleCell = (job: InvoiceSelectableJob) => {
    const num = job.jobNumber.trim();
    const prefix = num.startsWith("#") ? num : `#${num}`;
    const name = job.title?.trim() || "";
    return (
      <span className="block min-w-0 truncate text-start">
        <span className="tabular-nums">{prefix}</span>
        {name ? ` ${name}` : ""}
      </span>
    );
  };

  if (!isOpen) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="920px"
      title={intl.formatMessage(
        { id: "invoices.selectJobs.title" },
        { clientName: clientName.trim() || "—" },
      )}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={isApplying}
            className="rounded-md border border-[#E5E7EB] bg-white px-4 py-2 text-sm font-medium text-[#111827] hover:bg-[#F9FAFB] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {intl.formatMessage({ id: "cancel" })}
          </button>
          <button
            type="button"
            onClick={handleContinue}
            disabled={continueDisabled}
            className="rounded-md border border-black bg-black px-4 py-2 text-sm font-medium text-white hover:bg-[#111827] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isApplying
              ? intl.formatMessage({ id: "invoices.selectJobs.loadingProducts" })
              : intl.formatMessage({ id: "invoices.selectJobs.continue" })}
          </button>
        </>
      }
    >
      {isLoading ? (
        <SelectJobsToInvoiceModalSkeleton />
      ) : jobs.length === 0 ? (
        <p className="py-8 text-center text-sm text-[#6B7280]">
          {intl.formatMessage({ id: "invoices.selectJobs.empty" })}
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#E5E7EB] text-start text-xs font-medium text-[#6B7280]">
                <th className="w-10 py-2 pe-2" aria-hidden />
                <th className="py-2 pe-3">
                  {intl.formatMessage({ id: "invoices.selectJobs.colStatus" })}
                </th>
                <th className="py-2 pe-3">
                  {intl.formatMessage({ id: "invoices.selectJobs.colTitle" })}
                </th>
                <th className="py-2 pe-3">
                  {intl.formatMessage({ id: "invoices.selectJobs.colAddress" })}
                </th>
                <th className="py-2 pe-3 text-end">
                  {intl.formatMessage({
                    id: "invoices.selectJobs.colUninvoiced",
                  })}
                </th>
                <th className="py-2 text-end">
                  {intl.formatMessage({
                    id: "invoices.selectJobs.colSubtotal",
                  })}
                </th>
              </tr>
            </thead>
            <tbody>
              {jobs.map((job) => {
                const selectableVisits = getRecurringJobSelectableVisits(job);

                return (
                  <Fragment key={job.id}>
                    <tr className="border-b border-[#F3F4F6] align-middle">
                      <td className="py-3 pe-2">
                        <SyncfusionCheckbox
                          checked={isJobRowChecked(job)}
                          change={(checked) => toggleJob(job, checked)}
                          aria-label={job.title}
                        />
                      </td>
                      <td className="py-3 pe-3">
                        <StatusBadge
                          status={job.status}
                          label={job.statusLabel}
                          className="shrink-0"
                        />
                      </td>
                      <td className="max-w-[200px] py-3 pe-3 font-medium text-[#111827]">
                        {renderTitleCell(job)}
                      </td>
                      <td className="max-w-[160px] py-3 pe-3 text-[#374151]">
                        {job.addressLine || "—"}
                      </td>
                      <td className="py-3 pe-3 text-end tabular-nums text-[#111827]">
                        {renderUninvoicedCell(job)}
                      </td>
                      <td className="py-3 text-end tabular-nums font-medium text-[#111827]">
                        {formatCurrency(job.subtotal, intl)}
                      </td>
                    </tr>
                    {selectableVisits.map((visit) => (
                      <RecurringJobVisitInlineRow
                        key={`${job.id}-visit-${visit.id}`}
                        visit={visit}
                        checked={isVisitChecked(job.id, visit.id)}
                        onCheckedChange={(checked) =>
                          toggleVisit(job, visit.id, checked)
                        }
                      />
                    ))}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Modal>
  );
}
