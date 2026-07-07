import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useIntl } from "react-intl";
import { useForm } from "react-hook-form";
import {
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { useMediaQuery } from "usehooks-ts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import {
  boundedScrollRootClassName,
  useBoundedScrollRootRef,
} from "@/hooks/useBoundedScrollRoot";
import { useMobileKeyboardFocusGuard } from "@/hooks/useMobileKeyboardFocusGuard";
import { useLayout } from "@/contexts/LayoutContext";
import { FormPageSkeleton } from "@/components/FormPageSkeleton";
import NoteModal from "@/modules/requests/components/note/NoteModal";
import type {
  NoteFormData,
  NoteModalProps,
  RequestNote,
} from "@/modules/requests/components/note/NoteModal";
import type {
  AddServiceProductCreateDraft,
  ProductServiceItem,
  ProductAttachment,
  AddServiceProductSavePayload,
} from "@/modules/requests/components/types";
import { AddServiceProductModal } from "@/modules/requests/components/productService/AddServiceProductModal";
import { AddProductServiceModal } from "@/modules/settings/components/productsServices/AddProductServiceModal";
import type { ProductServiceSettingsPayload } from "@/modules/settings/components/productsServices/types";
import {
  useGetAllClients,
  useAddPropertyAddress,
  useGetProfileData,
  clientService,
  useGetAllPropertyAddresses,
} from "@/services/client-service";
import { AddClientModal } from "@/modules/requests/components/AddClientModal";
import { AddPropertyModal } from "@/modules/clients/components/addProperty/AddProperty";
import type { PropertyAddress } from "@/modules/clients/types";
import {
  AddRequestFormHeader,
  ProductServiceSection,
  NotesSection,
  formatCurrency,
} from "@/modules/requests/components/addRequest";
import {
  getProductServiceItemFromMutationResponse,
  useCreateProductService as useCreateSettingsProductService,
  useGetProductServices,
  useGetProductsAndServicesSettings,
} from "@/services/product-service";
import {
  createdProductToLineItemPayload,
  lineDraftToSettingsProductPayload,
} from "@/modules/requests/components/productService/productFlowMappings";
import { applyProductLinePayload } from "@/modules/requests/components/productService/productLineSerialization";
import { useGetAllTeamMembers } from "@/services/team-service";
import {
  extractNoteIndexFieldErrors,
  extractProductIndexFieldErrors,
  getBackendErrorMessage,
  getFirstNoteErrorIndex,
  getFirstProductErrorIndex,
  mapProductErrorsToServiceItemIds,
  setFormErrorsFromBackendDetailed,
  wrapFieldErrorsAsAxiosShape,
} from "@/utils/form-errors";
import { propertyAddressToSelectOption } from "@/utils/propertyAddressSelect";
import { JobDetailsSection } from "./components/addJob/JobDetailsSection";
import { ExtraFieldsSection } from "./components/addJob/ExtraFieldsSection";
import { JobScheduleSection } from "./components/addJob/JobScheduleSection";
import { JobBillingTypeSection } from "./components/addJob/JobBillingTypeSection";
import { JobOneOffBillingSection } from "./components/addJob/JobOneOffBillingSection";
import {
  JOB_FORM_DEFAULT_VALUES,
  type AddJobFormData,
} from "./components/addJob/constants";
import { parseAddJobNavigationPrefill } from "./components/addJob/navigationPrefill";
import { mapQuoteProductsToJobServiceItems } from "./components/addJob/quote-to-job-prefill";
import {
  buildCustomFieldRenderDefinitions,
  buildInitialCustomFieldFormValues,
  customFieldFormKey,
} from "@/modules/customFields/form/customFieldFormValues";
import {
  buildJobFormData,
  createJob,
  fetchNextJobNumber,
  mapJobDetailApiToEditFormState,
  updateJob,
  useGetJobDetailsForEdit,
} from "@/services/jobs-service";
import {
  extractServiceRequestEditIds,
  formatServiceRequestClientDisplayName,
  useServiceRequestShow,
} from "@/services/request-service";
import type { ServiceRequestViewApi } from "@/services/types";
import { useGetCustomFieldsByModule } from "@/services/custom-fields-services";
import { useQuoteShow } from "@/services/quote-service";
import { buildQuoteEditHydrateState } from "@/modules/quotes/quote-edit-hydrate";

const allPropertyAddressesQueryKey = (clientId: number, search?: string) =>
  ["property-addresses", "all", clientId, search] as const;

function extractCreatedPropertyAddressId(created: unknown): number | null {
  if (created == null || typeof created !== "object") return null;
  const o = created as Record<string, unknown>;
  const tryNum = (v: unknown): number | null => {
    if (v == null) return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  };
  const nested = o.data;
  if (nested && typeof nested === "object") {
    const d = nested as Record<string, unknown>;
    const fromData = tryNum(d.id);
    if (fromData != null) return fromData;
  }
  const fromRoot = tryNum(o.id);
  if (fromRoot != null) return fromRoot;
  const addr = (o as { address?: { id?: unknown } }).address;
  if (addr && typeof addr === "object" && addr.id != null) {
    return tryNum(addr.id);
  }
  return null;
}

function toFiniteNumber(value: unknown): number | undefined {
  if (value == null) return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (value != null && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return null;
}

function pickAttachmentSize(value: unknown): string | number | undefined {
  if (typeof value === "number") return Number.isFinite(value) ? value : undefined;
  if (typeof value === "string") return value.trim() !== "" ? value : undefined;
  return undefined;
}

function productImageAttachmentFromSource(
  urlRaw: unknown,
  nameRaw?: unknown,
  sizeRaw?: unknown,
): ProductAttachment | null {
  if (typeof urlRaw !== "string" || !urlRaw.trim()) return null;
  const url = urlRaw.trim();
  const explicitName =
    typeof nameRaw === "string" && nameRaw.trim() ? nameRaw.trim() : undefined;
  const size = pickAttachmentSize(sizeRaw);
  return {
    url,
    name: explicitName ?? url.split("/").filter(Boolean).pop() ?? "image",
    ...(size !== undefined ? { size } : {}),
  };
}

function mapRequestProductLineImageAttachments(
  raw: Record<string, unknown>,
  lineId: string,
): ProductAttachment[] {
  const fromImageUrl = productImageAttachmentFromSource(
    raw.image_url,
    raw.image_name,
    raw.image_size,
  );
  if (fromImageUrl) return [{ ...fromImageUrl, id: `${lineId}-image` }];

  const imageFile = asRecord(raw.image_file);
  if (imageFile) {
    const fromImageFile = productImageAttachmentFromSource(
      imageFile.url ?? imageFile.image_url,
      imageFile.name ?? imageFile.image_name,
      imageFile.size ?? imageFile.image_size,
    );
    if (fromImageFile) return [{ ...fromImageFile, id: `${lineId}-image` }];
  }

  const fromImageString = productImageAttachmentFromSource(raw.image);
  if (fromImageString) return [{ ...fromImageString, id: `${lineId}-image` }];

  const imageObj = asRecord(raw.image);
  if (imageObj) {
    const fromImageObject = productImageAttachmentFromSource(
      imageObj.url ?? imageObj.image_url,
      imageObj.name ?? imageObj.image_name,
      imageObj.size ?? imageObj.image_size,
    );
    if (fromImageObject) return [{ ...fromImageObject, id: `${lineId}-image` }];
  }

  return [];
}

function parseExistingJobLineId(lineKey: string): number | null {
  const match = /^job-prod-(\d+)$/.exec(lineKey);
  if (!match) return null;
  const id = Number(match[1]);
  return Number.isFinite(id) ? id : null;
}

function mapRequestProductsToJobServiceItems(
  products: ServiceRequestViewApi["products"] | undefined,
  requestId: string,
): ProductServiceItem[] {
  return (products ?? []).map((raw, i) => {
    const p = raw as {
      id?: number;
      product_id?: number;
      title?: string;
      quantity?: number;
      unit_price?: number;
      unit_cost?: number;
      markup?: number;
      mark_up?: number;
      description?: string;
      attachments?: string[] | ProductAttachment[];
      image_url?: string;
      image_name?: string;
      image_size?: string | number;
      image_file?: Record<string, unknown>;
      image?: string | Record<string, unknown>;
    };
    const lineId = `line-request-${requestId}-${i}`;
    const rawAttachments = p.attachments ?? [];
    const attachmentsFromArray: ProductAttachment[] = rawAttachments
      .map((a, j) => {
        if (typeof a === "string") {
          return {
            id: `${lineId}-att-${j}`,
            url: a,
            name: a.split("/").pop() ?? "file",
          };
        }
        if (!a || typeof a !== "object") return null;
        const o = a as ProductAttachment & { id?: string | number };
        const url = typeof o.url === "string" ? o.url : "";
        if (!url) return null;
        return {
          ...o,
          id:
            o.id != null && String(o.id).length > 0
              ? String(o.id)
              : `${lineId}-att-${j}`,
          name: o.name ?? url.split("/").pop() ?? "file",
        };
      })
      .filter((a): a is ProductAttachment => a != null);
    const attachments =
      attachmentsFromArray.length > 0
        ? attachmentsFromArray
        : mapRequestProductLineImageAttachments(
            p as unknown as Record<string, unknown>,
            lineId,
          );

    return {
      id: lineId,
      productId: toFiniteNumber(p.product_id),
      title: p.title ?? "",
      description: p.description ?? "",
      qty: Number(p.quantity) || 0,
      unitPrice: Number(p.unit_price) || 0,
      unitCost: Number(p.unit_cost) || 0,
      markupPercent: Number(p.markup ?? p.mark_up) || 0,
      attachments,
    };
  });
}

export function AddJobForm() {
  const { setHideSidebar } = useLayout();
  useLayoutEffect(() => {
    setHideSidebar(true);
    return () => setHideSidebar(false);
  }, [setHideSidebar]);

  const { formatMessage, locale } = useIntl();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { jobId } = useParams<{ jobId?: string }>();
  const requestIdFromQuery = searchParams.get("request_id")?.trim() ?? "";
  const quoteIdFromQuery = searchParams.get("quote_id")?.trim() ?? "";
  const isEditMode = Boolean(jobId) && /\/edit\/?$/.test(location.pathname);
  const createNavigationPrefillRef = useRef<
    ReturnType<typeof parseAddJobNavigationPrefill> | null | undefined
  >(undefined);
  if (createNavigationPrefillRef.current === undefined) {
    createNavigationPrefillRef.current =
      isEditMode ||
      requestIdFromQuery !== "" ||
      quoteIdFromQuery !== ""
        ? null
        : parseAddJobNavigationPrefill(location.state, searchParams);
  }
  const createNavigationPrefill = createNavigationPrefillRef.current ?? null;
  const requestPrefillId =
    !isEditMode && requestIdFromQuery !== "" ? requestIdFromQuery : undefined;
  const quotePrefillId =
    !isEditMode && quoteIdFromQuery !== "" && /^\d+$/.test(quoteIdFromQuery)
      ? Number(quoteIdFromQuery)
      : undefined;
  const { data: productCatalog = [] } = useGetProductServices(undefined);
  const { data: productsServicesSettings } = useGetProductsAndServicesSettings();
  const showCosts = productsServicesSettings?.show_costs ?? true;
  const { data: usersResponse } = useGetAllTeamMembers();

  const { data: profileData, isSuccess: isProfileReady } = useGetProfileData();
  const permissions = profileData?.permissions;
  const hasStore =
    Array.isArray(permissions) &&
    permissions.includes("clients.service_requests.store");
  const hasUpdate =
    Array.isArray(permissions) &&
    permissions.includes("clients.service_requests.update");

  const {
    data: jobBundle,
    isLoading: isJobDetailLoading,
    isError: isJobDetailError,
  } = useGetJobDetailsForEdit(isEditMode && jobId ? jobId : "");
  const { data: requestPrefillData, isLoading: isRequestPrefillLoading } =
    useServiceRequestShow(requestPrefillId);
  const { data: quotePrefillData, isLoading: isQuotePrefillLoading } =
    useQuoteShow(quotePrefillId);
  const { data: jobCustomFieldsResponse = [] } = useGetCustomFieldsByModule("job");
  const jobCustomFieldDefinitions = useMemo(
    () => buildCustomFieldRenderDefinitions(jobCustomFieldsResponse),
    [jobCustomFieldsResponse],
  );
  const editCustomFieldsRaw =
    isEditMode && jobBundle?.raw != null
      ? (jobBundle.raw as Record<string, unknown>).custom_fields
      : undefined;
  const visibleJobCustomFieldDefinitions = useMemo(
    () => jobCustomFieldDefinitions,
    [jobCustomFieldDefinitions],
  );
  const initialJobCustomFields = useMemo(
    () =>
      buildInitialCustomFieldFormValues(
        visibleJobCustomFieldDefinitions,
        editCustomFieldsRaw,
      ),
    [visibleJobCustomFieldDefinitions, editCustomFieldsRaw],
  );

  const catalogById = useMemo(
    () => new Map(productCatalog.map((p) => [p.id, p])),
    [productCatalog],
  );
  const getServiceLineHeadline = (item: ProductServiceItem) =>
    item.title?.trim() ||
    item.name?.trim() ||
    (item.productId != null
      ? catalogById.get(item.productId)?.name?.trim()
      : undefined) ||
    "";

  const salespersonOptions = useMemo(
    () =>
      (usersResponse ?? []).map((u) => ({
        value: String(u.id),
        text: u.name?.trim() || u.email || String(u.id),
      })),
    [usersResponse],
  );

  const jobScheduleTeamMembers = useMemo(
    () =>
      (usersResponse ?? []).map((u) => ({
        id: String(u.id),
        name: u.name?.trim() || u.email || String(u.id),
      })),
    [usersResponse],
  );

  const isRTL = locale === "ar";
  const isMobile = useMediaQuery("(max-width: 1000px)");
  const noteObjectUrlsRef = useRef<string[]>([]);
  const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
  const [editNote, setEditNote] = useState<NoteModalProps["editNote"]>(null);
  const [notes, setNotes] = useState<RequestNote[]>([]);
  const [isAddClientModalOpen, setIsAddClientModalOpen] = useState(false);
  const [isAddPropertyModalOpen, setIsAddPropertyModalOpen] = useState(false);
  const [clientSettingsMenuOpen, setClientSettingsMenuOpen] = useState(false);
  const [forceShowClientPropertySelects, setForceShowClientPropertySelects] =
    useState(false);
  const [selectedClientName, setSelectedClientName] = useState<string | null>(
    () => createNavigationPrefill?.clientName?.trim() ?? null,
  );
  const [selectedPropertyText, setSelectedPropertyText] = useState<
    string | null
  >(() => createNavigationPrefill?.propertyDisplayText?.trim() ?? null);
  const [propertySelectResetKey, setPropertySelectResetKey] = useState(0);
  const propertySelectSyncedRef = useRef(false);
  const previousClientIdRef = useRef("");
  const [serviceItems, setServiceItems] = useState<ProductServiceItem[]>(() =>
    (createNavigationPrefill?.lineItemsPrefill ?? []).map((li, i) => ({
      id: `prefill-${i}-${Date.now()}`,
      productId: li.catalogId ? Number(li.catalogId) || undefined : undefined,
      title: li.title,
      description: li.description ?? "",
      qty: 1,
      unitPrice: li.unitPrice ?? 0,
      unitCost: 0,
      markupPercent: 0,
    }))
  );
  const [isAddServiceModalOpen, setIsAddServiceModalOpen] = useState(false);
  const [editingServiceItem, setEditingServiceItem] =
    useState<ProductServiceItem | null>(null);
  const [pendingCreatedProductFlow, setPendingCreatedProductFlow] = useState<{
    draft: AddServiceProductCreateDraft;
    editingItem: ProductServiceItem | null;
  } | null>(null);
  const [isCreateCatalogProductModalOpen, setIsCreateCatalogProductModalOpen] =
    useState(false);
  const [createCatalogProductApiErrors, setCreateCatalogProductApiErrors] =
    useState<Record<string, string[]> | null>(null);
  const createCatalogProductPayloadRef =
    useRef<ProductServiceSettingsPayload | null>(null);
  const [productModalFieldErrorsByItemId, setProductModalFieldErrorsByItemId] =
    useState<Record<string, ReturnType<typeof wrapFieldErrorsAsAxiosShape>>>(
      {},
    );
  const [noteModalBackendError, setNoteModalBackendError] =
    useState<unknown>(null);
  const [productErrorsByItemId, setProductErrorsByItemId] = useState<
    Record<string, string>
  >({});
  /** Server line ids removed in the UI (sent as `deleted_products[]` on job update). */
  const [deletedJobProductLineIds, setDeletedJobProductLineIds] = useState<
    number[]
  >([]);

  const queryClient = useQueryClient();
  const editHydratedRef = useRef(false);
  const requestPrefillHydratedRef = useRef<string | null>(null);
  const quotePrefillHydratedRef = useRef<string | null>(null);
  const customFieldsHydrationKeyRef = useRef<string | null>(null);
  const nextJobNumberRequestedRef = useRef(false);
  const nextJobNumberInFlightRef = useRef(false);
  const createCatalogProductMutation = useCreateSettingsProductService(
    (data) => {
      const created = getProductServiceItemFromMutationResponse(data);
      const pendingFlow = pendingCreatedProductFlow;
      const savedSettingsPayload = createCatalogProductPayloadRef.current;
      if (!created || !pendingFlow) {
        toast.error(formatMessage({ id: "productsServices.errorLoading" }));
        return;
      }
      const nextLinePayload = createdProductToLineItemPayload(created, {
        ...pendingFlow.draft,
        title:
          savedSettingsPayload?.name?.trim() ||
          pendingFlow.draft.title.trim() ||
          pendingFlow.draft.name.trim(),
        name:
          savedSettingsPayload?.name?.trim() || pendingFlow.draft.name.trim(),
        description:
          savedSettingsPayload?.description ?? pendingFlow.draft.description,
        unitPrice:
          savedSettingsPayload?.unit_price ?? pendingFlow.draft.unitPrice,
        unitCost: savedSettingsPayload?.cost ?? pendingFlow.draft.unitCost,
        markupPercent:
          savedSettingsPayload?.markup ?? pendingFlow.draft.markupPercent,
      });
      applyServiceItemPayload(nextLinePayload, pendingFlow.editingItem);
      setCreateCatalogProductApiErrors(null);
      setPendingCreatedProductFlow(null);
      setIsCreateCatalogProductModalOpen(false);
      createCatalogProductPayloadRef.current = null;
    },
    (err: any) => {
      const errors = err?.response?.data?.errors;
      if (errors && typeof errors === "object") {
        setCreateCatalogProductApiErrors(errors);
      }
    },
  );

  const {
    control,
    handleSubmit,
    getValues,
    setValue,
    setError,
    clearErrors,
    reset,
    watch,
    trigger,
    formState: { errors, isSubmitted: scheduleFormSubmitted },
  } = useForm<AddJobFormData>({
    mode: "onSubmit",
    reValidateMode: "onChange",
    defaultValues: {
      ...JOB_FORM_DEFAULT_VALUES,
      client_id: createNavigationPrefill?.clientId
        ? String(createNavigationPrefill.clientId)
        : "",
      address_id:
        createNavigationPrefill?.propertyId != null
          ? String(createNavigationPrefill.propertyId)
          : "",
      name: createNavigationPrefill?.titlePrefill ?? "",
      number: createNavigationPrefill?.jobNumberPrefill ?? "",
      visit_instructions: createNavigationPrefill?.instructionsPrefill ?? "",
      visit_user_ids: createNavigationPrefill?.assignedUserIds ?? [],
      ...(createNavigationPrefill?.schedulePrefill
        ? {
            visit_is_schedule_later:
              createNavigationPrefill.schedulePrefill.isUnscheduled,
            visit_is_any_time:
              createNavigationPrefill.schedulePrefill.isAnytime,
            visit_start_date: createNavigationPrefill.schedulePrefill.isUnscheduled
              ? ""
              : createNavigationPrefill.schedulePrefill.startDate,
            visit_end_date: createNavigationPrefill.schedulePrefill.isUnscheduled
              ? ""
              : createNavigationPrefill.schedulePrefill.endDate,
            visit_start_time:
              createNavigationPrefill.schedulePrefill.isUnscheduled ||
              createNavigationPrefill.schedulePrefill.isAnytime
                ? ""
                : createNavigationPrefill.schedulePrefill.startTime,
            visit_end_time:
              createNavigationPrefill.schedulePrefill.isUnscheduled ||
              createNavigationPrefill.schedulePrefill.isAnytime
                ? ""
                : createNavigationPrefill.schedulePrefill.endTime,
          }
        : {}),
    },
  });
  const customFieldsHydrationKey = useMemo(() => {
    const ids = visibleJobCustomFieldDefinitions
      .map((field) => field.id)
      .join(",");
    if (!isEditMode || !jobId) {
      return `create:${ids}`;
    }
    return `edit:${jobId}:${ids}:${JSON.stringify(editCustomFieldsRaw ?? [])}`;
  }, [isEditMode, jobId, visibleJobCustomFieldDefinitions, editCustomFieldsRaw]);

  const hydrateCustomFieldValues = (
    values: typeof initialJobCustomFields,
    options?: { shouldDirty?: boolean; shouldTouch?: boolean },
  ) => {
    setValue("custom_fields", values, {
      shouldDirty: options?.shouldDirty ?? false,
      shouldTouch: options?.shouldTouch ?? false,
    });
    visibleJobCustomFieldDefinitions.forEach((field) => {
      const key = customFieldFormKey(field.id);
      setValue(`custom_fields.${key}` as keyof AddJobFormData, values[key], {
        shouldDirty: options?.shouldDirty ?? false,
        shouldTouch: options?.shouldTouch ?? false,
      });
    });
  };

  useEffect(() => {
    if (isEditMode && jobId && !editHydratedRef.current) {
      return;
    }
    if (visibleJobCustomFieldDefinitions.length === 0) {
      setValue("custom_fields", {});
      customFieldsHydrationKeyRef.current = "empty";
      return;
    }
    if (customFieldsHydrationKeyRef.current === customFieldsHydrationKey) {
      return;
    }
    hydrateCustomFieldValues(initialJobCustomFields);
    customFieldsHydrationKeyRef.current = customFieldsHydrationKey;
  }, [
    customFieldsHydrationKey,
    initialJobCustomFields,
    isEditMode,
    jobId,
    visibleJobCustomFieldDefinitions,
    visibleJobCustomFieldDefinitions.length,
    setValue,
  ]);

  const clientId = watch("client_id");
  const addressId = watch("address_id");
  const visitJobType = watch("visit_job_type");
  const isRecurringJob = visitJobType === "2";

  const selectedClientIdNum =
    clientId && /^\d+$/.test(clientId) ? Number(clientId) : null;
  const { data: clientsResponse } = useGetAllClients();
  const { data: propertyPages, isPending: isPropertyAddressesPending } =
    useGetAllPropertyAddresses(selectedClientIdNum, undefined);
  const addPropertyMutation = useAddPropertyAddress();

  const clientOptions = (clientsResponse?.clients ?? []).map((c) => ({
    value: String(c.id),
    text:
      [c.first_name, c.last_name].filter(Boolean).join(" ").trim() ||
      c.company_name ||
      String(c.id),
  }));
  const propertyOptions = (propertyPages?.addresses ?? []).map(
    propertyAddressToSelectOption,
  );

  const propertyAddressInList = useMemo(
    () =>
      Boolean(addressId && propertyOptions.some((o) => o.value === addressId)),
    [addressId, propertyOptions],
  );

  const showClientPropertyLineSkeleton =
    Boolean(
      clientId &&
      addressId &&
      !forceShowClientPropertySelects &&
      selectedClientIdNum != null,
    ) &&
    !propertyAddressInList &&
    isPropertyAddressesPending;

  useEffect(() => {
    if (!isProfileReady) return;
    const allowed = isEditMode ? hasUpdate : hasStore;
    if (!allowed) {
      navigate("/jobs", { replace: true });
    }
  }, [isProfileReady, isEditMode, hasStore, hasUpdate, navigate]);

  useEffect(() => {
    editHydratedRef.current = false;
    customFieldsHydrationKeyRef.current = null;
    setDeletedJobProductLineIds([]);
  }, [jobId]);

  useEffect(() => {
    nextJobNumberRequestedRef.current = false;
  }, [isEditMode, jobId]);

  useEffect(() => {
    if (!isEditMode || !jobId || !jobBundle?.raw || editHydratedRef.current) {
      return;
    }
    const state = mapJobDetailApiToEditFormState(jobBundle.raw);
    reset({
      ...state.form,
      custom_fields: initialJobCustomFields,
    });
    setValue("visit_job_type", state.form.visit_job_type, {
      shouldDirty: false,
      shouldValidate: false,
    });
    setValue("visit_billing_type", state.form.visit_billing_type, {
      shouldDirty: false,
      shouldValidate: false,
    });
    setValue("frequency", state.form.frequency, {
      shouldDirty: false,
      shouldValidate: false,
    });
    hydrateCustomFieldValues(initialJobCustomFields);
    customFieldsHydrationKeyRef.current = customFieldsHydrationKey;
    setNotes(state.notes);
    setServiceItems(state.serviceItems);
    setDeletedJobProductLineIds([]);
    setSelectedClientName(state.selectedClientName);
    setSelectedPropertyText(state.selectedPropertyText);
    editHydratedRef.current = true;
  }, [
    customFieldsHydrationKey,
    initialJobCustomFields,
    isEditMode,
    jobId,
    jobBundle?.raw,
    reset,
    setValue,
  ]);

  useEffect(() => {
    if (isEditMode) {
      requestPrefillHydratedRef.current = null;
      return;
    }
    if (!requestPrefillId) {
      requestPrefillHydratedRef.current = null;
      return;
    }
    if (
      !requestPrefillData ||
      requestPrefillHydratedRef.current === requestPrefillId
    ) {
      return;
    }

    const requestData = requestPrefillData as ServiceRequestViewApi;
    const { clientId: resolvedClientId, addressId: resolvedAddressId } =
      extractServiceRequestEditIds(requestData);
    const propertyText =
      requestData.address?.title?.trim() ||
      requestData.address?.short_address?.trim() ||
      [requestData.address?.city, requestData.address?.province]
        .filter(Boolean)
        .join(", ")
        .trim() ||
      null;

    setValue("name", requestData.title ?? "");
    setValue(
      "client_id",
      resolvedClientId != null ? String(resolvedClientId) : "",
    );
    setValue(
      "address_id",
      resolvedAddressId != null ? String(resolvedAddressId) : "",
    );
    setValue("user_id", "");
    // Do not prefill notes when creating a job from request.
    setNotes([]);
    setServiceItems(
      mapRequestProductsToJobServiceItems(
        requestData.products,
        requestPrefillId,
      ),
    );
    setDeletedJobProductLineIds([]);
    setSelectedClientName(
      formatServiceRequestClientDisplayName(requestData.client) || null,
    );
    setSelectedPropertyText(propertyText);
    setForceShowClientPropertySelects(false);
    propertySelectSyncedRef.current = false;
    setPropertySelectResetKey((key) => key + 1);
    requestPrefillHydratedRef.current = requestPrefillId;
  }, [isEditMode, requestPrefillId, requestPrefillData, setValue]);

  useEffect(() => {
    if (isEditMode) {
      quotePrefillHydratedRef.current = null;
      return;
    }
    if (quotePrefillId == null) {
      quotePrefillHydratedRef.current = null;
      return;
    }
    const quotePrefillKey = String(quotePrefillId);
    if (
      !quotePrefillData?.raw ||
      quotePrefillHydratedRef.current === quotePrefillKey
    ) {
      return;
    }

    const hydrate = buildQuoteEditHydrateState(quotePrefillData.raw);
    setValue("client_id", hydrate.formValues.client_id);
    setValue("address_id", hydrate.formValues.property_id);
    setValue("user_id", "");
    setNotes([]);
    setServiceItems(
      mapQuoteProductsToJobServiceItems(quotePrefillData.raw, quotePrefillId),
    );
    setDeletedJobProductLineIds([]);
    setSelectedClientName(hydrate.selectedClientName);
    setSelectedPropertyText(hydrate.selectedPropertyText);
    setForceShowClientPropertySelects(false);
    propertySelectSyncedRef.current = false;
    setPropertySelectResetKey((key) => key + 1);
    quotePrefillHydratedRef.current = quotePrefillKey;
  }, [isEditMode, quotePrefillId, quotePrefillData, setValue]);

  useEffect(() => {
    const previousClientId = previousClientIdRef.current;
    previousClientIdRef.current = clientId;
    if (previousClientId && !clientId) {
      setValue("address_id", "");
      setSelectedPropertyText(null);
    }
  }, [clientId, setValue]);

  useEffect(() => {
    if (
      isEditMode ||
      (!createNavigationPrefill?.clientId &&
        !requestPrefillId &&
        !quotePrefillId)
    ) {
      return;
    }

    if (clientId && /^\d+$/.test(clientId) && !selectedClientName) {
      const clientNum = Number(clientId);
      const row = clientsResponse?.clients?.find((c) => c.id === clientNum);
      const label = row
        ? formatServiceRequestClientDisplayName(row) ||
          [row.first_name, row.last_name].filter(Boolean).join(" ").trim() ||
          row.company_name ||
          String(clientNum)
        : null;
      if (label?.trim()) setSelectedClientName(label);
    }

    if (
      clientId &&
      addressId &&
      /^\d+$/.test(addressId) &&
      !selectedPropertyText
    ) {
      const propNum = Number(addressId);
      const row = propertyPages?.addresses?.find((a) => a.id === propNum);
      const fromList =
        row &&
        (row.title?.trim() ||
          [row.city, row.province].filter(Boolean).join(", ") ||
          null);
      if (fromList) setSelectedPropertyText(fromList);
    }
  }, [
    addressId,
    clientId,
    clientsResponse,
    createNavigationPrefill?.clientId,
    isEditMode,
    propertyPages,
    requestPrefillId,
    quotePrefillId,
    selectedClientName,
    selectedPropertyText,
  ]);

  useEffect(() => {
    if (isEditMode || !addressId || !/^\d+$/.test(addressId)) {
      return;
    }

    if (selectedPropertyText && !propertySelectSyncedRef.current) {
      propertySelectSyncedRef.current = true;
      setPropertySelectResetKey((k) => k + 1);
      return;
    }

    const option = propertyOptions.find((o) => o.value === addressId);
    if (!option) return;

    const label =
      option.text?.trim() || option.description?.trim() || undefined;
    if (label && !selectedPropertyText) {
      setSelectedPropertyText(label);
    }
    if (!propertySelectSyncedRef.current) {
      propertySelectSyncedRef.current = true;
      setPropertySelectResetKey((k) => k + 1);
    }
  }, [addressId, isEditMode, propertyOptions, selectedPropertyText]);

  useEffect(() => {
    if (clientId && addressId && forceShowClientPropertySelects) {
      setForceShowClientPropertySelects(false);
    }
  }, [clientId, addressId, forceShowClientPropertySelects]);

  const loadNextJobNumber = async ({
    force = false,
    showErrorToast = false,
  }: {
    force?: boolean;
    showErrorToast?: boolean;
  } = {}) => {
    if (nextJobNumberInFlightRef.current) return;

    const currentNumber = getValues("number").trim();
    if (!force && currentNumber !== "") {
      nextJobNumberRequestedRef.current = true;
      return;
    }

    nextJobNumberInFlightRef.current = true;
    try {
      const next = await fetchNextJobNumber();
      const latestNumber = getValues("number").trim();
      if (force || latestNumber === "") {
        setValue("number", next, {
          shouldDirty: force,
          shouldTouch: force,
        });
        clearErrors("number");
      }
      nextJobNumberRequestedRef.current = true;
    } catch {
      if (showErrorToast) {
        toast.error(formatMessage({ id: "jobs.form.fetchNextNumberFailed" }));
      }
    } finally {
      nextJobNumberInFlightRef.current = false;
    }
  };

  useEffect(() => {
    if (isEditMode || nextJobNumberRequestedRef.current) return;
    if (getValues("number").trim() !== "") {
      nextJobNumberRequestedRef.current = true;
      return;
    }
    void loadNextJobNumber();
  }, [getValues, isEditMode]);

  useEffect(() => {
    return () => {
      noteObjectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  const handleNoteSave = (data: NoteFormData, noteId?: string) => {
    const imageUrls: NonNullable<RequestNote["attachments"]> = [
      ...data.existingImages.map((img) => ({
        id: img.id,
        url: img.url,
        name: img.name ?? "",
        ...(typeof img.size === "number" || typeof img.size === "string"
          ? { size: img.size }
          : {}),
        ...(img.file instanceof File ? { file: img.file } : {}),
      })),
      ...data.newImageItems.map((item, i) => {
        const url = URL.createObjectURL(item.file);
        noteObjectUrlsRef.current.push(url);
        return {
          id: `new-${noteId ?? "add"}-${i}`,
          url,
          name: item.file.name,
          file: item.file,
          size: item.file.size,
        };
      }),
    ];

    const nextUrlSet = new Set(imageUrls.map((x) => x.url));
    if (noteId) {
      const prev = notes.find((n) => n.id === noteId);
      prev?.attachments?.forEach((img) => {
        if (!nextUrlSet.has(img.url) && img.url.startsWith("blob:")) {
          URL.revokeObjectURL(img.url);
          noteObjectUrlsRef.current = noteObjectUrlsRef.current.filter(
            (u) => u !== img.url,
          );
        }
      });
    }

    const serverDeletes = (data.deleteImageIds ?? []).filter(
      (id) => !id.startsWith("new-"),
    );
    const prevNote = noteId ? notes.find((n) => n.id === noteId) : undefined;
    const deletedAttachmentIds =
      noteId != null && isEditMode && serverDeletes.length > 0
        ? [
            ...new Set([
              ...(prevNote?.deletedAttachmentIds ?? []),
              ...serverDeletes,
            ]),
          ]
        : noteId != null
          ? (prevNote?.deletedAttachmentIds ?? [])
          : undefined;

    const note: RequestNote = {
      id: noteId ?? crypto.randomUUID(),
      content: data.content.trim(),
      attachments: imageUrls.length > 0 ? imageUrls : undefined,
      related_links: data.related_links ?? {},
      ...(deletedAttachmentIds != null && deletedAttachmentIds.length > 0
        ? { deletedAttachmentIds }
        : {}),
    };
    if (noteId) {
      setNotes((prev) => prev.map((n) => (n.id === noteId ? note : n)));
    } else {
      setNotes((prev) => [...prev, note]);
    }
    setEditNote(null);
    setIsNoteModalOpen(false);
    setNoteModalBackendError(null);
  };

  const handleNoteEdit = (note: RequestNote) => {
    setNoteModalBackendError(null);
    setEditNote(note);
    setIsNoteModalOpen(true);
  };

  const handleNoteDelete = (id: string) => {
    const note = notes.find((n) => n.id === id);
    if (note?.attachments) {
      note.attachments.forEach((img) => {
        if (img.url.startsWith("blob:")) {
          URL.revokeObjectURL(img.url);
          noteObjectUrlsRef.current = noteObjectUrlsRef.current.filter(
            (u) => u !== img.url,
          );
        }
      });
    }
    setNotes((prev) => prev.filter((n) => n.id !== id));
  };

  const handleBack = () => {
    navigate("/jobs");
  };

  const handleSaveClick = (e: unknown) =>
    handleSubmit(onSubmit)(e as React.BaseSyntheticEvent);

  const applyJobFormBackendErrors = (error: unknown) => {
    setProductErrorsByItemId(
      mapProductErrorsToServiceItemIds(error, serviceItems),
    );
    const productIdx = getFirstProductErrorIndex(error);
    const noteIdx = getFirstNoteErrorIndex(error);
    const { applied, unmappedMessages } =
      setFormErrorsFromBackendDetailed<AddJobFormData>({
        error,
        setError,
        skipUnmappedFields: true,
        ignoreKeyPredicate: (key) =>
          /^products\.\d+\./.test(key) ||
          /^products_and_services\.\d+\./.test(key) ||
          /^deleted_products/.test(key) ||
          /^deleted_products_and_services/.test(key) ||
          /^notes\.\d+\./.test(key),
        fieldMap: {
          title: "name",
          name: "name",
          number: "number",
          client_id: "client_id",
          address_id: "address_id",
          property_id: "address_id",
          user_id: "user_id",
          salesperson_id: "user_id",
          "visit.start_date": "visit_start_date",
          "visit.end_date": "visit_end_date",
          "visit.start_time": "visit_start_time",
          "visit.end_time": "visit_end_time",
          "visit.is_schedule_later": "visit_is_schedule_later",
          "visit.is_any_time": "visit_is_any_time",
          "visit.job_type": "visit_job_type",
          "visit.repeat_type": "visit_repeat_type",
          "visit.end_after": "visit_end_after",
          "visit.end_after_unit": "visit_end_after_unit",
          "visit.instructions": "visit_instructions",
          "visit.is_send_email_for_users": "visit_is_send_email_for_users",
          "visit.reminder": "visit_team_reminder",
          billing_type: "visit_billing_type",
          billing_type_key: "visit_billing_type",
          frequency: "frequency",
        },
      });

    if (productIdx != null && serviceItems[productIdx]) {
      const nested = extractProductIndexFieldErrors(error, productIdx);
      if (nested && Object.keys(nested).length > 0) {
        const itemId = serviceItems[productIdx].id;
        setProductModalFieldErrorsByItemId((prev) => ({
          ...prev,
          [itemId]: wrapFieldErrorsAsAxiosShape(nested),
        }));
      }
    }

    if (productIdx != null && !serviceItems[productIdx]) {
      const nested = extractProductIndexFieldErrors(error, productIdx);
      if (nested) {
        Object.values(nested).forEach((v) => {
          const msg = Array.isArray(v) ? v[0] : v;
          if (typeof msg === "string") toast.error(msg);
        });
      }
    }

    if (noteIdx != null && notes[noteIdx]) {
      const nested = extractNoteIndexFieldErrors(error, noteIdx);
      setNoteModalBackendError(
        nested ? wrapFieldErrorsAsAxiosShape(nested) : error,
      );
      setEditNote(notes[noteIdx]);
      setIsNoteModalOpen(true);
    } else {
      setNoteModalBackendError(null);
      if (noteIdx != null) {
        const nested = extractNoteIndexFieldErrors(error, noteIdx);
        if (nested) {
          Object.values(nested).forEach((v) => {
            const msg = Array.isArray(v) ? v[0] : v;
            if (typeof msg === "string") toast.error(msg);
          });
        }
      }
    }

    unmappedMessages.forEach((msg) => toast.error(msg));
    if (!applied && unmappedMessages.length === 0) {
      const fallback = getBackendErrorMessage(error);
      if (fallback) toast.error(fallback);
    }
  };

  const createJobMutation = useMutation({
    mutationFn: (formData: FormData) => createJob(formData),
    onSuccess: (response: any) => {
      const jobId = response.job_id;
      toast.success(formatMessage({ id: "jobs.form.saveSuccess" }));
      navigate(`/jobs/${jobId}`);
    },
  });

  const updateJobMutation = useMutation({
    mutationFn: ({ id, formData }: { id: string; formData: FormData }) =>
      updateJob(id, formData),
    onSuccess: (response: any) => {
      const jobId = response.job_id;
      toast.success(formatMessage({ id: "jobs.form.updateSuccess" }));
      navigate(`/jobs/${jobId}`);
    },
  });

  const isSaving = createJobMutation.isPending || updateJobMutation.isPending;

  const onSubmit = (data: AddJobFormData) => {
    clearErrors();
    setProductErrorsByItemId({});
    setProductModalFieldErrorsByItemId({});
    setNoteModalBackendError(null);
    const serviceRequestIdForPayload =
      !isEditMode && requestPrefillId && /^\d+$/.test(requestPrefillId)
        ? requestPrefillId
        : undefined;
    const quoteIdForPayload =
      !isEditMode && quoteIdFromQuery !== "" && /^\d+$/.test(quoteIdFromQuery)
        ? quoteIdFromQuery
        : undefined;

    const formData = buildJobFormData({
      data: {
        ...data,
        frequency: getValues("frequency"),
      },
      notes,
      serviceItems,
      customFieldDefinitions: visibleJobCustomFieldDefinitions,
      customFieldValues: data.custom_fields,
      ...(serviceRequestIdForPayload != null
        ? { serviceRequestId: serviceRequestIdForPayload }
        : {}),
      ...(quoteIdForPayload != null ? { quoteId: quoteIdForPayload } : {}),
      ...(isEditMode && jobId
        ? {
            editJobId: jobId,
            ...(deletedJobProductLineIds.length > 0
              ? { deletedProductLineIds: deletedJobProductLineIds }
              : {}),
          }
        : {}),
    });
    if (isEditMode && jobId) {
      updateJobMutation.mutate(
        { id: jobId, formData },
        { onError: applyJobFormBackendErrors },
      );
    } else {
      createJobMutation.mutate(formData, {
        onError: applyJobFormBackendErrors,
      });
    }
  };

  const handleAddClientSuccess = (result: {
    clientId: number;
    clientName: string;
    propertyId?: number;
    propertyDisplayText?: string;
  }) => {
    setValue("client_id", String(result.clientId));
    setSelectedClientName(result.clientName);
    if (result.propertyId != null) {
      setValue("address_id", String(result.propertyId));
      setSelectedPropertyText(result.propertyDisplayText ?? null);
    } else {
      clientService
        .getPropertyAddresses(result.clientId, { page: 1, limit: 10 })
        .then((res) => {
          const first = res?.data?.[0];
          if (first) {
            setValue("address_id", String(first.id));
            setSelectedPropertyText(
              first.short_address ||
                (first.city && first.province
                  ? `${first.city}, ${first.province}`
                  : "") ||
                first.title ||
                null,
            );
          }
        })
        .catch(() => {});
    }
    queryClient.invalidateQueries({ queryKey: ["clients"] });
  };

  const handleAddPropertySave = async (data: PropertyAddress) => {
    if (selectedClientIdNum == null) return;
    await addPropertyMutation.mutateAsync(
      { clientId: selectedClientIdNum, dto: data },
      {
        onSuccess: async (created: unknown) => {
          const fresh = await queryClient.fetchQuery({
            queryKey: allPropertyAddressesQueryKey(
              selectedClientIdNum,
              undefined,
            ),
            queryFn: () =>
              clientService.getAllPropertyAddresses(
                selectedClientIdNum,
                undefined,
              ),
          });
          let idNum = extractCreatedPropertyAddressId(created);
          if (idNum == null && fresh.addresses?.length) {
            idNum = fresh.addresses[fresh.addresses.length - 1]!.id;
          }
          let displayText: string | null =
            data.short_address ||
            (data.city && data.province
              ? `${data.city}, ${data.province}`
              : "") ||
            data.title ||
            null;
          if (idNum != null) {
            const match = fresh.addresses?.find((a) => a.id === idNum);
            if (match?.title) displayText = match.title;
            setValue("address_id", String(idNum), {
              shouldDirty: true,
              shouldTouch: true,
            });
            setSelectedPropertyText(displayText);
            setPropertySelectResetKey((k) => k + 1);
          }
          setIsAddPropertyModalOpen(false);
        },
      },
    );
  };

  const applyServiceItemPayload = (
    payload: AddServiceProductSavePayload,
    editingItemOverride?: ProductServiceItem | null,
  ) => {
    const clearedId = editingItemOverride?.id;
    if (clearedId) {
      setProductErrorsByItemId((prev) => {
        const next = { ...prev };
        delete next[clearedId];
        return next;
      });
      setProductModalFieldErrorsByItemId((prev) => {
        const next = { ...prev };
        delete next[clearedId];
        return next;
      });
    }
    if (editingItemOverride) {
      setServiceItems((prev) =>
        prev.map((i) =>
          i.id === editingItemOverride.id
            ? applyProductLinePayload(i, payload)
            : i,
        ),
      );
    } else {
      setServiceItems((prev) => [...prev, applyProductLinePayload(null, payload)]);
    }
    setIsAddServiceModalOpen(false);
    setEditingServiceItem(null);
  };

  const handleAddServiceSave = (payload: AddServiceProductSavePayload) => {
    applyServiceItemPayload(payload, editingServiceItem);
  };

  const handleStartCreateCatalogProduct = (draft: AddServiceProductCreateDraft) => {
    setCreateCatalogProductApiErrors(null);
    setPendingCreatedProductFlow({
      draft,
      editingItem: editingServiceItem,
    });
    setIsCreateCatalogProductModalOpen(true);
  };

  const handleCreateCatalogProductSave = (
    payload: ProductServiceSettingsPayload,
  ) => {
    createCatalogProductPayloadRef.current = payload;
    setCreateCatalogProductApiErrors(null);
    createCatalogProductMutation.mutate(payload);
  };

  const containerWidth = isMobile ? "w-full" : "w-[960px] max-w-[960px]";
  const showRequestPrefillSkeleton =
    !isEditMode &&
    Boolean(requestPrefillId) &&
    isRequestPrefillLoading &&
    !requestPrefillData;
  const showQuotePrefillSkeleton =
    !isEditMode &&
    quotePrefillId != null &&
    isQuotePrefillLoading &&
    !quotePrefillData;

  const jobFormMainVisible =
    !isEditMode ||
    !jobId ||
    (!isJobDetailLoading && !isJobDetailError && !!jobBundle?.raw);

  const jobFormScrollRef = useBoundedScrollRootRef(jobFormMainVisible);
  useMobileKeyboardFocusGuard({
    enabled: isMobile,
    rootRef: jobFormScrollRef,
  });

  if (showRequestPrefillSkeleton || showQuotePrefillSkeleton) {
    return <FormPageSkeleton />;
  }

  if (isEditMode && jobId && isJobDetailLoading) {
    return <FormPageSkeleton />;
  }

  if (isEditMode && jobId && (isJobDetailError || !jobBundle?.raw)) {
    return (
      <div
        className={`flex min-h-[40vh] flex-col items-center justify-center gap-3 bg-[#EEEEEE] ${isRTL ? "rtl" : "ltr"} px-4`}
      >
        <p className="text-sm text-[var(--color-text-secondary)]">
          {formatMessage({ id: "jobs.detail.notFound" })}
        </p>
        <button
          type="button"
          className="text-sm font-medium text-[#2563EB] hover:underline"
          onClick={() => navigate("/jobs")}
        >
          {formatMessage({ id: "addRequest.back" })}
        </button>
      </div>
    );
  }

  return (
    <div
      className={`flex h-full min-h-0 mb-5 min-w-0 flex-1 flex-col overflow-hidden bg-[#EEEEEE] ${isRTL ? "rtl" : "ltr"} ${isMobile ? "px-4" : "px-0"}`}
    >
      <div
        ref={jobFormScrollRef}
        tabIndex={-1}
        className={boundedScrollRootClassName}
      >
        <AddRequestFormHeader
          isRTL={isRTL}
          containerWidth={containerWidth}
          isMobile={isMobile}
          onBack={handleBack}
          onSave={handleSaveClick}
          isSaving={isSaving}
          isEditMode={isEditMode}
          titleKey={
            isEditMode ? "jobs.form.editPageTitle" : "jobs.form.pageTitle"
          }
          saveSubmitLabelId="jobs.form.saveJob"
        />
        <div className="flex w-full flex-col items-center">
          <form
            className="flex w-full max-w-full flex-col items-center gap-5"
            onSubmit={handleSubmit(onSubmit)}
          >
            <JobDetailsSection
              containerWidth={containerWidth}
              control={control}
              errors={errors}
              clientId={clientId}
              addressId={addressId}
              clientOptions={clientOptions}
              propertyOptions={propertyOptions}
              selectedClientName={selectedClientName}
              selectedPropertyText={selectedPropertyText}
              setSelectedClientName={setSelectedClientName}
              setSelectedPropertyText={setSelectedPropertyText}
              clientSettingsMenuOpen={clientSettingsMenuOpen}
              setClientSettingsMenuOpen={setClientSettingsMenuOpen}
              forceShowClientPropertySelects={forceShowClientPropertySelects}
              setForceShowClientPropertySelects={
                setForceShowClientPropertySelects
              }
              setValue={setValue}
              clearErrors={clearErrors}
              onOpenAddClientModal={() => {
                setIsAddClientModalOpen(true);
                clearErrors("client_id");
                clearErrors("address_id");
              }}
              onOpenAddPropertyModal={() => {
                setIsAddPropertyModalOpen(true);
                clearErrors("address_id");
              }}
              onViewClientInNewTab={(id) => {
                window.open(`/clients/${id}`, "_blank", "noopener,noreferrer");
              }}
              selectedClientIdNum={selectedClientIdNum ?? null}
              propertySelectResetKey={propertySelectResetKey}
              salespersonOptions={salespersonOptions}
              showClientPropertyLineSkeleton={showClientPropertyLineSkeleton}
            />
            <ExtraFieldsSection
              containerWidth={containerWidth}
              control={control}
              fields={visibleJobCustomFieldDefinitions}
            />

            {!isEditMode ? (
              <JobScheduleSection
                containerWidth={containerWidth}
                control={control}
                errors={errors}
                setValue={setValue}
                getValues={getValues}
                clearErrors={clearErrors}
                trigger={trigger}
                watch={watch}
                scheduleFormSubmitted={scheduleFormSubmitted}
                teamMembers={jobScheduleTeamMembers}
              />
            ) : null}

            {isRecurringJob ? (
              <JobBillingTypeSection
                containerWidth={containerWidth}
                control={control}
                errors={errors}
                getValues={getValues}
                setValue={setValue}
              />
            ) : (
              <JobOneOffBillingSection
                containerWidth={containerWidth}
                control={control}
              />
            )}

            <ProductServiceSection
              containerWidth={containerWidth}
              serviceItems={serviceItems}
              setServiceItems={setServiceItems}
              editingServiceItem={editingServiceItem}
              setEditingServiceItem={setEditingServiceItem}
              isAddServiceModalOpen={isAddServiceModalOpen}
              setIsAddServiceModalOpen={setIsAddServiceModalOpen}
              formatCurrency={formatCurrency}
              onBeforeOpenAddModal={() => {}}
              getServiceLineHeadline={getServiceLineHeadline}
              serviceItemErrors={productErrorsByItemId}
              onRemoveServiceItem={(item) => {
                const existingLineId = parseExistingJobLineId(item.id);
                if (isEditMode && existingLineId != null) {
                  setDeletedJobProductLineIds((prev) =>
                    prev.includes(existingLineId)
                      ? prev
                      : [...prev, existingLineId],
                  );
                }
                setServiceItems((prev) => prev.filter((i) => i.id !== item.id));
                setProductErrorsByItemId((prev) => {
                  const next = { ...prev };
                  delete next[item.id];
                  return next;
                });
                setProductModalFieldErrorsByItemId((prev) => {
                  const next = { ...prev };
                  delete next[item.id];
                  return next;
                });
              }}
            />

            <NotesSection
              containerWidth={containerWidth}
              notes={notes}
              onAddNote={() => {
                setNoteModalBackendError(null);
                setEditNote(null);
                setIsNoteModalOpen(true);
              }}
              onEditNote={handleNoteEdit}
              onDeleteNote={handleNoteDelete}
            />
          </form>
        </div>
      </div>

      <AddClientModal
        isOpen={isAddClientModalOpen}
        onClose={() => setIsAddClientModalOpen(false)}
        onSuccess={handleAddClientSuccess}
      />

      {selectedClientIdNum != null && (
        <AddPropertyModal
          isOpen={isAddPropertyModalOpen}
          clientId={selectedClientIdNum}
          onClose={() => {
            if (addPropertyMutation.isPending) return;
            setIsAddPropertyModalOpen(false);
          }}
          onSave={handleAddPropertySave}
          isSubmitting={addPropertyMutation.isPending}
        />
      )}

      <NoteModal
        isOpen={isNoteModalOpen}
        editNote={editNote}
        onClose={() => {
          setNoteModalBackendError(null);
          setEditNote(null);
          setIsNoteModalOpen(false);
        }}
        onSave={handleNoteSave}
        backendError={noteModalBackendError ?? undefined}
        onClearBackendError={() => setNoteModalBackendError(null)}
      />

      <AddServiceProductModal
        isOpen={isAddServiceModalOpen}
        showCosts={showCosts}
        onClose={() => {
          setIsAddServiceModalOpen(false);
          setEditingServiceItem(null);
        }}
        onSave={handleAddServiceSave}
        onCreateNewProduct={handleStartCreateCatalogProduct}
        initialData={
          editingServiceItem
            ? {
                lineId: editingServiceItem.id,
                productId: editingServiceItem.productId,
                title: editingServiceItem.title,
                description: editingServiceItem.description,
                qty: editingServiceItem.qty,
                unitPrice: editingServiceItem.unitPrice,
                unitCost: editingServiceItem.unitCost,
                markupPercent: editingServiceItem.markupPercent,
                attachments: editingServiceItem.attachments,
              }
            : null
        }
        backendError={
          editingServiceItem
            ? productModalFieldErrorsByItemId[editingServiceItem.id]
            : undefined
        }
      />
      <AddProductServiceModal
        isOpen={isCreateCatalogProductModalOpen}
        onClose={() => {
          if (createCatalogProductMutation.isPending) return;
          setIsCreateCatalogProductModalOpen(false);
          setCreateCatalogProductApiErrors(null);
          setPendingCreatedProductFlow(null);
          createCatalogProductPayloadRef.current = null;
        }}
        onSave={handleCreateCatalogProductSave}
        prefillData={
          pendingCreatedProductFlow
            ? lineDraftToSettingsProductPayload(pendingCreatedProductFlow.draft)
            : null
        }
        apiErrors={createCatalogProductApiErrors}
        showCosts={showCosts}
        savePending={createCatalogProductMutation.isPending}
      />
    </div>
  );
}
