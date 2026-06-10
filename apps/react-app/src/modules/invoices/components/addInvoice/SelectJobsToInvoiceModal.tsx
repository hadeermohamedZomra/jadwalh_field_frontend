import { Fragment, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useIntl } from "react-intl";
import { Modal, StatusBadge, SyncfusionCheckbox } from "@jadwalh-field/ui";
import type {
  InvoiceClientJob,
  InvoiceClientJobSelection,
} from "@/modules/invoices/types/invoice-selectable-job";
import {
  buildInitialJobSelection,
  buildInvoiceJobDisplaySelectionsFromModalState,
  buildInvoiceJobSelectionsFromModalState,
  formatClientJobAddress,
  formatClientJobNumber,
  getRecurringJobSelectableVisits,
  recurringJobCanExpandVisits,
  recurringJobHasInvoiceableVisits,
  recurringJobRowSubtotal,
  recurringJobUsesVisitPicker,
  uninvoicedColumnLabelKey,
} from "@/modules/invoices/utils/invoiceJobSelection";
import { resolveJobStatus } from "@/modules/requests/service-request-status";
import { formatCurrency } from "@/modules/requests/components/addRequest";
import { RecurringJobVisitInlineRow } from "./RecurringJobVisitInlineRow";
import { SelectJobsToInvoiceModalSkeleton } from "./SelectJobsToInvoiceModalSkeleton";

export type InvoiceJobsModalContinuePayload = {
  /** Rows that will be invoiced (visits / direct jobs). */
  selected: InvoiceClientJobSelection[];
  /** Checked or expanded jobs — used for job # and address on the form. */
  displayJobs: InvoiceClientJob[];
};

export interface SelectJobsToInvoiceModalProps {
  isOpen: boolean;
  clientName: string;
  jobs: InvoiceClientJob[];
  isLoading?: boolean;
  isApplying?: boolean;
  initialSelectedJobIds?: number[];
  /** Footer Cancel — navigate back to the page the user came from. */
  onCancel: () => void;
  /** Modal X / backdrop — close without navigating away. */
  onClose: () => void;
  onContinue: (payload: InvoiceJobsModalContinuePayload) => void;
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
  onCancel,
  onClose,
  onContinue,
}: SelectJobsToInvoiceModalProps) {
  const intl = useIntl();
  const initialSelectionSyncedRef = useRef(false);
  const [selectedJobIds, setSelectedJobIds] = useState<Set<number>>(
    () => new Set(),
  );
  const [expandedRecurringJobIds, setExpandedRecurringJobIds] = useState<
    Set<number>
  >(() => new Set());
  const [selectedVisitIdsByJob, setSelectedVisitIdsByJob] = useState<
    Map<number, Set<number>>
  >(() => new Map());

  useLayoutEffect(() => {
    if (!isOpen) {
      initialSelectionSyncedRef.current = false;
      setSelectedJobIds(new Set());
      setExpandedRecurringJobIds(new Set());
      setSelectedVisitIdsByJob(new Map());
      return;
    }
    if (isLoading) return;
    if (initialSelectedJobIds.length === 0 || jobs.length === 0) return;

    const selection = buildInitialJobSelection(jobs, initialSelectedJobIds);
    if (
      selection.selectedJobIds.size === 0 &&
      selection.expandedRecurringJobIds.size === 0
    ) {
      return;
    }

    if (initialSelectionSyncedRef.current) return;
    initialSelectionSyncedRef.current = true;
    setSelectedJobIds(new Set(selection.selectedJobIds));
    setExpandedRecurringJobIds(new Set(selection.expandedRecurringJobIds));
    setSelectedVisitIdsByJob(
      cloneVisitSelection(selection.selectedVisitIdsByJob),
    );
  }, [isOpen, isLoading, initialSelectedJobIds, jobs]);

  const isVisitChecked = (jobId: number, visitId: number) =>
    selectedVisitIdsByJob.get(jobId)?.has(visitId) ?? false;

  const isRecurringJobRowChecked = (job: InvoiceClientJob) =>
    expandedRecurringJobIds.has(job.id);

  const toggleJob = (job: InvoiceClientJob, checked: boolean) => {
    initialSelectionSyncedRef.current = true;

    if (recurringJobUsesVisitPicker(job)) {
      setExpandedRecurringJobIds((prev) => {
        const next = new Set(prev);
        if (checked) next.add(job.id);
        else next.delete(job.id);
        return next;
      });
      if (!checked) {
        setSelectedVisitIdsByJob((prev) => {
          const next = cloneVisitSelection(prev);
          next.delete(job.id);
          return next;
        });
      }
      return;
    }

    setSelectedJobIds((prev) => {
      const next = new Set(prev);
      if (checked) next.add(job.id);
      else next.delete(job.id);
      return next;
    });

    if (recurringJobCanExpandVisits(job)) {
      setExpandedRecurringJobIds((prev) => {
        const next = new Set(prev);
        if (checked) next.add(job.id);
        else next.delete(job.id);
        return next;
      });
      if (!checked) {
        setSelectedVisitIdsByJob((prev) => {
          const next = cloneVisitSelection(prev);
          next.delete(job.id);
          return next;
        });
      }
    }
  };

  const toggleVisit = (
    job: InvoiceClientJob,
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
      return next;
    });
  };

  const selectedJobs = useMemo(
    () =>
      buildInvoiceJobSelectionsFromModalState(
        jobs,
        selectedJobIds,
        selectedVisitIdsByJob,
      ),
    [jobs, selectedJobIds, selectedVisitIdsByJob],
  );

  const displayJobs = useMemo(
    () =>
      buildInvoiceJobDisplaySelectionsFromModalState(
        jobs,
        selectedJobIds,
        expandedRecurringJobIds,
        selectedVisitIdsByJob,
      ),
    [jobs, selectedJobIds, expandedRecurringJobIds, selectedVisitIdsByJob],
  );

  const selectedJobsRef = useRef(selectedJobs);
  selectedJobsRef.current = selectedJobs;
  const displayJobsRef = useRef(displayJobs);
  displayJobsRef.current = displayJobs;
  const onContinueRef = useRef(onContinue);
  onContinueRef.current = onContinue;

  const continueDisabled = isLoading || isApplying;

  const handleContinue = () => {
    if (continueDisabled) {
      return;
    }
    onContinueRef.current({
      selected: selectedJobsRef.current,
      displayJobs: displayJobsRef.current,
    });
  };

  const renderUninvoicedCell = (job: InvoiceClientJob) => {
    const labelKey = uninvoicedColumnLabelKey(job);
    if (labelKey) {
      if (labelKey === "invoices.selectJobs.completedVisitsZero") {
        return intl.formatMessage({ id: labelKey });
      }
      return intl.formatMessage(
        { id: labelKey },
        { count: job.un_invoiced ?? job.visits?.length ?? 0 },
      );
    }
    return formatCurrency(job.un_invoiced ?? 0);
  };

  const renderTitleCell = (job: InvoiceClientJob) => {
    const num = formatClientJobNumber(job);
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
    <>
      <style>{`
        .e-dialog.custom-modal-dialog.select-jobs-to-invoice-modal {
          max-height: min(90vh, 720px) !important;
          display: flex !important;
          flex-direction: column !important;
          overflow: hidden !important;
        }
        .e-dialog.custom-modal-dialog.select-jobs-to-invoice-modal .e-dlg-header-content {
          flex-shrink: 0 !important;
        }
        .e-dialog.custom-modal-dialog.select-jobs-to-invoice-modal .e-dlg-content {
          display: flex !important;
          flex-direction: column !important;
          flex: 1 1 auto !important;
          min-height: 0 !important;
          max-height: none !important;
          overflow: hidden !important;
          padding: 0 !important;
        }
        .e-dialog.custom-modal-dialog.select-jobs-to-invoice-modal .e-dlg-content > div {
          display: flex !important;
          flex: 1 1 auto !important;
          min-height: 0 !important;
          flex-direction: column !important;
          overflow: hidden !important;
        }
        .e-dialog.custom-modal-dialog.select-jobs-to-invoice-modal
          .select-jobs-to-invoice-modal-scroll {
          min-height: 0 !important;
          flex: 1 1 auto !important;
          overflow-x: auto !important;
          overflow-y: auto !important;
          overscroll-behavior: contain !important;
          scrollbar-width: thin !important;
          -webkit-overflow-scrolling: touch !important;
          margin: 0 !important;
          padding: 0 !important;
        }
        .e-dialog.custom-modal-dialog.select-jobs-to-invoice-modal
          .select-jobs-to-invoice-modal-scroll::-webkit-scrollbar {
          width: 8px !important;
        }
        .e-dialog.custom-modal-dialog.select-jobs-to-invoice-modal
          .select-jobs-to-invoice-modal-scroll::-webkit-scrollbar-thumb {
          background-color: #d1d5db !important;
          border-radius: 9999px !important;
        }
        .e-dialog.custom-modal-dialog.select-jobs-to-invoice-modal
          .e-dlg-content
          > div
          > div:nth-child(2) {
          padding-left: 16px !important;
          padding-right: 16px !important;
          padding-bottom: 16px !important;
        }
      `}</style>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        maxWidth="920px"
        className="select-jobs-to-invoice-modal"
        contentClassName="!p-0 flex min-h-0 flex-1 flex-col overflow-hidden"
        title={intl.formatMessage(
          { id: "invoices.selectJobs.title" },
          { clientName: clientName.trim() || "—" },
        )}
        footer={
          <>
            <button
              type="button"
              onClick={onCancel}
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
                ? intl.formatMessage({
                    id: "invoices.selectJobs.loadingProducts",
                  })
                : intl.formatMessage({ id: "invoices.selectJobs.continue" })}
            </button>
          </>
        }
      >
        <div className="select-jobs-to-invoice-modal-scroll">
          {isLoading ? (
            <div className="px-4">
              <SelectJobsToInvoiceModalSkeleton />
            </div>
          ) : jobs.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-[#6B7280]">
              {intl.formatMessage({ id: "invoices.selectJobs.empty" })}
            </p>
          ) : (
            <div className="px-4">
              <table className="w-full min-w-[640px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#E5E7EB] text-start text-xs font-medium text-[#6B7280]">
                    <th className="w-10 py-2 pe-2" aria-hidden />
                    <th className="py-2 pe-3">
                      {intl.formatMessage({
                        id: "invoices.selectJobs.colStatus",
                      })}
                    </th>
                    <th className="py-2 pe-3">
                      {intl.formatMessage({
                        id: "invoices.selectJobs.colTitle",
                      })}
                    </th>
                    <th className="py-2 pe-3">
                      {intl.formatMessage({
                        id: "invoices.selectJobs.colAddress",
                      })}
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
                    const selectableVisits =
                      getRecurringJobSelectableVisits(job);
                    const usesVisitPicker = recurringJobUsesVisitPicker(job);
                    const showVisitRows =
                      selectableVisits.length > 0 &&
                      (expandedRecurringJobIds.has(job.id) ||
                        (!recurringJobHasInvoiceableVisits(job) &&
                          selectedJobIds.has(job.id)));
                    const displaySubtotal = recurringJobRowSubtotal(
                      job,
                      selectableVisits,
                      selectedVisitIdsByJob,
                      selectedJobIds,
                    );
                    const jobStatus = resolveJobStatus({
                      status_key: job.status_key,
                      status_value: job.status_value ?? undefined,
                    });
                    const addressLine = formatClientJobAddress(job.address);

                    return (
                      <Fragment key={job.id}>
                        <tr className="border-b border-[#F3F4F6] align-middle">
                          <td className="py-3 pe-2">
                            <SyncfusionCheckbox
                              checked={
                                usesVisitPicker
                                  ? isRecurringJobRowChecked(job)
                                  : selectedJobIds.has(job.id)
                              }
                              change={(checked) => toggleJob(job, checked)}
                              aria-label={job.title?.trim() || formatClientJobNumber(job)}
                            />
                          </td>
                          <td className="py-3 pe-3">
                            <StatusBadge
                              status={jobStatus.status}
                              label={jobStatus.statusLabel}
                              className="shrink-0"
                            />
                          </td>
                          <td className="max-w-[200px] py-3 pe-3 font-medium text-[#111827]">
                            {renderTitleCell(job)}
                          </td>
                          <td className="max-w-[160px] py-3 pe-3 text-[#374151]">
                            {addressLine || "—"}
                          </td>
                          <td className="py-3 pe-3 text-end tabular-nums text-[#111827]">
                            {renderUninvoicedCell(job)}
                          </td>
                          <td className="py-3 text-end tabular-nums font-medium text-[#111827]">
                            {formatCurrency(displaySubtotal)}
                          </td>
                        </tr>
                        {showVisitRows
                          ? selectableVisits.map((visit) => (
                              <RecurringJobVisitInlineRow
                                key={`${job.id}-visit-${visit.id}`}
                                visit={visit}
                                jobNumber={formatClientJobNumber(job)}
                                addressLine={addressLine}
                                checked={isVisitChecked(job.id, visit.id)}
                                onCheckedChange={(checked) =>
                                  toggleVisit(job, visit.id, checked)
                                }
                              />
                            ))
                          : null}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </Modal>
    </>
  );
}
