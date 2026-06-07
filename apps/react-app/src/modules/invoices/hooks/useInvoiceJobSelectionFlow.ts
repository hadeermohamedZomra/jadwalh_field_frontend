import { useCallback, useRef, useState } from "react";
import type { UseFormSetValue } from "react-hook-form";
import type { AddInvoiceFormData } from "@/modules/invoices/components/addInvoice/constants";
import type {
  InvoiceSelectableJob,
  SelectedInvoiceJobLink,
} from "@/modules/invoices/types/invoice-selectable-job";
import {
  fetchInvoiceClientJobs,
  fetchInvoiceSelectedJobsProducts,
} from "@/services/invoice-jobs-service";
import {
  filterJobsForInvoiceSelectionModal,
  jobMatchesInitialSelection,
  resolveInitialSelectedJobIds,
  sortJobsForInvoiceSelection,
} from "@/modules/invoices/utils/invoiceJobSelection";
import type { ProductServiceItem } from "@/modules/requests/components/types";
import { propertyAddressToSelectOption } from "@/utils/propertyAddressSelect";

export type InvoiceJobSelectionTrigger = "client_change" | "from_job_view";

export interface UseInvoiceJobSelectionFlowOptions {
  isEditMode: boolean;
  setValue: UseFormSetValue<AddInvoiceFormData>;
  setSelectedClientName: (name: string | null) => void;
  setSelectedPropertyText: (text: string | null) => void;
  setServiceItems: React.Dispatch<React.SetStateAction<ProductServiceItem[]>>;
  applyDefaultPaymentTermForClient: (clientId: string | null) => void;
  getClientDisplayName: (clientId: number) => string | null;
  propertyPages?: { addresses?: unknown[] };
  setForceShowClientPropertySelects?: (value: boolean) => void;
}

export function useInvoiceJobSelectionFlow({
  isEditMode,
  setValue,
  setSelectedClientName,
  setSelectedPropertyText,
  setServiceItems,
  applyDefaultPaymentTermForClient,
  getClientDisplayName,
  propertyPages,
  setForceShowClientPropertySelects,
}: UseInvoiceJobSelectionFlowOptions) {
  const [jobsModalOpen, setJobsModalOpen] = useState(false);
  const [jobsModalClientName, setJobsModalClientName] = useState("");
  const [jobsModalJobs, setJobsModalJobs] = useState<InvoiceSelectableJob[]>(
    [],
  );
  const [jobsModalLoading, setJobsModalLoading] = useState(false);
  const [jobsModalApplying, setJobsModalApplying] = useState(false);
  const [jobsModalInitialIds, setJobsModalInitialIds] = useState<number[]>([]);
  const [linkedJobs, setLinkedJobs] = useState<SelectedInvoiceJobLink[]>([]);

  const promptedClientIdsRef = useRef<Set<number>>(new Set());
  const fromJobPrefillHandledRef = useRef(false);

  const syncLinkedJobsToForm = useCallback(
    (jobs: SelectedInvoiceJobLink[]) => {
      setLinkedJobs(jobs);
      setValue(
        "job_id",
        jobs.length > 0 ? jobs.map((j) => String(j.id)).join(",") : "",
      );
    },
    [setValue],
  );

  const applyClientPropertyPrefill = useCallback(
    (
      clientId: number,
      addressId?: number,
      clientName?: string | null,
      addressLine?: string | null,
    ) => {
      setValue("client_id", String(clientId));
      const name = clientName ?? getClientDisplayName(clientId);
      if (name?.trim()) setSelectedClientName(name.trim());

      const addressLabel = addressLine?.trim() || null;

      if (addressId != null && addressId > 0) {
        setValue("address_id", String(addressId));
        const row = propertyPages?.addresses?.find(
          (a) =>
            a != null &&
            typeof a === "object" &&
            Number((a as { id?: unknown }).id) === addressId,
        );
        if (row && typeof row === "object") {
          const label = propertyAddressToSelectOption(
            row as Parameters<typeof propertyAddressToSelectOption>[0],
          );
          setSelectedPropertyText(
            label.text?.trim() || label.description?.trim() || addressLabel,
          );
        } else if (addressLabel) {
          setSelectedPropertyText(addressLabel);
        }
      } else if (addressLabel) {
        setSelectedPropertyText(addressLabel);
      }

      applyDefaultPaymentTermForClient(String(clientId));
    },
    [
      applyDefaultPaymentTermForClient,
      getClientDisplayName,
      propertyPages?.addresses,
      setSelectedClientName,
      setSelectedPropertyText,
      setValue,
    ],
  );

  const loadProductsForSelectedJobs = useCallback(
    async (jobs: InvoiceSelectableJob[]) => {
      const lines = await fetchInvoiceSelectedJobsProducts(jobs);
      setServiceItems((prev) => {
        const withoutJobLines = prev.filter(
          (line) => !line.id.startsWith("invoice-job-"),
        );
        return [...withoutJobLines, ...lines];
      });
    },
    [setServiceItems],
  );

  const applySelectedJobs = useCallback(
    async (selected: InvoiceSelectableJob[]) => {
      if (selected.length === 0) return;

      setJobsModalApplying(true);
      try {
        const first = selected[0];
        if (first.clientId) {
          promptedClientIdsRef.current.add(first.clientId);
          applyClientPropertyPrefill(
            first.clientId,
            first.addressId,
            jobsModalClientName || getClientDisplayName(first.clientId),
            first.addressLine,
          );
        }

        const links: SelectedInvoiceJobLink[] = selected.map((job) => ({
          id: job.id,
          jobNumber: job.jobNumber,
          visitId: job.pendingVisit?.id,
          addressId: job.addressId,
          addressLine: job.addressLine?.trim() || undefined,
        }));
        syncLinkedJobsToForm(links);
        setForceShowClientPropertySelects?.(false);
        await loadProductsForSelectedJobs(selected);
        setJobsModalOpen(false);
      } finally {
        setJobsModalApplying(false);
      }
    },
    [
      applyClientPropertyPrefill,
      getClientDisplayName,
      jobsModalClientName,
      loadProductsForSelectedJobs,
      syncLinkedJobsToForm,
      setForceShowClientPropertySelects,
    ],
  );

  const openJobsModalForClient = useCallback(
    async (
      clientId: number,
      trigger: InvoiceJobSelectionTrigger,
      options?: {
        clientName?: string;
        initialJobId?: number;
        addressId?: number;
        prefillOnSkip?: () => void;
      },
    ) => {
      if (isEditMode) return;

      if (trigger === "client_change") {
        if (promptedClientIdsRef.current.has(clientId)) return;
        promptedClientIdsRef.current.add(clientId);
      }

      setJobsModalLoading(true);
      setJobsModalClientName(
        options?.clientName?.trim() ||
          getClientDisplayName(clientId) ||
          "",
      );
      setJobsModalJobs([]);
      setJobsModalInitialIds(
        options?.initialJobId != null ? [options.initialJobId] : [],
      );
      setJobsModalOpen(true);

      if (trigger === "from_job_view") {
        promptedClientIdsRef.current.add(clientId);
        applyClientPropertyPrefill(
          clientId,
          options?.addressId,
          options?.clientName,
        );
      }

      try {
        const raw = await fetchInvoiceClientJobs(clientId);
        let jobs = filterJobsForInvoiceSelectionModal(raw);

        if (trigger === "from_job_view" && options?.initialJobId != null) {
          const hasSourceJob = jobs.some((job) =>
            jobMatchesInitialSelection(job, options.initialJobId!),
          );
          if (!hasSourceJob) {
            const sourceJob = raw.find((job) =>
              jobMatchesInitialSelection(job, options.initialJobId!),
            );
            if (sourceJob) {
              jobs = sortJobsForInvoiceSelection([sourceJob, ...jobs]);
            }
          }
        }

        if (jobs.length === 0) {
          setJobsModalOpen(false);
          if (trigger === "from_job_view") {
            options?.prefillOnSkip?.();
          }
          return;
        }

        const onlySourceJob =
          options?.initialJobId != null &&
          jobs.length === 1 &&
          jobMatchesInitialSelection(jobs[0]!, options.initialJobId);

        if (trigger === "from_job_view" && onlySourceJob) {
          setJobsModalOpen(false);
          options?.prefillOnSkip?.();
          await applySelectedJobs(jobs);
          return;
        }

        setJobsModalJobs(jobs);
        setJobsModalInitialIds(
          options?.initialJobId != null
            ? resolveInitialSelectedJobIds(jobs, [options.initialJobId])
            : [],
        );

        if (trigger === "from_job_view" && options?.initialJobId != null) {
          const sourceJob = jobs.find((job) =>
            jobMatchesInitialSelection(job, options.initialJobId!),
          );
          if (sourceJob) {
            applyClientPropertyPrefill(
              clientId,
              sourceJob.addressId ?? options.addressId,
              options.clientName,
              sourceJob.addressLine,
            );
          }
        }
      } finally {
        setJobsModalLoading(false);
      }
    },
    [applySelectedJobs, applyClientPropertyPrefill, getClientDisplayName, isEditMode],
  );

  const handleClientSelectedForJobs = useCallback(
    (clientId: number, clientName?: string) => {
      void openJobsModalForClient(clientId, "client_change", { clientName });
    },
    [openJobsModalForClient],
  );

  const handleFromJobViewPrefill = useCallback(
    (params: {
      clientId: number;
      addressId?: number;
      jobId?: number;
      clientName?: string;
    }) => {
      if (isEditMode || fromJobPrefillHandledRef.current) return;
      fromJobPrefillHandledRef.current = true;

      void openJobsModalForClient(params.clientId, "from_job_view", {
        clientName: params.clientName,
        initialJobId: params.jobId,
        addressId: params.addressId,
        prefillOnSkip: () => {
          promptedClientIdsRef.current.add(params.clientId);
          applyClientPropertyPrefill(
            params.clientId,
            params.addressId,
            params.clientName,
          );
          if (params.jobId != null) {
            syncLinkedJobsToForm([
              {
                id: params.jobId,
                jobNumber: String(params.jobId),
              },
            ]);
          }
        },
      });
    },
    [
      applyClientPropertyPrefill,
      isEditMode,
      openJobsModalForClient,
      syncLinkedJobsToForm,
    ],
  );

  return {
    jobsModalOpen,
    setJobsModalOpen,
    jobsModalClientName,
    jobsModalJobs,
    jobsModalLoading,
    jobsModalApplying,
    jobsModalInitialIds,
    linkedJobs,
    applySelectedJobs,
    handleClientSelectedForJobs,
    handleFromJobViewPrefill,
    syncLinkedJobsToForm,
  };
}
