import { useCallback, useRef, useState } from "react";
import type { UseFormSetValue } from "react-hook-form";
import type { AddInvoiceFormData } from "@/modules/invoices/components/addInvoice/constants";
import type {
  InvoiceClientJob,
  InvoiceClientJobSelection,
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
  buildLinkedJobLinksFromJobs,
  collectLinkedJobAddressLinesFromJobs,
  resolveLinkedJobsFromCatalog,
  resolveInvoiceLinkedAddressDisplayLines,
} from "@/modules/invoices/utils/invoiceJobSelection";
import type { InvoiceJobsModalContinuePayload } from "@/modules/invoices/components/addInvoice/SelectJobsToInvoiceModal";
import type { ProductServiceItem } from "@/modules/requests/components/types";
import { propertyAddressToSelectOption } from "@/utils/propertyAddressSelect";
import { collectUniqueAddressIdsFromJobSelections } from "@/modules/invoices/utils/invoiceAddressIds";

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
  const [jobsModalJobs, setJobsModalJobs] = useState<InvoiceClientJob[]>(
    [],
  );
  const [jobsModalLoading, setJobsModalLoading] = useState(false);
  const [jobsModalApplying, setJobsModalApplying] = useState(false);
  const [jobsModalInitialIds, setJobsModalInitialIds] = useState<number[]>([]);
  const [linkedJobs, setLinkedJobs] = useState<SelectedInvoiceJobLink[]>([]);
  const [invoiceJobSelections, setInvoiceJobSelections] = useState<
    InvoiceClientJobSelection[]
  >([]);
  const [displayJobs, setDisplayJobs] = useState<InvoiceClientJob[]>([]);
  const [linkedJobAddressLines, setLinkedJobAddressLines] = useState<string[]>(
    [],
  );
  const [clientJobsCatalog, setClientJobsCatalog] = useState<InvoiceClientJob[]>(
    [],
  );

  const promptedClientIdsRef = useRef<Set<number>>(new Set());
  const fromJobPrefillHandledRef = useRef(false);
  const clientJobsCatalogRef = useRef<InvoiceClientJob[]>([]);
  const jobsModalClientIdRef = useRef<number | null>(null);
  const jobsModalTriggerRef = useRef<InvoiceJobSelectionTrigger | null>(null);
  const jobsModalSourceJobIdRef = useRef<number | null>(null);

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
    setInvoiceJobSelections([]);
    setDisplayJobs([]);
    setValue("address_ids", []);
    setValue("job_id", "");
    setLinkedJobAddressLines([]);
    setClientJobsCatalog([]);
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

  /** Card “Edit” — clear client/property, linked jobs, and product lines; show empty selects. */
  const resetClientPropertyForEdit = useCallback(() => {
    promptedClientIdsRef.current.clear();
    syncLinkedJobsToForm([]);
    setInvoiceJobSelections([]);
    setDisplayJobs([]);
    setValue("client_id", "");
    setValue("address_ids", []);
    setValue("job_id", "");
    setLinkedJobAddressLines([]);
    setClientJobsCatalog([]);
    setSelectedClientName(null);
    setSelectedPropertyText(null);
    setServiceItems([]);
    setForceShowClientPropertySelects?.(true);
    setJobsModalOpen(false);
    setJobsModalJobs([]);
    setJobsModalInitialIds([]);
  }, [
    setForceShowClientPropertySelects,
    setSelectedClientName,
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
      if (name?.trim()) {
        const trimmedName = name.trim();
        setSelectedClientName(trimmedName);
        setJobsModalClientName((prev) => (prev.trim() ? prev : trimmedName));
      }

      if (addressId != null && addressId > 0) {
        setValue("address_ids", [String(addressId)]);
      } else if (addressLine === null) {
        setValue("address_ids", []);
      }

      if (addressLine === null) {
        setSelectedPropertyText(null);
      } else {
        const addressLabel = addressLine?.trim() || null;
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
              label.description?.trim() || label.text?.trim() || null,
            );
          }
        } else if (addressLine !== undefined) {
          setSelectedPropertyText(null);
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
    async (jobs: InvoiceClientJobSelection[]) => {
      const lines = await fetchInvoiceSelectedJobsProducts(jobs, {
        clientId: jobsModalClientIdRef.current ?? undefined,
      });
      setServiceItems((prev) => {
        const withoutJobLines = prev.filter(
          (line) => !line.id.startsWith("invoice-job-"),
        );
        return [...withoutJobLines, ...lines];
      });
    },
    [setServiceItems],
  );

  const removeJobSelection = useCallback((productId: string) => {
    if (!productId.startsWith("invoice-job-")) return;
    const parts = productId.split("-");
    const jobId = Number(parts[2]);
    if (!Number.isFinite(jobId)) return;
    setInvoiceJobSelections((prev) => prev.filter((s) => s.id !== jobId));
    setLinkedJobs((prev) => prev.filter((j) => j.id !== jobId));
  }, []);

  const resolveLinkedJobsFromJobIds = useCallback((jobIds: number[]) => {
    return resolveLinkedJobsFromCatalog(jobIds, clientJobsCatalogRef.current);
  }, []);

  const applySelectedJobs = useCallback(
    async ({ selected, displayJobs }: InvoiceJobsModalContinuePayload) => {
      setJobsModalApplying(true);
      try {
        const clientId = jobsModalClientIdRef.current;
        const trigger = jobsModalTriggerRef.current;
        const clientName =
          jobsModalClientName || (clientId != null ? getClientDisplayName(clientId) : null);

        setInvoiceJobSelections(selected);
        setDisplayJobs(displayJobs);

        if (selected.length === 0 && displayJobs.length === 0) {
          syncLinkedJobsToForm([]);
          setLinkedJobAddressLines([]);
          setDisplayJobs([]);
          setValue("address_ids", []);
          setSelectedPropertyText(null);
          setServiceItems([]);
          setForceShowClientPropertySelects?.(true);
          if (trigger === "from_job_view" && clientId != null) {
            promptedClientIdsRef.current.add(clientId);
            applyClientPropertyPrefill(
              clientId,
              undefined,
              clientName,
              null,
            );
            applyDefaultPaymentTermForClient(String(clientId));
          }
          setJobsModalOpen(false);
          jobsModalTriggerRef.current = null;
          return;
        }

        const displayLinks = buildLinkedJobLinksFromJobs(displayJobs);
        const uniqueAddressIds = collectUniqueAddressIdsFromJobSelections(
          displayJobs as InvoiceClientJobSelection[],
        );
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
        const addressLines = collectLinkedJobAddressLinesFromJobs(
          displayJobs,
          propertySelectOptions,
        );
        setLinkedJobAddressLines(addressLines);
        setValue(
          "address_ids",
          uniqueAddressIds.map(String),
          { shouldDirty: true, shouldValidate: true },
        );
        const allJobAddressesDisplay =
          addressLines.join(" · ") ||
          resolveInvoiceLinkedAddressDisplayLines(
            uniqueAddressIds.map(String),
            displayLinks,
            propertySelectOptions,
            clientJobsCatalogRef.current,
          ).join(" · ");

        const first = displayJobs[0] ?? selected[0];
        if (clientId != null && first) {
          promptedClientIdsRef.current.add(clientId);
          applyClientPropertyPrefill(
            clientId,
            undefined,
            clientName,
            allJobAddressesDisplay || null,
          );
        }

        syncLinkedJobsToForm(displayLinks);
        setForceShowClientPropertySelects?.(false);
        if (selected.length > 0) {
          await loadProductsForSelectedJobs(selected);
        } else {
          setServiceItems((prev) =>
            prev.filter((line) => !line.id.startsWith("invoice-job-")),
          );
        }
        setJobsModalOpen(false);
        jobsModalTriggerRef.current = null;
      } finally {
        setJobsModalApplying(false);
      }
    },
    [
      applyClientPropertyPrefill,
      getClientDisplayName,
      jobsModalClientName,
      loadProductsForSelectedJobs,
      propertyPages?.addresses,
      syncLinkedJobsToForm,
      setForceShowClientPropertySelects,
      setSelectedPropertyText,
      setServiceItems,
      setValue,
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

      jobsModalClientIdRef.current = clientId;
      jobsModalTriggerRef.current = trigger;
      jobsModalSourceJobIdRef.current = options?.initialJobId ?? null;

      if (trigger === "client_change") {
        if (promptedClientIdsRef.current.has(clientId)) {
          jobsModalTriggerRef.current = null;
          jobsModalSourceJobIdRef.current = null;
          return;
        }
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

      if (trigger === "from_job_view") {
        setJobsModalOpen(true);
        setForceShowClientPropertySelects?.(true);
        promptedClientIdsRef.current.add(clientId);
        applyClientPropertyPrefill(
          clientId,
          undefined,
          options?.clientName,
          null,
        );
        applyDefaultPaymentTermForClient(String(clientId));
      }

      try {
        const raw = await fetchInvoiceClientJobs(clientId, {
          jobId: options?.initialJobId,
        });
        clientJobsCatalogRef.current = raw;
        setClientJobsCatalog(raw);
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
          jobsModalTriggerRef.current = null;
          jobsModalSourceJobIdRef.current = null;
          if (trigger === "from_job_view") {
            options?.prefillOnSkip?.();
          } else {
            setForceShowClientPropertySelects?.(true);
          }
          return;
        }

        if (trigger === "client_change") {
          setJobsModalOpen(true);
        }

        setJobsModalJobs(jobs);
        setJobsModalInitialIds(
          options?.initialJobId != null
            ? resolveInitialSelectedJobIds(jobs, [options.initialJobId])
            : [],
        );
        setJobsModalClientName((prev) => {
          if (prev.trim()) return prev;
          return (
            options?.clientName?.trim() ||
            getClientDisplayName(clientId) ||
            prev
          );
        });
      } finally {
        setJobsModalLoading(false);
      }
    },
    [
      applyClientPropertyPrefill,
      applyDefaultPaymentTermForClient,
      getClientDisplayName,
      isEditMode,
      setForceShowClientPropertySelects,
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
            undefined,
            params.clientName,
            null,
          );
          applyDefaultPaymentTermForClient(String(params.clientId));
          if (params.jobId != null) {
            const catalog = clientJobsCatalogRef.current;
            const job =
              catalog.find((row) =>
                jobMatchesInitialSelection(row, params.jobId!),
              ) ?? catalog.find((row) => row.id === params.jobId);
            if (job) {
              setDisplayJobs([job]);
              setInvoiceJobSelections([job]);
            } else {
              setDisplayJobs([]);
              setInvoiceJobSelections([]);
            }
            syncLinkedJobsToForm(
              resolveLinkedJobsFromCatalog(
                [params.jobId],
                catalog,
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
    setInvoiceJobSelections([]);
    setDisplayJobs([]);
    setLinkedJobAddressLines([]);
    setServiceItems((prev) =>
      prev.filter((line) => !line.id.startsWith("invoice-job-")),
    );
  }, [setServiceItems, syncLinkedJobsToForm]);

  const cancelJobsModal = useCallback(() => {
    setJobsModalOpen(false);
    jobsModalTriggerRef.current = null;
    jobsModalSourceJobIdRef.current = null;
  }, []);

  return {
    jobsModalOpen,
    setJobsModalOpen,
    jobsModalClientName,
    jobsModalJobs,
    jobsModalLoading,
    jobsModalApplying,
    jobsModalInitialIds,
    linkedJobs,
    linkedJobAddressLines,
    invoiceJobSelections,
    displayJobs,
    clientJobsCatalog,
    applySelectedJobs,
    handleClientSelectedForJobs,
    handleFromJobViewPrefill,
    syncLinkedJobsToForm,
    resetFormForClientChange,
    resetClientPropertyForEdit,
    clearLinkedJobs,
    resolveLinkedJobsFromJobIds,
    cancelJobsModal,
    removeJobSelection,
  };
}
