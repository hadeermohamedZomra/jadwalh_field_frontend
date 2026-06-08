import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useIntl } from "react-intl";
import { useForm, type Path } from "react-hook-form";
import { useNavigate, useParams, useLocation, useSearchParams } from "react-router-dom";
import { useMediaQuery } from "usehooks-ts";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import {
  boundedScrollRootClassName,
  useBoundedScrollRootRef,
} from "@/hooks/useBoundedScrollRoot";
import { useMobileKeyboardFocusGuard } from "@/hooks/useMobileKeyboardFocusGuard";
import { useLayout } from "@/contexts/LayoutContext";
import type { UploadedFile } from "@/components/shared";
import { FormPageSkeleton } from "@/components/FormPageSkeleton";
import NoteModal from "./note/NoteModal";
import type {
  NoteFormData,
  NoteModalProps,
  RequestNote,
} from "./note/NoteModal";
import {
  appendNoteRelatedLinksToFormData,
  mapNoteApiRelatedLinks,
  noteRelatedLinksToApiRecord,
} from "./note/noteRelatedLinks";
import type {
  AddServiceProductCreateDraft,
  ProductServiceItem,
  ProductAttachment,
  AddServiceProductSavePayload,
} from "./types";
import { AddServiceProductModal } from "./productService/AddServiceProductModal";
import { AddProductServiceModal } from "@/modules/settings/components/productsServices/AddProductServiceModal";
import type { ProductServiceSettingsPayload } from "@/modules/settings/components/productsServices/types";
import {
  useGetAllClients,
  useAddPropertyAddress,
  useGetProfileData,
  clientService,
  useGetAllPropertyAddresses,
} from "@/services/client-service";
import {
  useCreateServiceRequest,
  useUpdateServiceRequest,
  useServiceRequestShow,
  extractServiceRequestEditIds,
  formatServiceRequestClientDisplayName,
  assignedTeamIdsFromShowRequest,
  type CreateServiceRequestPayload,
} from "@/services/request-service";
import { ServiceRequestStatusEnum } from "@/modules/requests/service-request-status";
import type { AddRequestFormLocationState } from "@/modules/requests/types";
import type { ServiceRequestViewApi } from "@/services/types";
import {
  setFormErrorsFromBackendDetailed,
  getBackendErrorMessage,
  getFirstProductErrorIndex,
  extractProductIndexFieldErrors,
  wrapFieldErrorsAsAxiosShape,
  getFirstNoteErrorIndex,
  extractNoteIndexFieldErrors,
  mapProductErrorsToServiceItemIds,
  getBackendValidationErrors,
} from "@/utils/form-errors";
import { AddClientModal } from "./AddClientModal";
import { AddPropertyModal } from "@/modules/clients/components/addProperty/AddProperty";
import type { PropertyAddress } from "@/modules/clients/types";
import {
  AddRequestFormHeader,
  RequestDetailsSection,
  OverviewSection,
  OnSiteAssessmentSection,
  ProductServiceSection,
  NotesSection,
  DEFAULT_VALUES,
  formatCurrency,
  MAX_IMAGES,
  productLineTotal,
  type AddRequestFormData,
} from "./addRequest";
import { parseAddRequestNavigationPrefill } from "./addRequest/navigationPrefill";
import {
  getProductServiceItemFromMutationResponse,
  useCreateProductService as useCreateSettingsProductService,
  useGetProductServices,
  useGetProductsAndServicesSettings,
} from "@/services/product-service";
import {
  createdProductToLineItemPayload,
  lineDraftToSettingsProductPayload,
} from "./productService/productFlowMappings";
import {
  appendProductLineToFormData,
  applyProductLinePayload,
  resolveCatalogProductId,
  resolvePrivateName,
  resolveProductLineDisplayTitle,
} from "./productService/productLineSerialization";
import { resolvePrivateLineItemType } from "@/utils/private-line-item-type";
import { useGetAllTeamMembers } from "@/services/team-service";
import {
  apiDateStringToIsoDate,
  formatDateWithRegionalPattern,
  parseTimeToMinutes,
} from "@/utils/date";
import { propertyAddressToSelectOption } from "@/utils/propertyAddressSelect";

export type { AddRequestFormData };

/** Must match `useGetAllPropertyAddresses` (same `search` arg, including `undefined`). */
const allPropertyAddressesQueryKey = (clientId: number, search?: string) =>
  ["property-addresses", "all", clientId, search] as const;

/**
 * Create-address success does not return an id; after refetching the list, resolve the new row by title
 * (highest id when several share the same title).
 */
function findAddressIdByTitle(
  addresses: Array<{ id: number; title: string }>,
  title: string,
): number | null {
  const norm = (s: string | undefined) => (s ?? "").trim();
  const t = norm(title);
  const matches = addresses.filter((a) => norm(a.title) === t);
  if (!matches.length) return null;
  return matches.reduce((best, a) => (a.id > best.id ? a : best)).id;
}

/** File parts in the same order as `buildSubmitFormData` appends them (notes → products → overview). */
function collectMultipartFileSlots(
  notes: RequestNote[],
  serviceItems: ProductServiceItem[],
  overviewFiles: UploadedFile[],
): { id: string; size: number }[] {
  const slots: { id: string; size: number }[] = [];
  for (const n of notes) {
    for (const img of n.attachments ?? []) {
      if (img.file) slots.push({ id: img.id, size: img.file.size });
    }
  }
  for (const item of serviceItems) {
    const att = (item.attachments ?? []).find(
      (a): a is ProductAttachment => typeof a !== "string" && a.file != null,
    );
    if (att?.file) {
      slots.push({
        id: att.id ?? `${item.id}-product-image`,
        size: att.file.size,
      });
    }
  }
  for (const f of overviewFiles) {
    if (f.file != null) slots.push({ id: f.id, size: f.file.size });
  }
  return slots;
}

/** Per-file progress from overall multipart upload percent (same idea as `NoteModal` / note save). */
function distributeUploadProgress(
  percent: number,
  slots: { id: string; size: number }[],
): Map<string, number> {
  const totalSize = slots.reduce((sum, s) => sum + s.size, 0);
  const uploadedBytes = (percent / 100) * totalSize;
  let cumulative = 0;
  const map = new Map<string, number>();
  for (const slot of slots) {
    const { id, size } = slot;
    map.set(
      id,
      totalSize === 0
        ? percent
        : Math.min(
            100,
            Math.max(
              0,
              Math.round(((uploadedBytes - cumulative) / size) * 100),
            ),
          ),
    );
    cumulative += size;
  }
  return map;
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

  const imageFile =
    raw.image_file && typeof raw.image_file === "object" && !Array.isArray(raw.image_file)
      ? (raw.image_file as Record<string, unknown>)
      : null;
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

  const imageObj =
    raw.image && typeof raw.image === "object" && !Array.isArray(raw.image)
      ? (raw.image as Record<string, unknown>)
      : null;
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

function toBoolean(value: unknown): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value === 1;
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    return normalized === "1" || normalized === "true";
  }
  return false;
}

/** Laravel/API keys that differ from flat form field names (nested assessments, indices, aliases). */
function resolveAddRequestApiFieldPath(
  apiKey: string,
): Path<AddRequestFormData> | undefined {
  /** API may return `start_date` / legacy `schedule_start_date` for the same field. */
  const fromSchedulePayload: Partial<Record<string, Path<AddRequestFormData>>> =
    {
      start_date: "start_date",
      start_time: "start_time",
      end_date: "end_date",
      end_time: "end_time",
      schedule_start_date: "start_date",
      schedule_start_time: "start_time",
      schedule_end_date: "end_date",
      schedule_end_time: "end_time",
    };
  if (fromSchedulePayload[apiKey]) return fromSchedulePayload[apiKey];

  const assessment: Partial<Record<string, Path<AddRequestFormData>>> = {
    "assessments.start_date": "start_date",
    "assessments.start_time": "start_time",
    "assessments.end_date": "end_date",
    "assessments.end_time": "end_time",
    "assessments.is_schedule_later": "schedule_later",
    "assessments.is_any_time": "schedule_anytime",
    "assessments.is_send_email_for_users": "email_team_when_assigned",
    "assessments.instructions": "instructions",
    "assessments.reminder": "team_reminder",
  };
  if (assessment[apiKey]) return assessment[apiKey];
  if (/^assessments\.user_ids(\.\d+)?$/.test(apiKey)) {
    return "assigned_team_member_ids";
  }
  if (/^(assigned_team_member_ids|user_ids)(\.\d+)?$/.test(apiKey)) {
    return "assigned_team_member_ids";
  }
  if (apiKey === "attachments" || /^attachments\.\d+$/.test(apiKey)) {
    return "attachments";
  }
  return undefined;
}

export function AddRequestForm() {
  const { setHideSidebar } = useLayout();
  useLayoutEffect(() => {
    setHideSidebar(true);
    return () => setHideSidebar(false);
  }, [setHideSidebar]);

  const { formatMessage, locale } = useIntl();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { requestId } = useParams<{ requestId: string }>();
  const isEditMode = !!requestId;
  const createNavigationPrefillRef = useRef<
    AddRequestFormLocationState | null | undefined
  >(undefined);
  if (createNavigationPrefillRef.current === undefined) {
    createNavigationPrefillRef.current = isEditMode
      ? null
      : parseAddRequestNavigationPrefill(location.state, searchParams);
  }
  const createNavigationPrefill = createNavigationPrefillRef.current ?? null;
  const { data: productCatalog = [] } = useGetProductServices(undefined, {
    useCatalogEndpoint: true,
  });
  const { data: productsServicesSettings } = useGetProductsAndServicesSettings();
  const showCosts = productsServicesSettings?.show_costs ?? true;

  const { data: usersResponse } = useGetAllTeamMembers();
  const teamMembers = usersResponse?.map((user) => ({
    id: String(user.id),
    name: user.name,
  }));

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
  const isRTL = locale === "ar";
  const isMobile = useMediaQuery("(max-width: 1000px)");
  /** Same source as route guards (RequirePermission); Redux profile is still [] until Header syncs — that caused refresh → /requests. */
  const { data: profileData, isSuccess: isProfileReady } = useGetProfileData();
  const permissions = profileData?.permissions;
  const hasStore =
    Array.isArray(permissions) &&
    permissions.includes("clients.service_requests.store");
  const hasUpdate =
    Array.isArray(permissions) &&
    permissions.includes("clients.service_requests.update");
  const dateFormat = profileData?.regional_settings?.date_format;

  const formatRegisteredDate = useCallback(
    (loc: "en" | "ar" = "en") =>
      formatDateWithRegionalPattern(new Date(), dateFormat, loc),
    [dateFormat],
  );

  const noteObjectUrlsRef = useRef<string[]>([]);
  const overviewFilesRef = useRef<UploadedFile[]>([]);
  const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
  const [editNote, setEditNote] = useState<NoteModalProps["editNote"]>(null);
  const [notes, setNotes] = useState<RequestNote[]>([]);
  const [overviewFiles, setOverviewFiles] = useState<UploadedFile[]>([]);
  const [overviewDeletedAttachmentIds, setOverviewDeletedAttachmentIds] =
    useState<string[]>([]);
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
  /** Remount property SearchableSelect after add so trigger shows the new selection reliably. */
  const [propertySelectResetKey, setPropertySelectResetKey] = useState(0);
  const [teamDropdownOpen, setTeamDropdownOpen] = useState(false);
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
  /** Same append order as `buildSubmitFormData` — used in upload progress callback. */
  const multipartFileSlotsRef = useRef<{ id: string; size: number }[]>([]);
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
  /** Per line item: flattened `products.{i}.*` errors for AddServiceProductModal when user opens it. */
  const [productModalFieldErrorsByItemId, setProductModalFieldErrorsByItemId] =
    useState<Record<string, ReturnType<typeof wrapFieldErrorsAsAxiosShape>>>(
      {},
    );
  const [noteModalBackendError, setNoteModalBackendError] =
    useState<unknown>(null);
  const [productErrorsByItemId, setProductErrorsByItemId] = useState<
    Record<string, string>
  >({});
  const createCatalogProductPayloadRef =
    useRef<ProductServiceSettingsPayload | null>(null);

  const queryClient = useQueryClient();
  const editHydratedRef = useRef(false);
  const propertySelectSyncedRef = useRef(false);
  const createRequestMutation = useCreateServiceRequest();
  const updateRequestMutation = useUpdateServiceRequest();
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
  const isSaving =
    createRequestMutation.isPending || updateRequestMutation.isPending;
  const { data: showData, isLoading: isShowLoading } = useServiceRequestShow(
    isEditMode ? requestId : undefined,
  );

  useEffect(() => {
    if (!isProfileReady) return;
    const allowed = isEditMode ? hasUpdate : hasStore;
    if (!allowed) {
      navigate("/requests", { replace: true });
    }
  }, [isProfileReady, isEditMode, hasStore, hasUpdate, navigate]);

  useEffect(() => {
    editHydratedRef.current = false;
  }, [requestId]);

  const {
    control,
    handleSubmit,
    setValue,
    setError,
    clearErrors,
    trigger,
    getValues,
    watch,
    formState: { errors, isSubmitted },
  } = useForm<AddRequestFormData>({
    mode: "onSubmit",
    reValidateMode: "onChange",
    defaultValues: {
      ...DEFAULT_VALUES,
      registered_at: formatRegisteredDate(locale === "ar" ? "ar" : "en"),
      client_id: createNavigationPrefill?.clientId
        ? String(createNavigationPrefill.clientId)
        : "",
      property_id:
        createNavigationPrefill?.propertyId != null
          ? String(createNavigationPrefill.propertyId)
          : "",
      title: createNavigationPrefill?.titlePrefill ?? "",
      instructions: createNavigationPrefill?.instructionsPrefill ?? "",
      has_assessment: !!createNavigationPrefill?.instructionsPrefill,
      assigned_team_member_ids: createNavigationPrefill?.assignedUserIds ?? [],
      ...(createNavigationPrefill?.schedulePrefill
        ? {
            schedule_later: createNavigationPrefill.schedulePrefill.isUnscheduled,
            schedule_anytime:
              !createNavigationPrefill.schedulePrefill.isUnscheduled &&
              createNavigationPrefill.schedulePrefill.isAnytime,
            start_date: createNavigationPrefill.schedulePrefill.isUnscheduled
              ? ""
              : createNavigationPrefill.schedulePrefill.startDate,
            end_date: createNavigationPrefill.schedulePrefill.isUnscheduled
              ? ""
              : createNavigationPrefill.schedulePrefill.endDate,
            start_time:
              createNavigationPrefill.schedulePrefill.isUnscheduled ||
              createNavigationPrefill.schedulePrefill.isAnytime
                ? ""
                : createNavigationPrefill.schedulePrefill.startTime,
            end_time:
              createNavigationPrefill.schedulePrefill.isUnscheduled ||
              createNavigationPrefill.schedulePrefill.isAnytime
                ? ""
                : createNavigationPrefill.schedulePrefill.endTime,
          }
        : {}),
    },
  });

  const registeredAt = watch("registered_at");
  const clientId = watch("client_id");
  const propertyId = watch("property_id");
  const scheduleLater = watch("schedule_later");
  const scheduleAnytime = watch("schedule_anytime");
  const assignedTeamMemberIds = watch("assigned_team_member_ids") ?? [];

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

  const propertyIdInList = useMemo(
    () =>
      Boolean(
        propertyId &&
          propertyOptions.some((o) => o.value === propertyId),
      ),
    [propertyId, propertyOptions],
  );

  const showClientPropertyLineSkeleton =
    Boolean(
      clientId &&
        propertyId &&
        !forceShowClientPropertySelects &&
        selectedClientIdNum != null,
    ) &&
    !propertyIdInList &&
    isPropertyAddressesPending;

  useEffect(() => {
    if (!clientId) {
      setValue("property_id", "");
      setSelectedPropertyText(null);
    }
  }, [clientId, setValue]);

  useEffect(() => {
    if (isEditMode || !createNavigationPrefill?.clientId) return;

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
      propertyId &&
      /^\d+$/.test(propertyId) &&
      !selectedPropertyText
    ) {
      const propNum = Number(propertyId);
      const row = propertyPages?.addresses?.find((a) => a.id === propNum);
      const fromList =
        row &&
        (row.title?.trim() ||
          [row.city, row.province].filter(Boolean).join(", ") ||
          null);
      if (fromList) setSelectedPropertyText(fromList);
    }
  }, [
    isEditMode,
    createNavigationPrefill?.clientId,
    clientId,
    propertyId,
    selectedClientName,
    selectedPropertyText,
    clientsResponse,
    propertyPages,
  ]);

  useEffect(() => {
    if (isEditMode || !propertyId || !/^\d+$/.test(propertyId)) return;
    const option = propertyOptions.find((o) => o.value === propertyId);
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
  }, [
    isEditMode,
    propertyId,
    propertyOptions,
    selectedPropertyText,
  ]);

  useEffect(() => {
    if (clientId && propertyId && forceShowClientPropertySelects) {
      setForceShowClientPropertySelects(false);
    }
  }, [clientId, propertyId, forceShowClientPropertySelects]);

  useEffect(() => {
    if (scheduleLater) {
      setValue("start_date", "");
      setValue("start_time", "");
      clearErrors(["start_date", "start_time"]);
    }
  }, [scheduleLater, setValue, clearErrors]);

  useEffect(() => {
    if (scheduleAnytime) {
      clearErrors(["end_date", "end_time"]);
    }
  }, [scheduleAnytime, clearErrors]);

  useEffect(() => {
    if (!isEditMode) {
      setValue(
        "registered_at",
        formatRegisteredDate(locale === "ar" ? "ar" : "en"),
      );
    }
  }, [isEditMode, setValue, locale, formatRegisteredDate]);

  /** Map API reminder number to form team_reminder value */
  const mapApiReminderToForm = (n: number): string => {
    const map: Record<number, string> = {
      0: "none",
      1: "at_start",
      2: "30_min",
      3: "1_hr",
      4: "2_hr",
      5: "5_hr",
      6: "24_hr",
    };
    return map[n] ?? "none";
  };

  useEffect(() => {
    if (!isEditMode || !requestId || !showData || editHydratedRef.current) {
      return;
    }
    const d = showData as ServiceRequestViewApi;
    const { clientId: resolvedClientId, addressId: resolvedAddressId } =
      extractServiceRequestEditIds(d);
    setValue("title", d.title ?? "");
    setValue(
      "client_id",
      resolvedClientId != null ? String(resolvedClientId) : "",
    );
    setValue(
      "property_id",
      resolvedAddressId != null ? String(resolvedAddressId) : "",
    );
    setValue(
      "registered_at",
      d.created_at
        ? d.created_at
        : formatRegisteredDate(locale === "ar" ? "ar" : "en"),
    );
    setValue("overview_details", d.overview_details ?? "");
    setValue("has_assessment", toBoolean(d?.has_assessment));
    setValue("instructions", d.assessments?.instructions ?? "");
    setValue(
      "start_date",
      apiDateStringToIsoDate(d.assessments?.start_date ?? undefined),
    );
    setValue("start_time", d.assessments?.start_time ?? "");
    setValue(
      "end_date",
      apiDateStringToIsoDate(d.assessments?.end_date ?? undefined),
    );
    setValue("end_time", d.assessments?.end_time ?? "");
    setValue("schedule_later", !!d.assessments?.is_schedule_later);
    setValue("schedule_anytime", !!d.assessments?.is_any_time);
    setValue("assigned_team_member_ids", assignedTeamIdsFromShowRequest(d));
    setValue(
      "email_team_when_assigned",
      !!d.assessments?.is_send_email_for_users,
    );
    setValue(
      "team_reminder",
      mapApiReminderToForm(
        Number(d.assessments?.reminder_key ?? d.assessments?.reminder ?? 0),
      ),
    );
    setNotes(
      (d.notes ?? []).map((n) => {
        const fromApi =
          n.attachments != null && n.attachments.length > 0
            ? n.attachments
            : (n.images ?? []);
        return {
          id: String(n.id),
          content: n.details ?? "",
          attachments: fromApi.map((img) => ({
            id: String(img.id ?? img.url ?? ""),
            url: img.url ?? "",
            name: img.name ?? "",
            size: img.size,
          })),
          related_links: mapNoteApiRelatedLinks(
            (n as { related_links?: unknown }).related_links,
          ),
        };
      }),
    );
    const products = (d.products ?? []) as Array<Record<string, unknown>>;
    setServiceItems(
      products.map((p, i) => {
        const lineId = `line-${requestId}-${i}`;
        const attachments = mapRequestProductLineImageAttachments(p, lineId);
        const pid = p.product_id != null ? Number(p.product_id) : undefined;
        const catalogProductId =
          pid != null && Number.isFinite(pid) && pid > 0 ? pid : undefined;
        const title = resolveProductLineDisplayTitle(p);
        const privateName =
          typeof p.name === "string" ? p.name.trim() : "";
        const isPrivateLine =
          catalogProductId == null &&
          (toBoolean(p.is_private) || privateName !== "");
        return {
          id: lineId,
          productId: catalogProductId,
          ...(isPrivateLine
            ? {
                name: privateName || title,
                is_private: true as const,
                item_type: resolvePrivateLineItemType(
                  p.item_type ?? p.item_type_key,
                  1,
                ),
              }
            : {}),
          title,
          description: typeof p.description === "string" ? p.description : "",
          qty: Number(p.quantity) || 0,
          unitPrice: Number(p.unit_price) || 0,
          unitCost: Number(p.unit_cost) || 0,
          markupPercent: Number(p.markup ?? p.mark_up) || 0,
          attachments,
        };
      }),
    );
    setOverviewFiles(
      (d.attachments ?? []).map((a) => ({
        id: String(a.id),
        url: a.url,
        name: a.name,
        size: a.size ?? 0,
      })),
    );
    setOverviewDeletedAttachmentIds([]);
    editHydratedRef.current = true;
  }, [
    isEditMode,
    requestId,
    showData,
    setValue,
    setNotes,
    setServiceItems,
    setOverviewFiles,
    locale,
    formatRegisteredDate,
  ]);

  useEffect(() => {
    if (!isEditMode || !requestId || !showData) return;
    const d = showData as ServiceRequestViewApi;

    if (clientId && /^\d+$/.test(clientId)) {
      const clientNum = Number(clientId);
      const row = clientsResponse?.clients?.find((c) => c.id === clientNum);
      const label = row
        ? formatServiceRequestClientDisplayName(row) ||
          [row.first_name, row.last_name].filter(Boolean).join(" ").trim() ||
          row.company_name ||
          String(clientNum)
        : formatServiceRequestClientDisplayName(d.client) || null;
      setSelectedClientName(label?.trim() ? label : null);
    }

    if (clientId && propertyId && /^\d+$/.test(propertyId)) {
      const propNum = Number(propertyId);
      const row = propertyPages?.addresses?.find((a) => a.id === propNum);
      const fromList =
        row &&
        (row.title?.trim() ||
          [row.city, row.province].filter(Boolean).join(", ") ||
          null);
      const { addressId: originalAddressId } = extractServiceRequestEditIds(d);
      const addr = d.address;
      if (fromList) {
        setSelectedPropertyText(fromList);
      } else if (
        originalAddressId != null &&
        propNum === originalAddressId &&
        addr
      ) {
        const fallback =
          addr.title?.trim() ||
          [addr.city, addr.province].filter(Boolean).join(", ") ||
          null;
        setSelectedPropertyText(fallback);
      }
      /* If the user picked a different address (e.g. newly created) and it is not in the list yet, keep `selectedPropertyText` from the add-property success handler. */
    } else if (!propertyId) {
      setSelectedPropertyText(null);
    }
  }, [
    isEditMode,
    requestId,
    showData,
    clientId,
    propertyId,
    clientsResponse,
    propertyPages,
  ]);

  useEffect(() => {
    overviewFilesRef.current = overviewFiles;
  }, [overviewFiles]);

  useEffect(() => {
    return () => {
      overviewFilesRef.current.forEach((item) => {
        if (item.file != null && item.url?.startsWith?.("blob:")) {
          URL.revokeObjectURL(item.url);
        }
      });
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

  const handleBack = () => navigate("/requests");

  const handleSaveClick = (e: unknown) =>
    handleSubmit(onSubmit)(e as React.BaseSyntheticEvent);

  const mapReminderToApi = (value: string): number => {
    debugger;
    const map: Record<string, number> = {
      none: 0,
      at_start: 1,
      "30_min": 2,
      "1_hr": 3,
      "2_hr": 4,
      "5_hr": 5,
      "24_hr": 6,
    };
    return map[value] ?? 0;
  };

  const formatDateForApi = (val: string | Date | undefined): string => {
    if (val == null || val === "") return "";
    if (typeof val === "string") return val;
    if (val instanceof Date) return val.toISOString().slice(0, 10);
    return "";
  };

  const formatTimeForApi = (val: string | Date | undefined): string => {
    if (val == null || val === "") return "";
    if (typeof val === "string") return val;
    if (val instanceof Date) {
      const h = val.getHours().toString().padStart(2, "0");
      const m = val.getMinutes().toString().padStart(2, "0");
      return `${h}:${m}`;
    }
    return "";
  };

  const buildSubmitPayload = (
    data: AddRequestFormData,
  ): CreateServiceRequestPayload => {
    const clientIdNum = selectedClientIdNum ?? 0;
    const addressIdNum = propertyId ? parseInt(propertyId, 10) : 0;
    const userIds = (data.assigned_team_member_ids ?? [])
      .map((id) => Number(id))
      .filter((n) => !Number.isNaN(n));

    const teamReminder = data.team_reminder ?? "none";
    const reminderNum = mapReminderToApi(teamReminder);

    const overviewNonBlobUrls = overviewFiles
      .map((f) => f.url)
      .filter(
        (url): url is string =>
          typeof url === "string" && url.length > 0 && !url.startsWith("blob:"),
      );

    return {
      title: data.title.trim(),
      client_id: clientIdNum,
      property_id: addressIdNum,
      address_id: addressIdNum,
      overview_details: data.overview_details?.trim() ?? "",
      ...(overviewNonBlobUrls.length === 0
        ? { attachments: [] as string[] }
        : {}),
      ...(isEditMode && overviewDeletedAttachmentIds.length > 0
        ? {
            delete_attachments: overviewDeletedAttachmentIds.map(String),
          }
        : {}),
      status: ServiceRequestStatusEnum.New,
      instructions: data.instructions?.trim() ?? "",
      start_date: formatDateForApi(data.start_date),
      start_time: formatTimeForApi(data.start_time),
      end_date: formatDateForApi(data.end_date),
      end_time: formatTimeForApi(data.end_time),
      schedule_later: data.schedule_later,
      schedule_anytime: data.schedule_anytime,
      is_schedule_later: data.schedule_later ? 1 : 0,
      is_any_time: data.schedule_anytime ? 1 : 0,
      email_team_when_assigned: data.email_team_when_assigned,
      is_send_email_for_users: data.email_team_when_assigned ? 1 : 0,
      assigned_team_member_ids: userIds,
      user_ids: userIds,
      team_reminder: teamReminder,
      has_assessment: data.has_assessment ? 1 : 0,
      reminder: Number(teamReminder),
      notes: notes.map((n) => {
        const text = n.content?.trim() ?? "";
        const nonBlobUrls = (n.attachments ?? [])
          .map((img) => img.url)
          .filter(
            (url): url is string =>
              typeof url === "string" &&
              url.length > 0 &&
              !url.startsWith("blob:"),
          );
        const row: {
          id?: number;
          content: string;
          details: string;
          attachments?: string[];
          delete_attachments?: string[];
          related_links?: Record<string, number>;
        } = {
          content: text,
          details: text,
        };
        if (n.id && /^\d+$/.test(n.id)) {
          row.id = parseInt(n.id, 10);
        }
        if (n.related_links != null) {
          row.related_links =
            noteRelatedLinksToApiRecord(n.related_links) ?? {};
        }
        // API validates notes.*.attachments.* as multipart files — sending https URLs in JSON fails.
        // When only server URLs remain, omit `attachments` so the backend keeps files unless
        // `delete_attachments` lists removals.
        if (nonBlobUrls.length === 0) {
          row.attachments = [];
        }
        if (
          isEditMode &&
          n.deletedAttachmentIds != null &&
          n.deletedAttachmentIds.length > 0
        ) {
          row.delete_attachments = n.deletedAttachmentIds.map(String);
        }
        return row;
      }),
      products: serviceItems.map((item) => {
        const qty = Number(item.qty) || 0;
        const unitPrice = Number(item.unitPrice) || 0;
        const unitCost = Number(item.unitCost) || 0;
        const markUp = Number(item.markupPercent) || 0;
        const serviceRequestId =
          isEditMode && requestId ? parseInt(requestId, 10) : 0;
        const nonBlobUrls = (item.attachments ?? [])
          .map((a) => (typeof a === "string" ? a : a.url))
          .filter(
            (url): url is string =>
              typeof url === "string" &&
              url.length > 0 &&
              !url.startsWith("blob:"),
          );
        const catalogProductId =
          resolveCatalogProductId(item) ?? 0;
        const privateName = resolvePrivateName(item);
        const isPrivate = item.is_private === true && privateName !== "";
        // Same as notes: do not send remote URLs as `attachments` in JSON (API expects files).
        // Omit the key when server URLs remain so the backend keeps them; `[]` when none.
        const row: CreateServiceRequestPayload["products"][number] = {
          service_request_id: Number.isFinite(serviceRequestId)
            ? serviceRequestId
            : 0,
          title: item.title?.trim() ?? "",
          description: item.description?.trim() ?? "",
          quantity: qty,
          unit_cost: unitCost,
          markup: markUp,
          unit_price: unitPrice,
          total: productLineTotal(qty, unitPrice),
          ...(isPrivate
            ? {
                name: privateName,
                is_private: true,
                item_type: resolvePrivateLineItemType(item.item_type, 1),
              }
            : catalogProductId > 0
              ? { product_id: catalogProductId }
              : {}),
          ...(nonBlobUrls.length === 0 ? { attachments: [] as string[] } : {}),
          ...(item.removeProductImage ? { remove_image: true } : {}),
        };
        return row;
      }),
    };
  };

  /** Build FormData for submit so overview attachments are sent as actual File objects (backend expects files, not blob URLs). */
  const buildSubmitFormData = (data: AddRequestFormData): FormData => {
    const payload = buildSubmitPayload(data);
    const formData = new FormData();

    formData.append("title", payload.title);
    formData.append("client_id", String(payload.client_id));
    formData.append("property_id", String(payload.property_id));
    formData.append("address_id", String(payload.address_id));
    formData.append("overview_details", payload.overview_details);
    formData.append("status", String(payload.status));
    formData.append("instructions", payload.instructions);
    formData.append("has_assessment", String(payload.has_assessment));
    formData.append("start_date", payload.start_date);
    formData.append("start_time", payload.start_time);
    formData.append("end_date", payload.end_date);
    formData.append("end_time", payload.end_time);
    formData.append("schedule_later", payload.schedule_later ? "1" : "0");
    formData.append("schedule_anytime", payload.schedule_anytime ? "1" : "0");
    formData.append("is_schedule_later", String(payload.is_schedule_later));
    formData.append("is_any_time", String(payload.is_any_time));
    formData.append(
      "email_team_when_assigned",
      payload.email_team_when_assigned ? "1" : "0",
    );
    formData.append(
      "is_send_email_for_users",
      String(payload.is_send_email_for_users),
    );
    formData.append("team_reminder", payload.team_reminder);
    formData.append("reminder", String(payload.reminder));
    payload.assigned_team_member_ids.forEach((id, i) =>
      formData.append(`assigned_team_member_ids[${i}]`, String(id)),
    );
    payload.user_ids.forEach((id, i) =>
      formData.append(`user_ids[${i}]`, String(id)),
    );

    if (isEditMode && overviewDeletedAttachmentIds.length > 0) {
      overviewDeletedAttachmentIds.forEach((id, j) =>
        formData.append(`delete_attachments[${j}]`, String(id)),
      );
    }

    notes.forEach((note, i) => {
      const noteText = note.content?.trim() ?? "";
      if (note.id && /^\d+$/.test(note.id)) {
        formData.append(`notes[${i}][id]`, note.id);
      }
      formData.append(`notes[${i}][content]`, noteText);
      formData.append(`notes[${i}][details]`, noteText);
      if (
        isEditMode &&
        note.deletedAttachmentIds != null &&
        note.deletedAttachmentIds.length > 0
      ) {
        note.deletedAttachmentIds.forEach((id, j) =>
          formData.append(`notes[${i}][delete_attachments][${j}]`, String(id)),
        );
      }
      (note.attachments ?? [])
        .filter((img): img is typeof img & { file: File } => img.file != null)
        .forEach((img, j) => {
          formData.append(
            `notes[${i}][attachments][${j}]`,
            img.file,
            img.name || img.file.name,
          );
        });
      if (note.related_links != null) {
        appendNoteRelatedLinksToFormData(
          formData,
          `notes[${i}][related_links]`,
          note.related_links,
        );
      }
    });

    serviceItems.forEach((item, i) => {
      const serviceRequestId =
        isEditMode && requestId ? parseInt(requestId, 10) : 0;
      appendProductLineToFormData(formData, `products[${i}]`, item, {
        extras: {
          service_request_id: String(
            Number.isFinite(serviceRequestId) ? serviceRequestId : 0,
          ),
        },
        total: productLineTotal(Number(item.qty) || 0, Number(item.unitPrice) || 0),
      });
    });

    overviewFiles.forEach((f, index) => {
      if (f.file != null) {
        formData.append(`attachments[${index}]`, f.file, f.name || f.file.name);
      }
    });

    return formData;
  };

  const scrollToFirstError = () => {
    setTimeout(() => {
      document
        .querySelector(
          ".syncfusion-input-has-error, .syncfusion-select-has-error, [data-error], [aria-invalid='true']",
        )
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 100);
  };

  const clearMultipartUploadUi = () => {
    multipartFileSlotsRef.current = [];
    setOverviewFiles((prev) =>
      prev.map((f) =>
        f.uploadStatus != null || f.uploadProgress != null
          ? { ...f, uploadStatus: undefined, uploadProgress: undefined }
          : f,
      ),
    );
    setNotes((prev) =>
      prev.map((n) => ({
        ...n,
        attachments: n.attachments?.map((img) =>
          img.uploadStatus != null || img.uploadProgress != null
            ? {
                ...img,
                uploadStatus: undefined,
                uploadProgress: undefined,
              }
            : img,
        ),
      })),
    );
    setServiceItems((prev) =>
      prev.map((item) => ({
        ...item,
        attachments: item.attachments?.map((a) => {
          if (typeof a === "string") return a;
          return a.uploadStatus != null || a.uploadProgress != null
            ? {
                ...a,
                uploadStatus: undefined,
                uploadProgress: undefined,
              }
            : a;
        }),
      })),
    );
  };

  const handleApiFieldErrors = (error: unknown) => {
    clearMultipartUploadUi();
    setProductErrorsByItemId(
      mapProductErrorsToServiceItemIds(error, serviceItems),
    );
    const productIdx = getFirstProductErrorIndex(error);
    const noteIdx = getFirstNoteErrorIndex(error);
    const { applied, unmappedMessages } =
      setFormErrorsFromBackendDetailed<AddRequestFormData>({
        error,
        setError,
        skipUnmappedFields: true,
        ignoreKeyPredicate: (key) =>
          /^products\.\d+\./.test(key) || /^notes\.\d+\./.test(key),
        fieldMap: {
          title: "title",
          client_id: "client_id",
          property_id: "property_id",
          address_id: "property_id",
          registered_at: "registered_at",
          created_at: "registered_at",
          service_details: "overview_details",
          overview_details: "overview_details",
          attachments: "attachments",
          instructions: "instructions",
          onsite_assessment_instructions: "instructions",
          start_date: "start_date",
          start_time: "start_time",
          end_date: "end_date",
          end_time: "end_time",
          schedule_start_date: "start_date",
          schedule_start_time: "start_time",
          schedule_end_date: "end_date",
          schedule_end_time: "end_time",
          schedule_later: "schedule_later",
          schedule_anytime: "schedule_anytime",
          has_assessment: "has_assessment",
          is_schedule_later: "schedule_later",
          is_any_time: "schedule_anytime",
          assigned_team_member_ids: "assigned_team_member_ids",
          user_ids: "assigned_team_member_ids",
          email_team_when_assigned: "email_team_when_assigned",
          is_send_email_for_users: "email_team_when_assigned",
          team_reminder: "team_reminder",
          reminder: "team_reminder",
        },
        fieldKeyResolver: resolveAddRequestApiFieldPath,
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

    const apiErrKeys = Object.keys(getBackendValidationErrors(error) ?? {});
    const hasScheduleApiError = apiErrKeys.some(
      (k) =>
        k === "start_date" ||
        k === "start_time" ||
        k === "end_date" ||
        k === "end_time" ||
        k.startsWith("schedule_start_") ||
        k.startsWith("schedule_end_") ||
        /^assessments\.(start|end)_(date|time)$/.test(k),
    );

    if (hasScheduleApiError) {
      setTimeout(() => {
        document
          .getElementById("add-request-onsite-assessment")
          ?.scrollIntoView({
            behavior: "smooth",
            block: "center",
          });
      }, 100);
    } else if (productIdx != null) {
      setTimeout(() => {
        document.getElementById("add-request-product-service")?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      }, 100);
    } else if (applied) {
      scrollToFirstError();
    }
    unmappedMessages.forEach((msg) => toast.error(msg));
    if (
      !applied &&
      unmappedMessages.length === 0 &&
      productIdx == null &&
      noteIdx == null
    ) {
      const message = getBackendErrorMessage(error);
      toast.error(message || formatMessage({ id: "addRequest.saveFailed" }));
    }
  };

  const onSubmit = (data: AddRequestFormData) => {
    clearErrors();
    setProductErrorsByItemId({});
    setProductModalFieldErrorsByItemId({});
    if (!data.schedule_later) {
      const start = data.start_date?.trim() ?? "";
      const end = data.end_date?.trim() ?? "";
      if (start && end && start > end) {
        const msg = formatMessage({
          id: "addRequest.validation.endDateMustBeAfterStartDate",
        });
        setError("end_date", { type: "manual", message: msg });
        toast.error(msg);
        setTimeout(() => {
          document
            .getElementById("add-request-onsite-assessment")
            ?.scrollIntoView({ behavior: "smooth", block: "center" });
        }, 100);
        return;
      }
    }

    if (!data.schedule_later && !data.schedule_anytime) {
      const startDate = data.start_date?.trim() ?? "";
      const endDate = data.end_date?.trim() ?? "";
      const startTime =
        data.start_time == null ? "" : String(data.start_time).trim();
      const endTime = data.end_time == null ? "" : String(data.end_time).trim();
      const startM = parseTimeToMinutes(startTime);
      const endM = parseTimeToMinutes(endTime);
      if (
        startDate &&
        endDate &&
        startTime &&
        endTime &&
        startM != null &&
        endM != null &&
        endM <= startM
      ) {
        const msg = formatMessage({
          id: "addRequest.validation.endTimeMustBeAfterStartTime",
        });
        setError("end_time", { type: "manual", message: msg });
        toast.error(msg);
        setTimeout(() => {
          document
            .getElementById("add-request-onsite-assessment")
            ?.scrollIntoView({ behavior: "smooth", block: "center" });
        }, 100);
        return;
      }
    }

    const hasOverviewFiles = overviewFiles.some((f) => f.file != null);
    const hasNoteFiles = notes.some((n) =>
      (n.attachments ?? []).some((img) => img.file != null),
    );
    const hasProductFiles = serviceItems.some((p) =>
      (p.attachments ?? []).some(
        (a) => typeof a !== "string" && a.file != null,
      ),
    );
    const hasProductImageRemoval = serviceItems.some(
      (p) => p.removeProductImage,
    );
    const useFormData =
      hasOverviewFiles ||
      hasNoteFiles ||
      hasProductFiles ||
      hasProductImageRemoval;
    const payload = useFormData
      ? buildSubmitFormData(data)
      : buildSubmitPayload(data);

    const fileSlots = useFormData
      ? collectMultipartFileSlots(notes, serviceItems, overviewFiles)
      : [];
    multipartFileSlotsRef.current = fileSlots;

    const applyMultipartProgress = (percent: number) => {
      const slots = multipartFileSlotsRef.current;
      if (slots.length === 0) return;
      const map = distributeUploadProgress(percent, slots);
      setOverviewFiles((prev) =>
        prev.map((f) =>
          f.file != null && map.has(f.id)
            ? {
                ...f,
                uploadStatus: "uploading" as const,
                uploadProgress: map.get(f.id) ?? 0,
              }
            : f,
        ),
      );
      setNotes((prev) =>
        prev.map((n) => ({
          ...n,
          attachments: n.attachments?.map((img) =>
            img.file != null && map.has(img.id)
              ? {
                  ...img,
                  uploadStatus: "uploading" as const,
                  uploadProgress: map.get(img.id) ?? 0,
                }
              : img,
          ),
        })),
      );
      setServiceItems((prev) =>
        prev.map((item) => ({
          ...item,
          attachments: item.attachments?.map((a) => {
            if (typeof a === "string" || a.file == null) return a;
            const slotId = a.id ?? `${item.id}-product-image`;
            if (!map.has(slotId)) return a;
            return {
              ...a,
              uploadStatus: "uploading" as const,
              uploadProgress: map.get(slotId) ?? 0,
            };
          }),
        })),
      );
    };

    if (fileSlots.length > 0) {
      applyMultipartProgress(0);
    }

    const onUploadProgress =
      fileSlots.length > 0 ? applyMultipartProgress : undefined;

    if (isEditMode && requestId) {
      updateRequestMutation.mutate(
        { requestId, payload, onUploadProgress },
        {
          onSuccess: () => {
            multipartFileSlotsRef.current = [];
            toast.success(
              formatMessage({ id: "addRequest.savedSuccessfully" }),
            );
            navigate("/requests");
          },
          onError: handleApiFieldErrors,
        },
      );
    } else {
      createRequestMutation.mutate(
        { payload, onUploadProgress },
        {
          onSuccess: () => {
            multipartFileSlotsRef.current = [];
            toast.success(
              formatMessage({ id: "addRequest.savedSuccessfully" }),
            );
            navigate("/requests");
          },
          onError: handleApiFieldErrors,
        },
      );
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
      setValue("property_id", String(result.propertyId));
      setSelectedPropertyText(result.propertyDisplayText ?? null);
    } else {
      clientService
        .getPropertyAddresses(result.clientId, { page: 1, limit: 10 })
        .then((res) => {
          const first = res?.data?.[0];
          if (first) {
            setValue("property_id", String(first.id));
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

  const handleAddPropertySave = async (formPayload: PropertyAddress) => {
    if (selectedClientIdNum == null) return;
    await addPropertyMutation.mutateAsync(
      { clientId: selectedClientIdNum, dto: formPayload },
      {
        onSuccess: () => {
          setIsAddPropertyModalOpen(false);
          queryClient
            .fetchQuery({
              queryKey: allPropertyAddressesQueryKey(
                selectedClientIdNum,
                undefined,
              ),
              queryFn: () =>
                clientService.getAllPropertyAddresses(
                  selectedClientIdNum,
                  undefined,
                ),
            })
            .then((fresh) => {
              const idNum = findAddressIdByTitle(
                fresh.addresses ?? [],
                formPayload.title,
              );
              let displayText: string | null =
                formPayload.short_address ||
                (formPayload.city && formPayload.province
                  ? `${formPayload.city}, ${formPayload.province}`
                  : "") ||
                formPayload.title ||
                null;
              if (idNum != null) {
                const match = fresh.addresses?.find((a) => a.id === idNum);
                if (match?.title) displayText = match.title;
                setValue("property_id", String(idNum), {
                  shouldDirty: true,
                  shouldTouch: true,
                });
                setSelectedPropertyText(displayText);
                clearErrors("property_id");
                setPropertySelectResetKey((k) => k + 1);
              }
            });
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

  const addRequestFormMainVisible =
    !isEditMode || (!isShowLoading && !!showData);

  const addRequestScrollRef = useBoundedScrollRootRef(
    addRequestFormMainVisible,
  );
  useMobileKeyboardFocusGuard({
    enabled: isMobile,
    rootRef: addRequestScrollRef,
  });

  if (isEditMode && isShowLoading) {
    return <FormPageSkeleton />;
  }

  if (isEditMode && !isShowLoading && !showData) {
    return (
      <div
        className="min-h-screen bg-[#EEEEEE] flex items-center justify-center"
        style={{ minHeight: "var(--app-viewport-height)" }}
      >
        <p className="text-sm text-[#6B7280]">
          {formatMessage({ id: "requests.details.notFound" })}
        </p>
      </div>
    );
  }

  return (
    <div
      className={`flex mb-5 h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-[#EEEEEE] ${isRTL ? "rtl" : "ltr"} ${isMobile ? "px-4" : "px-0"}`}
    >
      <div
        ref={addRequestScrollRef}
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
          titleKey={isEditMode ? "addRequest.editTitle" : undefined}
        />
        <div className="flex w-full flex-col items-center">
          <form
            className="flex w-full max-w-full flex-col items-center gap-5"
            onSubmit={handleSubmit(onSubmit)}
          >
          <RequestDetailsSection
            containerWidth={containerWidth}
            control={control}
            statusKey={showData?.status}
            errors={errors}
            clientId={clientId}
            propertyId={propertyId}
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
              clearErrors("property_id");
            }}
            onOpenAddPropertyModal={() => {
              setIsAddPropertyModalOpen(true);
              clearErrors("property_id");
            }}
            onViewClientProfile={(id) => {
              const url = new URL(`/clients/${id}`, window.location.origin);
              window.open(url.href, "_blank", "noopener,noreferrer");
            }}
            selectedClientIdNum={selectedClientIdNum ?? null}
            registeredAt={registeredAt}
            propertySelectResetKey={propertySelectResetKey}
            showClientPropertyLineSkeleton={showClientPropertyLineSkeleton}
          />

          <OverviewSection
            containerWidth={containerWidth}
            control={control}
            errors={errors}
            overviewFiles={overviewFiles}
            onOverviewFilesChange={(files) => {
              const prev = overviewFilesRef.current;
              if (isEditMode) {
                const nextIds = new Set(files.map((f) => f.id));
                const removedServer = prev.filter(
                  (f) => !nextIds.has(f.id) && f.file == null,
                );
                if (removedServer.length > 0) {
                  setOverviewDeletedAttachmentIds((d) => [
                    ...new Set([
                      ...d,
                      ...removedServer.map((f) => String(f.id)),
                    ]),
                  ]);
                }
              }
              setOverviewFiles(files);
              clearErrors("attachments");
            }}
            maxImages={MAX_IMAGES}
          />

          <OnSiteAssessmentSection
            containerWidth={containerWidth}
            control={control}
            errors={errors}
            setValue={setValue}
            clearErrors={clearErrors}
            trigger={trigger}
            getValues={getValues}
            scheduleFormSubmitted={isSubmitted}
            scheduleLater={scheduleLater}
            scheduleAnytime={scheduleAnytime}
            teamMembers={teamMembers ?? []}
            assignedTeamMemberIds={assignedTeamMemberIds}
            teamDropdownOpen={teamDropdownOpen}
            setTeamDropdownOpen={setTeamDropdownOpen}
            watch={watch}
          />

          <ProductServiceSection
            containerWidth={containerWidth}
            serviceItems={serviceItems}
            setServiceItems={setServiceItems}
            editingServiceItem={editingServiceItem}
            setEditingServiceItem={setEditingServiceItem}
            isAddServiceModalOpen={isAddServiceModalOpen}
            setIsAddServiceModalOpen={setIsAddServiceModalOpen}
            formatCurrency={formatCurrency}
            isSubmitting={isSaving}
            onBeforeOpenAddModal={() => {}}
            getServiceLineHeadline={getServiceLineHeadline}
            serviceItemErrors={productErrorsByItemId}
            onRemoveServiceItem={(item) => {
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
