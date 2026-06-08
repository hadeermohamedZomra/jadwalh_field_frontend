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
  buildSelectedJobLinksFromJobs,
  formatLinkedJobAddressDisplay,
  resolveLinkedJobsFromCatalog,
} from "@/modules/invoices/utils/invoiceJobSelection";
import type { ProductServiceItem } from "@/modules/requests/components/types";
import { propertyAddressToSelectOption } from "@/utils/propertyAddressSelect";

/** Jobs popup + linked-job flow for new invoices. */

export type InvoiceJobSelectionTrigger = "client_change" | "from_job_view";

export interface UseInvoiceJobSelectionFlowOptions {
  isEditMode: boolean;
  setValue: UseFormSetValue<AddInvoiceFormData>;
  setSelectedClientName: (name: string | null) => void;
  setSelectedPropertyText: (text: string | null) => void;
  setServiceItems: React.Dispatch<React.SetStateAction<ProductServiceItem[]>>;
  applyDefaultPaymentTermForClient: (clientId: string | null) => void;
  getClientDisplayName: (clientId: number) => string | null;
  formatVisitProductTitle?: (serviceDate: string) => string;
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
  formatVisitProductTitle,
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
  const clientJobsCatalogRef = useRef<InvoiceSelectableJob[]>([]);

  const syncLinkedJobsToForm = useCallback(
    (jobs: SelectedInvoiceJobLink[]) => {
      setLinkedJobs(jobs);
      setValue(
        "job_id",
        jobs.length > 0
          ? [...new Set(jobs.map((j) => String(j.id)))].join(",")
          : "",
      );
    },
    [setValue],
  );

  const resetFormForClientChange = useCallback(() => {
    promptedClientIdsRef.current.clear();
    syncLinkedJobsToForm([]);
    setValue("address_id", "");
    setValue("job_id", "");
    setSelectedPropertyText(null);
    setServiceItems([]);
    setForceShowClientPropertySelects?.(false);
    setJobsModalOpen(false);
    setJobsModalJobs([]);
    setJobsModalInitialIds([]);
  }, [
    setForceShowClientPropertySelects,
    setSelectedPropertyText,
    setServiceItems,
    setValue,
    syncLinkedJobsToForm,
  ]);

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
      }

      if (addressLabel) {
        setSelectedPropertyText(addressLabel);
      } else if (addressId != null && addressId > 0) {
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
            label.text?.trim() || label.description?.trim() || null,
          );
        }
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
      const lines = await fetchInvoiceSelectedJobsProducts(jobs, {
        formatVisitProductTitle,
      });
      setServiceItems((prev) => {
        const withoutJobLines = prev.filter(
          (line) => !line.id.startsWith("invoice-job-"),
        );
        return [...withoutJobLines, ...lines];
      });
    },
    [formatVisitProductTitle, setServiceItems],
  );

  const buildLinkedJobLinks = useCallback(
    (selected: InvoiceSelectableJob[]) => buildSelectedJobLinksFromJobs(selected),
    [],
  );

  const resolveLinkedJobsFromJobIds = useCallback((jobIds: number[]) => {
    return resolveLinkedJobsFromCatalog(jobIds, clientJobsCatalogRef.current);
  }, []);

  const applySelectedJobs = useCallback(
    async (selected: InvoiceSelectableJob[]) => {
      setJobsModalApplying(true);
      try {
        if (selected.length === 0) {
          setJobsModalOpen(false);
          return;
        }

        const links = buildLinkedJobLinks(selected);
        const propertySelectOptions = (propertyPages?.addresses ?? [])
          .filter(
            (row): row is NonNullable<typeof row> =>
              row != null && typeof row === "object",
          )
          .map((row) =>
            propertyAddressToSelectOption(
              row as Parameters<typeof propertyAddressToSelectOption>[0],
            ),
          );
        const allJobAddressesDisplay = formatLinkedJobAddressDisplay(
          links,
          propertySelectOptions,
        );

        const first = selected[0];
        if (first.clientId) {
          promptedClientIdsRef.current.add(first.clientId);
          applyClientPropertyPrefill(
            first.clientId,
            first.addressId,
            jobsModalClientName || getClientDisplayName(first.clientId),
            allJobAddressesDisplay || first.addressLine,
          );
        }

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
      buildLinkedJobLinks,
      getClientDisplayName,
      jobsModalClientName,
      loadProductsForSelectedJobs,
      propertyPages?.addresses,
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
        applyDefaultPaymentTermForClient(String(clientId));
      }

      try {
        const raw = await fetchInvoiceClientJobs(clientId);
        clientJobsCatalogRef.current = raw;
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
              jobs = [sourceJob, ...jobs];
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

        setJobsModalJobs(jobs);
        setJobsModalInitialIds(
          options?.initialJobId != null
            ? resolveInitialSelectedJobIds(jobs, [options.initialJobId])
            : [],
        );

        if (trigger === "from_job_view" && options?.initialJobId != null) {
          const sourceJob =
            jobs.find((job) =>
              jobMatchesInitialSelection(job, options.initialJobId!),
            ) ??
            raw.find((job) =>
              jobMatchesInitialSelection(job, options.initialJobId!),
            );
          if (sourceJob) {
            applyClientPropertyPrefill(
              clientId,
              options?.addressId ?? sourceJob.addressId,
              options?.clientName,
            );
            applyDefaultPaymentTermForClient(String(clientId));
          }
        }
      } finally {
        setJobsModalLoading(false);
      }
    },
    [
      applyClientPropertyPrefill,
      applyDefaultPaymentTermForClient,
      getClientDisplayName,
      isEditMode,
    ],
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
          applyDefaultPaymentTermForClient(String(params.clientId));
          if (params.jobId != null) {
            syncLinkedJobsToForm(
              resolveLinkedJobsFromCatalog(
                [params.jobId],
                clientJobsCatalogRef.current,
              ),
            );
          }
        },
      });
    },
    [
      applyClientPropertyPrefill,
      applyDefaultPaymentTermForClient,
      isEditMode,
      openJobsModalForClient,
      syncLinkedJobsToForm,
    ],
  );

  const clearLinkedJobs = useCallback(() => {
    syncLinkedJobsToForm([]);
    setServiceItems((prev) =>
      prev.filter((line) => !line.id.startsWith("invoice-job-")),
    );
  }, [setServiceItems, syncLinkedJobsToForm]);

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
    resetFormForClientChange,
    clearLinkedJobs,
    resolveLinkedJobsFromJobIds,
  };
}
