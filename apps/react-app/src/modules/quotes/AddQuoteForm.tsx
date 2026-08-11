import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useIntl } from "react-intl";
import { HiOutlineEye } from "react-icons/hi2";
import { useForm, useWatch, type Path } from "react-hook-form";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { useMediaQuery } from "usehooks-ts";
import { toast } from "react-toastify";
import { useQueryClient } from "@tanstack/react-query";
import {
  boundedScrollRootClassName,
  scheduleScrollToFormError,
  useBoundedScrollRootRef,
} from "@/hooks/useBoundedScrollRoot";
import { useMobileKeyboardFocusGuard } from "@/hooks/useMobileKeyboardFocusGuard";
import { useLayout } from "@/contexts/LayoutContext";
import { FormPageSkeleton } from "@/components/FormPageSkeleton";
import type { UploadedFile } from "@/components/shared";
import { AddClientModal } from "@/modules/requests/components/AddClientModal";
import { AddPropertyModal } from "@/modules/clients/components/addProperty/AddProperty";
import type { PropertyAddress } from "@/modules/clients/types";
import NoteModal from "@/modules/requests/components/note/NoteModal";
import type {
  NoteFormData,
  NoteModalProps,
  RequestNote,
} from "@/modules/requests/components/note/NoteModal";
import { AddServiceProductModal } from "@/modules/requests/components/productService/AddServiceProductModal";
import { AddProductServiceModal } from "@/modules/settings/components/productsServices/AddProductServiceModal";
import type { ProductServiceSettingsPayload } from "@/modules/settings/components/productsServices/types";
import type {
  AddServiceProductCreateDraft,
  AddServiceProductSavePayload,
} from "@/modules/requests/components/types";
import {
  createdProductToLineItemPayload,
  lineDraftToSettingsProductPayload,
} from "@/modules/requests/components/productService/productFlowMappings";
import { applyProductLinePayload } from "@/modules/requests/components/productService/productLineSerialization";
import {
  getProductServiceItemFromMutationResponse,
  useCreateProductService as useCreateSettingsProductService,
  useGetProductServices,
  useGetProductsAndServicesSettings,
} from "@/services/product-service";
import {
  NotesSection,
  formatCurrency,
} from "@/modules/requests/components/addRequest";
import {
  useAddPropertyAddress,
  useGetAllClients,
  useGetAllPropertyAddresses,
  clientService,
} from "@/services/client-service";
import { useGetAllTeamMembers } from "@/services/team-service";
import {
  extractServiceRequestEditIds,
  formatServiceRequestClientDisplayName,
  useServiceRequestShow,
} from "@/services/request-service";
import type { ServiceRequestViewApi } from "@/services/types";
import {
  getBackendErrorMessage,
  getBackendValidationErrors,
  setFormErrorsFromBackendDetailed,
} from "@/utils/form-errors";
import { propertyAddressToSelectOption } from "@/utils/propertyAddressSelect";
import { useGetCustomFieldsByModule } from "@/services/custom-fields-services";
import {
  applyCustomFieldFormValues,
  buildCustomFieldRenderDefinitions,
  buildInitialCustomFieldFormValues,
} from "@/modules/customFields/form/customFieldFormValues";
import {
  fetchNextQuoteNumber,
  resolveQuoteIdAfterSave,
  useCreateQuoteMutation,
  useQuoteShow,
  useQuoteTemplate,
  useUpdateQuoteMutation,
} from "@/services/quote-service";
import {
  buildCreateQuotePayload,
  computeQuoteProductsSubtotal,
  validateQuoteProducts,
} from "@/modules/quotes/quote-create-payload";
import { buildQuoteFormData } from "@/modules/quotes/quote-form-data";
import { buildQuoteEditHydrateState, hasQuoteShowRecord, readQuoteShowRecordId, collectPersistedUploadedFileIds } from "@/modules/quotes/quote-edit-hydrate";
import {
  QUOTE_FORM_DEFAULT_VALUES,
  type AddQuoteFormData,
} from "@/modules/quotes/components/addQuote/constants";
import { parseAddQuoteNavigationPrefill, resolveQuoteTemplateId, resolveSourceQuoteId, resolveSimilarQuoteNavigationPrefill } from "@/modules/quotes/components/addQuote/navigationPrefill";
import { buildQuoteCreateHydrateFromTemplate } from "@/modules/quotes/quote-template-create-hydrate";
import { buildQuoteSimilarCreateHydrateState } from "@/modules/quotes/quote-similar-create-hydrate";
import { QuoteFormHeader } from "@/modules/quotes/components/addQuote/QuoteFormHeader";
import { QuoteDetailsSection } from "@/modules/quotes/components/addQuote/QuoteDetailsSection";
import { IntroductionSection } from "@/modules/quotes/components/addQuote/IntroductionSection";
import { QuoteClientDetailsSection } from "@/modules/quotes/components/addQuote/QuoteClientDetailsSection";
import { QuoteAttachmentsSection } from "@/modules/quotes/components/addQuote/QuoteAttachmentsSection";
import { QuoteFormFinancialSummaryCard } from "@/modules/quotes/components/addQuote/QuoteFormFinancialSummaryCard";
import { QuoteProductServiceSection } from "@/modules/quotes/components/addQuote/QuoteProductServiceSection";
import { QuoteClientViewModal } from "@/modules/quotes/components/QuoteClientViewModal";
import {
  DEFAULT_QUOTE_CLIENT_VIEW_VISIBILITY,
  parseQuoteClientViewVisibilityFromRaw,
  type QuoteClientViewVisibility,
} from "@/modules/quotes/quoteClientViewVisibility";
import { QuoteExtraFieldsSection } from "@/modules/quotes/components/QuoteExtraFieldsSection";
import { mapRequestProductsToQuoteServiceItems } from "@/modules/quotes/components/addQuote/quoteRequestPrefill";
import type {
  QuoteProductServiceItem,
  QuoteSaveMenuAction,
} from "@/modules/quotes/components/addQuote/types";
import { AddTextOnlyLineModal } from "@/modules/quotes/components/addQuote/AddTextOnlyLineModal";
import type { DepositPaymentConfig } from "@/modules/quotes/deposit-payment-schedule/types";
import { getEnumsData } from "@/store/enums.slice";
import { useGetTaxCatalog } from "@/services/settings-service";
import {
  computeInvoiceFinancialSummary,
  getTaxRatePercentForInvoiceCatalog,
  resolveDefaultTaxIdFromCatalog,
} from "@/modules/invoices/invoice-financial-summary";
import type { InvoiceSelectSnapshot } from "@/modules/invoices/invoice-show-snapshots";
import { validateDepositConfig } from "@/modules/quotes/deposit-payment-schedule/validation";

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
  return tryNum(o.id);
}

/** Maps backend API field keys (dot/bracket notation) to flat quote form paths. */
function resolveQuoteApiFieldPath(
  apiKey: string,
): Path<AddQuoteFormData> | undefined {
  const normalized = apiKey.replace(/\[(\w+)\]/g, ".$1");
  if (normalized === "introduction.title") return "introduction_title";
  if (normalized === "introduction.description")
    return "introduction_description";
  if (normalized === "discount_type") return "discount_type";
  if (normalized === "discount_value" || normalized === "discount_amount") {
    return "discount_amount";
  }
  if (
    normalized === "tax_amount" ||
    normalized === "tax_rate_id" ||
    normalized === "tax_details.id"
  ) {
    return "tax_amount";
  }
  if (
    normalized === "address_id" ||
    normalized === "address_ids" ||
    /^address_ids\.\d+$/.test(normalized)
  ) {
    return "property_id";
  }
  return undefined;
}

/** True for line-item / note errors handled outside the flat form. */
function isQuoteLineOrNoteErrorKey(apiKey: string): boolean {
  return /^products\.\d+\./.test(apiKey) || /^notes\.\d+\./.test(apiKey);
}

function parseExistingServerEntityId(id: string): number | undefined {
  if (!/^\d+$/.test(id)) return undefined;
  const n = Number(id);
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

function isPersistedServerUploadedFile(file: UploadedFile): boolean {
  if (parseExistingServerEntityId(file.id) != null) return true;
  return file.file == null && Boolean(String(file.url ?? "").trim());
}

function collectRemovedServerFileIds(
  prev: UploadedFile[],
  next: UploadedFile[],
): number[] {
  const nextIds = new Set(next.map((file) => file.id));
  return prev
    .filter((file) => !nextIds.has(file.id))
    .map((file) => parseExistingServerEntityId(file.id))
    .filter((id): id is number => id != null);
}

/** `keep_introduction_image` — true when the template intro image is still kept (not removed/replaced). */
function resolveKeepTemplateIntroductionImage(files: UploadedFile[]): boolean {
  if (files.some((file) => file.file != null)) return false;
  return files.some(
    (file) =>
      file.file == null &&
      (isPersistedServerUploadedFile(file) ||
        Boolean(String(file.url ?? "").trim())),
  );
}

export function AddQuoteForm() {
  const { formatMessage, locale } = useIntl();
  const navigate = useNavigate();
  const location = useLocation();
  const { quoteId } = useParams<{ quoteId?: string }>();
  const isEditMode = Boolean(quoteId) && /\/edit\/?$/.test(location.pathname);
  const numericQuoteId =
    quoteId != null && quoteId !== "" ? Number(quoteId) : NaN;
  const editQuoteId =
    isEditMode && Number.isFinite(numericQuoteId) && numericQuoteId > 0
      ? numericQuoteId
      : undefined;
  const [searchParams] = useSearchParams();
  const requestIdFromQuery = searchParams.get("request_id")?.trim() ?? "";
  const clientIdFromQuery = searchParams.get("client_id")?.trim() ?? "";
  const propertyIdFromQuery = searchParams.get("property_id")?.trim() ?? "";
  const quoteTemplateId = resolveQuoteTemplateId(searchParams, location.state);
  const sourceQuoteId = resolveSourceQuoteId(searchParams);
  const hasQuoteTemplate =
    !isEditMode && quoteTemplateId != null && quoteTemplateId > 0;
  const hasSourceQuote =
    !isEditMode && sourceQuoteId != null && sourceQuoteId > 0;
  const createNavigationPrefillRef = useRef<
    ReturnType<typeof parseAddQuoteNavigationPrefill> | null | undefined
  >(undefined);
  if (createNavigationPrefillRef.current === undefined) {
    createNavigationPrefillRef.current =
      requestIdFromQuery !== "" || hasQuoteTemplate || hasSourceQuote
        ? null
        : parseAddQuoteNavigationPrefill(location.state, searchParams);
  }
  const createNavigationPrefill = createNavigationPrefillRef.current ?? null;
  const similarNavigationPrefillRef = useRef<
    ReturnType<typeof resolveSimilarQuoteNavigationPrefill> | null | undefined
  >(undefined);
  if (similarNavigationPrefillRef.current === undefined) {
    similarNavigationPrefillRef.current = hasSourceQuote
      ? resolveSimilarQuoteNavigationPrefill(location.state)
      : null;
  }
  const similarNavigationPrefill = similarNavigationPrefillRef.current ?? null;
  const requestPrefillId =
    requestIdFromQuery !== "" && !hasQuoteTemplate && !hasSourceQuote
      ? requestIdFromQuery
      : undefined;
  const quoteShowFetchId =
    editQuoteId ?? (hasSourceQuote ? sourceQuoteId ?? undefined : undefined);

  const isRTL = locale === "ar";
  const isMobile = useMediaQuery("(max-width: 1000px)");
  const containerWidth = isMobile ? "w-full" : "w-[960px] max-w-[960px]";

  const { data: productCatalog = [] } = useGetProductServices(undefined, {
    useCatalogEndpoint: true,
  });
  const { data: taxCatalog = { rates: [], groups: [] } } = useGetTaxCatalog();
  const { data: productsServicesSettings } = useGetProductsAndServicesSettings();
  const showCosts = productsServicesSettings?.show_costs ?? true;
  const { data: usersResponse } = useGetAllTeamMembers();
  const { data: clientsResponse } = useGetAllClients();
  const { data: requestPrefillData, isLoading: isRequestPrefillLoading } =
    useServiceRequestShow(isEditMode ? undefined : requestPrefillId);
  const {
    data: quoteShowBundle,
    isPending: isQuoteEditPending,
    isFetching: isQuoteEditFetching,
    isError: isQuoteEditError,
  } = useQuoteShow(quoteShowFetchId);
  const isQuoteEditLoading =
    isQuoteEditPending || (isQuoteEditFetching && !quoteShowBundle?.raw);
  const {
    data: quoteTemplate,
    isLoading: isQuoteTemplateLoading,
    isError: isQuoteTemplateError,
  } = useQuoteTemplate(hasQuoteTemplate ? quoteTemplateId : undefined);
  const { data: quoteCustomFieldsResponse = [] } =
    useGetCustomFieldsByModule("quote");
  const quoteCustomFieldDefinitions = useMemo(
    () => buildCustomFieldRenderDefinitions(quoteCustomFieldsResponse),
    [quoteCustomFieldsResponse],
  );
  const editCustomFieldsRaw = quoteShowBundle?.raw?.custom_fields;
  const initialQuoteCustomFields = useMemo(
    () =>
      buildInitialCustomFieldFormValues(
        quoteCustomFieldDefinitions,
        isEditMode ? editCustomFieldsRaw : undefined,
      ),
    [quoteCustomFieldDefinitions, isEditMode, editCustomFieldsRaw],
  );
  const createQuoteMutation = useCreateQuoteMutation();
  const updateQuoteMutation = useUpdateQuoteMutation();
  const queryClient = useQueryClient();

  const catalogById = useMemo(
    () => new Map(productCatalog.map((p) => [p.id, p])),
    [productCatalog],
  );

  const salespersonOptions = useMemo(
    () =>
      (usersResponse ?? []).map((u: { id: number; name?: string; email?: string }) => ({
        value: String(u.id),
        text: u.name?.trim() || u.email || String(u.id),
      })),
    [usersResponse],
  );

  const [isAddClientModalOpen, setIsAddClientModalOpen] = useState(false);
  const [isAddPropertyModalOpen, setIsAddPropertyModalOpen] = useState(false);
  const [clientSettingsMenuOpen, setClientSettingsMenuOpen] = useState(false);
  const [forceShowClientPropertySelects, setForceShowClientPropertySelects] =
    useState(false);
  const [selectedClientName, setSelectedClientName] = useState<string | null>(
    () =>
      similarNavigationPrefill?.clientName?.trim() ??
      createNavigationPrefill?.clientName?.trim() ??
      null,
  );
  const [selectedPropertyText, setSelectedPropertyText] = useState<
    string | null
  >(
    () =>
      similarNavigationPrefill?.propertyDisplayText?.trim() ??
      createNavigationPrefill?.propertyDisplayText?.trim() ??
      null,
  );
  const [propertySelectResetKey, setPropertySelectResetKey] = useState(0);
  const propertySelectSyncedRef = useRef(false);
  const requestPrefillHydratedRef = useRef<string | null>(null);
  const editHydratedRef = useRef(false);
  const [editHydrateReady, setEditHydrateReady] = useState(false);
  const [similarHydrateReady, setSimilarHydrateReady] = useState(
    () => !hasSourceQuote,
  );
  const lastEditHydrationKeyRef = useRef<string | null>(null);
  const templateHydratedRef = useRef(false);
  const quoteTemplateIdRef = useRef<number | null>(
    hasQuoteTemplate ? quoteTemplateId : null,
  );
  const templateSourceIdRef = useRef<number | null>(
    hasQuoteTemplate ? quoteTemplateId : null,
  );
  quoteTemplateIdRef.current = hasQuoteTemplate ? quoteTemplateId : null;
  const isCreateFromTemplateRef = useRef(hasQuoteTemplate);
  isCreateFromTemplateRef.current = hasQuoteTemplate || isCreateFromTemplateRef.current;
  const similarHydratedRef = useRef(false);
  const lastSimilarSourceKeyRef = useRef<string | null>(null);
  const similarSourceIdRef = useRef<number | null>(
    hasSourceQuote ? sourceQuoteId : null,
  );
  const isCreateFromSimilarRef = useRef(hasSourceQuote);
  isCreateFromSimilarRef.current =
    hasSourceQuote || isCreateFromSimilarRef.current;
  similarSourceIdRef.current = hasSourceQuote ? sourceQuoteId : similarSourceIdRef.current;
  const customFieldsHydrationKeyRef = useRef<string | null>(null);
  const nextQuoteNumberInFlightRef = useRef(false);
  const nextQuoteNumberRequestedRef = useRef(false);
  const [deletedProductLineIds, setDeletedProductLineIds] = useState<number[]>(
    [],
  );
  const [deletedImageIds, setDeletedImageIds] = useState<number[]>([]);
  const [deletedAttachmentIds, setDeletedAttachmentIds] = useState<number[]>(
    [],
  );
  const [removeIntroductionImage, setRemoveIntroductionImage] = useState(false);

  const [showIntroduction, setShowIntroduction] = useState(false);
  const [introductionImage, setIntroductionImage] = useState<UploadedFile[]>(
    [],
  );
  const [attachmentFiles, setAttachmentFiles] = useState<UploadedFile[]>([]);
  const [imageFiles, setImageFiles] = useState<UploadedFile[]>([]);
  const [attachmentsExpanded, setAttachmentsExpanded] = useState(false);
  const [imagesExpanded, setImagesExpanded] = useState(false);

  const [serviceItems, setServiceItems] = useState<QuoteProductServiceItem[]>(
    () =>
      (createNavigationPrefill?.lineItemsPrefill ?? []).map((li, i) => ({
        id: `prefill-${i}-${Date.now()}`,
        productId: li.catalogId ? Number(li.catalogId) || undefined : undefined,
        title: li.title,
        description: li.description ?? "",
        qty: 1,
        unitPrice: li.unitPrice ?? 0,
      })),
  );
  const [productSectionError, setProductSectionError] = useState<string | null>(
    null,
  );
  const [clientViewOpen, setClientViewOpen] = useState(false);
  const [clientView, setClientView] = useState<QuoteClientViewVisibility>(
    () => ({ ...DEFAULT_QUOTE_CLIENT_VIEW_VISIBILITY }),
  );
  const [isTaxSectionOpen, setIsTaxSectionOpen] = useState(false);
  const [staleTaxSnapshot, setStaleTaxSnapshot] =
    useState<InvoiceSelectSnapshot | null>(null);
  const [depositPaymentConfig, setDepositPaymentConfig] =
    useState<DepositPaymentConfig | null>(null);
  const [depositPaymentCleared, setDepositPaymentCleared] = useState(false);
  const handleDepositPaymentConfigChange = useCallback(
    (config: DepositPaymentConfig | null) => {
      setDepositPaymentConfig(config);
      setDepositPaymentCleared(config == null);
    },
    [],
  );
  const [isAddServiceModalOpen, setIsAddServiceModalOpen] = useState(false);
  const [editingServiceItem, setEditingServiceItem] =
    useState<QuoteProductServiceItem | null>(null);
  const [isTextOnlyModalOpen, setIsTextOnlyModalOpen] = useState(false);
  const [editingTextOnlyItem, setEditingTextOnlyItem] =
    useState<QuoteProductServiceItem | null>(null);
  const [pendingCreatedProductFlow, setPendingCreatedProductFlow] = useState<{
    draft: AddServiceProductCreateDraft;
    editingItem: QuoteProductServiceItem | null;
  } | null>(null);
  const [isCreateCatalogProductModalOpen, setIsCreateCatalogProductModalOpen] =
    useState(false);
  const [createCatalogProductApiErrors, setCreateCatalogProductApiErrors] =
    useState<Record<string, string[]> | null>(null);
  const createCatalogProductPayloadRef =
    useRef<ProductServiceSettingsPayload | null>(null);

  const [notes, setNotes] = useState<RequestNote[]>([]);
  const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
  const [editNote, setEditNote] = useState<NoteModalProps["editNote"]>(null);

  const {
    control,
    handleSubmit,
    reset,
    setValue,
    getValues,
    setError,
    clearErrors,
    watch,
    formState: { errors },
  } = useForm<AddQuoteFormData>({
    mode: "onSubmit",
    reValidateMode: "onChange",
    defaultValues: {
      ...QUOTE_FORM_DEFAULT_VALUES,
      name: createNavigationPrefill?.titlePrefill ?? "",
      client_id:
        similarNavigationPrefill?.clientId ??
        (createNavigationPrefill?.clientId
          ? String(createNavigationPrefill.clientId)
          : ""),
      property_id:
        similarNavigationPrefill?.propertyId ??
        (createNavigationPrefill?.propertyId != null
          ? String(createNavigationPrefill.propertyId)
          : ""),
    },
  });

  const clientId = watch("client_id") ?? "";
  const propertyId = watch("property_id") ?? "";
  const selectedClientIdNum = /^\d+$/.test(clientId) ? Number(clientId) : null;

  const { data: propertyPages } = useGetAllPropertyAddresses(
    selectedClientIdNum,
  );

  const clientOptions = useMemo(
    () =>
      (clientsResponse?.clients ?? []).map((c) => ({
        value: String(c.id),
        text:
          formatServiceRequestClientDisplayName(c) ||
          [c.first_name, c.last_name].filter(Boolean).join(" ").trim() ||
          c.company_name ||
          String(c.id),
      })),
    [clientsResponse?.clients],
  );

  const propertyOptions = useMemo(
    () =>
      (propertyPages?.addresses ?? []).map((addr) =>
        propertyAddressToSelectOption(addr),
      ),
    [propertyPages?.addresses],
  );

  const getServiceLineHeadline = useCallback(
    (item: QuoteProductServiceItem) =>
      item.title?.trim() ||
      item.name?.trim() ||
      (item.productId != null
        ? catalogById.get(item.productId)?.name?.trim()
        : undefined) ||
      "",
    [catalogById],
  );

  const addPropertyMutation = useAddPropertyAddress();

  const customFieldsHydrationKey = useMemo(() => {
    const ids = quoteCustomFieldDefinitions.map((field) => field.id).join(",");
    if (!isEditMode || !Number.isFinite(numericQuoteId)) {
      return `create:${ids}`;
    }
    return `edit:${numericQuoteId}:${ids}`;
  }, [isEditMode, numericQuoteId, quoteCustomFieldDefinitions]);

  const hydrateCustomFieldValues = useCallback(
    (values: typeof initialQuoteCustomFields) => {
      applyCustomFieldFormValues(
        setValue,
        "custom_fields",
        quoteCustomFieldDefinitions,
        values,
      );
    },
    [quoteCustomFieldDefinitions, setValue],
  );

  const scrollRootRef = useBoundedScrollRootRef(true);
  useMobileKeyboardFocusGuard({
    enabled: isMobile,
    rootRef: scrollRootRef,
  });
  const { setHideSidebar } = useLayout();
  useLayoutEffect(() => {
    setHideSidebar(true);
    return () => setHideSidebar(false);
  }, [setHideSidebar]);

  useEffect(() => {
    if (!clientId) {
      setValue("property_id", "");
      setSelectedPropertyText(null);
    }
  }, [clientId, setValue]);

  useEffect(() => {
    editHydratedRef.current = false;
    setEditHydrateReady(false);
    lastEditHydrationKeyRef.current = null;
    templateHydratedRef.current = false;
    const similarSourceKey = hasSourceQuote ? String(sourceQuoteId) : null;
    if (lastSimilarSourceKeyRef.current !== similarSourceKey) {
      similarHydratedRef.current = false;
      lastSimilarSourceKeyRef.current = similarSourceKey;
      propertySelectSyncedRef.current = false;
      setSimilarHydrateReady(!hasSourceQuote);
    }
    isCreateFromTemplateRef.current = hasQuoteTemplate;
    isCreateFromSimilarRef.current = hasSourceQuote;
    if (!hasQuoteTemplate) {
      templateSourceIdRef.current = null;
    }
    if (!hasSourceQuote) {
      similarSourceIdRef.current = null;
    }
    customFieldsHydrationKeyRef.current = null;
    setDeletedProductLineIds([]);
    setDeletedImageIds([]);
    setDeletedAttachmentIds([]);
    setRemoveIntroductionImage(false);
    setIsTaxSectionOpen(false);
    setStaleTaxSnapshot(null);
    setDepositPaymentConfig(null);
    setDepositPaymentCleared(false);
    setNotes([]);
    if (!isEditMode && !hasQuoteTemplate && !hasSourceQuote) {
      reset({
        ...QUOTE_FORM_DEFAULT_VALUES,
        name: createNavigationPrefill?.titlePrefill ?? "",
        client_id: createNavigationPrefill?.clientId
          ? String(createNavigationPrefill.clientId)
          : "",
        property_id:
          createNavigationPrefill?.propertyId != null
            ? String(createNavigationPrefill.propertyId)
            : "",
      });
    }
  }, [quoteId, isEditMode, createNavigationPrefill, hasQuoteTemplate, hasSourceQuote, sourceQuoteId]);

  useEffect(() => {
    nextQuoteNumberRequestedRef.current = false;
  }, [isEditMode, quoteId]);

  const loadNextQuoteNumber = useCallback(
    async ({
      force = false,
      showErrorToast = false,
    }: {
      force?: boolean;
      showErrorToast?: boolean;
    } = {}) => {
      if (nextQuoteNumberInFlightRef.current) return;

      const currentNumber = getValues("quote_number").trim();
      if (!force && currentNumber !== "") {
        nextQuoteNumberRequestedRef.current = true;
        return;
      }

      nextQuoteNumberInFlightRef.current = true;
      try {
        const next = await fetchNextQuoteNumber();
        const latestNumber = getValues("quote_number").trim();
        if (force || latestNumber === "") {
          setValue("quote_number", next, {
            shouldDirty: force,
            shouldTouch: force,
          });
          clearErrors("quote_number");
        }
        nextQuoteNumberRequestedRef.current = true;
      } catch {
        if (showErrorToast) {
          toast.error(
            formatMessage({ id: "quotes.form.fetchNextNumberFailed" }),
          );
        }
      } finally {
        nextQuoteNumberInFlightRef.current = false;
      }
    },
    [clearErrors, formatMessage, getValues, setValue],
  );

  useEffect(() => {
    if (isEditMode || nextQuoteNumberRequestedRef.current) return;
    if (hasQuoteTemplate && !templateHydratedRef.current) return;
    if (hasSourceQuote && !similarHydratedRef.current) return;
    if (getValues("quote_number").trim() !== "") {
      nextQuoteNumberRequestedRef.current = true;
      return;
    }
    void loadNextQuoteNumber();
  }, [getValues, hasQuoteTemplate, hasSourceQuote, isEditMode, loadNextQuoteNumber]);

  useEffect(() => {
    if (!hasQuoteTemplate || !quoteTemplate?.raw || templateHydratedRef.current) {
      return;
    }

    const hydrated = buildQuoteCreateHydrateFromTemplate(quoteTemplate.raw);
    reset({
      ...hydrated.formValues,
      custom_fields: initialQuoteCustomFields,
    });
    setShowIntroduction(hydrated.showIntroduction);
    setIntroductionImage(hydrated.introductionImage);
    setAttachmentFiles(hydrated.attachmentFiles);
    setImageFiles(hydrated.imageFiles);
    setAttachmentsExpanded(hydrated.attachmentsExpanded);
    setImagesExpanded(hydrated.imagesExpanded);
    setIsTaxSectionOpen(false);
    setStaleTaxSnapshot(null);
    setServiceItems(hydrated.serviceItems);
    setNotes([]);
    setSelectedClientName(null);
    setSelectedPropertyText(null);
    setForceShowClientPropertySelects(false);
    setRemoveIntroductionImage(false);
    if (clientIdFromQuery && /^\d+$/.test(clientIdFromQuery)) {
      setValue("client_id", clientIdFromQuery);
    }
    if (propertyIdFromQuery && /^\d+$/.test(propertyIdFromQuery)) {
      setValue("property_id", propertyIdFromQuery);
    }
    templateSourceIdRef.current =
      quoteTemplateId ?? templateSourceIdRef.current ?? quoteTemplate.id;
    isCreateFromTemplateRef.current = true;
    hydrateCustomFieldValues(initialQuoteCustomFields);
    customFieldsHydrationKeyRef.current = customFieldsHydrationKey;
    templateHydratedRef.current = true;
    nextQuoteNumberRequestedRef.current = false;
    void loadNextQuoteNumber();
  }, [
    clientIdFromQuery,
    customFieldsHydrationKey,
    hasQuoteTemplate,
    hydrateCustomFieldValues,
    initialQuoteCustomFields,
    loadNextQuoteNumber,
    propertyIdFromQuery,
    quoteTemplate?.raw,
    reset,
    setValue,
  ]);

  useEffect(() => {
    if (
      !hasSourceQuote ||
      !hasQuoteShowRecord(quoteShowBundle?.raw) ||
      similarHydratedRef.current
    ) {
      return;
    }

    const raw = quoteShowBundle!.raw;
    const hydrated = buildQuoteSimilarCreateHydrateState(
      raw,
      quoteCustomFieldDefinitions,
    );
    const navPrefill = similarNavigationPrefillRef.current;
    const resolvedClientId =
      hydrated.formValues.client_id || navPrefill?.clientId || "";
    const resolvedPropertyId =
      hydrated.formValues.property_id || navPrefill?.propertyId || "";
    reset({
      ...hydrated.formValues,
      client_id: resolvedClientId,
      property_id: resolvedPropertyId,
    });
    setShowIntroduction(hydrated.showIntroduction);
    setIntroductionImage(hydrated.introductionImage);
    setAttachmentFiles(hydrated.attachmentFiles);
    setImageFiles(hydrated.imageFiles);
    setAttachmentsExpanded(hydrated.attachmentsExpanded);
    setImagesExpanded(hydrated.imagesExpanded);
    setIsTaxSectionOpen(hydrated.isTaxSectionOpen);
    setStaleTaxSnapshot(hydrated.staleTaxSnapshot);
    setServiceItems(hydrated.serviceItems);
    setDepositPaymentConfig(hydrated.depositPaymentConfig);
    setDepositPaymentCleared(false);
    setNotes([]);
    setSelectedClientName(
      hydrated.selectedClientName ?? navPrefill?.clientName ?? null,
    );
    setSelectedPropertyText(
      hydrated.selectedPropertyText ?? navPrefill?.propertyDisplayText ?? null,
    );
    setForceShowClientPropertySelects(false);
    setRemoveIntroductionImage(false);
    hydrateCustomFieldValues(hydrated.formValues.custom_fields);
    customFieldsHydrationKeyRef.current = customFieldsHydrationKey;
    similarSourceIdRef.current = sourceQuoteId ?? readQuoteShowRecordId(raw);
    isCreateFromSimilarRef.current = true;
    similarHydratedRef.current = true;
    propertySelectSyncedRef.current = false;
    setPropertySelectResetKey((key) => key + 1);
    setSimilarHydrateReady(true);
    nextQuoteNumberRequestedRef.current = false;
    void loadNextQuoteNumber();
  }, [
    customFieldsHydrationKey,
    hasSourceQuote,
    hydrateCustomFieldValues,
    loadNextQuoteNumber,
    quoteCustomFieldDefinitions,
    quoteShowBundle?.raw,
    reset,
    sourceQuoteId,
  ]);

  useEffect(() => {
    if (!isEditMode || !hasQuoteShowRecord(quoteShowBundle?.raw)) {
      return;
    }

    const raw = quoteShowBundle!.raw;
    const cfKey = quoteCustomFieldDefinitions.map((field) => field.id).join(",");
    const hydrationKey = `${readQuoteShowRecordId(raw)}:${cfKey}`;
    if (lastEditHydrationKeyRef.current === hydrationKey) {
      return;
    }

    const hydrated = buildQuoteEditHydrateState(raw);
    const customFields = buildInitialCustomFieldFormValues(
      quoteCustomFieldDefinitions,
      raw.custom_fields,
    );
    reset({
      ...hydrated.formValues,
      custom_fields: customFields,
    });
    setShowIntroduction(hydrated.showIntroduction);
    setIntroductionImage(hydrated.introductionImage);
    setAttachmentFiles(hydrated.attachmentFiles);
    setImageFiles(hydrated.imageFiles);
    setAttachmentsExpanded(hydrated.attachmentsExpanded);
    setImagesExpanded(hydrated.imagesExpanded);
    setIsTaxSectionOpen(hydrated.isTaxSectionOpen);
    setStaleTaxSnapshot(hydrated.staleTaxSnapshot);
    setServiceItems(hydrated.serviceItems);
    setDepositPaymentConfig(hydrated.depositPaymentConfig);
    setDepositPaymentCleared(false);
    setNotes(hydrated.notes);
    setSelectedClientName(hydrated.selectedClientName);
    setSelectedPropertyText(hydrated.selectedPropertyText);
    setForceShowClientPropertySelects(false);
    setRemoveIntroductionImage(false);
    hydrateCustomFieldValues(customFields);
    customFieldsHydrationKeyRef.current = customFieldsHydrationKey;
    editHydratedRef.current = true;
    lastEditHydrationKeyRef.current = hydrationKey;
    const parsedClientView = parseQuoteClientViewVisibilityFromRaw(raw.client_view);
    if (parsedClientView) setClientView(parsedClientView);
    setEditHydrateReady(true);
  }, [
    customFieldsHydrationKey,
    hydrateCustomFieldValues,
    isEditMode,
    quoteCustomFieldDefinitions,
    quoteShowBundle?.raw,
    reset,
  ]);

  useEffect(() => {
    if (quoteCustomFieldDefinitions.length === 0) {
      setValue("custom_fields", {});
      customFieldsHydrationKeyRef.current = "empty";
      return;
    }
    if (customFieldsHydrationKeyRef.current === customFieldsHydrationKey) {
      return;
    }
    if (isEditMode && !editHydratedRef.current) {
      return;
    }
    if (hasQuoteTemplate && !templateHydratedRef.current) {
      return;
    }
    if (hasSourceQuote && !similarHydratedRef.current) {
      return;
    }
    hydrateCustomFieldValues(initialQuoteCustomFields);
    customFieldsHydrationKeyRef.current = customFieldsHydrationKey;
  }, [
    customFieldsHydrationKey,
    hasQuoteTemplate,
    hasSourceQuote,
    hydrateCustomFieldValues,
    initialQuoteCustomFields,
    isEditMode,
    quoteCustomFieldDefinitions.length,
    setValue,
  ]);

  useEffect(() => {
    if (isEditMode || requestPrefillId) return;
    const navClientId = createNavigationPrefill?.clientId
      ? String(createNavigationPrefill.clientId)
      : clientIdFromQuery;
    if (!navClientId || !/^\d+$/.test(navClientId)) return;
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
  }, [
    clientId,
    clientsResponse?.clients,
    createNavigationPrefill?.clientId,
    clientIdFromQuery,
    requestPrefillId,
    selectedClientName,
  ]);

  useEffect(() => {
    if (
      isEditMode ||
      (!createNavigationPrefill?.clientId &&
        !clientIdFromQuery &&
        !hasSourceQuote &&
        !requestPrefillId)
    ) {
      return;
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
    clientId,
    clientIdFromQuery,
    createNavigationPrefill?.clientId,
    hasSourceQuote,
    isEditMode,
    propertyId,
    propertyPages?.addresses,
    requestPrefillId,
    selectedPropertyText,
  ]);

  useEffect(() => {
    if (!propertyId || !/^\d+$/.test(propertyId)) return;

    if (selectedPropertyText && !propertySelectSyncedRef.current) {
      propertySelectSyncedRef.current = true;
      setPropertySelectResetKey((k) => k + 1);
      return;
    }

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
  }, [propertyId, propertyOptions, selectedPropertyText]);

  useEffect(() => {
    if (clientId && propertyId && forceShowClientPropertySelects) {
      setForceShowClientPropertySelects(false);
    }
  }, [clientId, propertyId, forceShowClientPropertySelects]);

  useEffect(() => {
    if (isEditMode || !requestPrefillId) {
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
      "property_id",
      resolvedAddressId != null ? String(resolvedAddressId) : "",
    );
    setServiceItems(
      mapRequestProductsToQuoteServiceItems(
        requestData.products,
        requestPrefillId,
      ),
    );
    setSelectedClientName(
      formatServiceRequestClientDisplayName(requestData.client) || null,
    );
    setSelectedPropertyText(propertyText);
    setForceShowClientPropertySelects(false);
    requestPrefillHydratedRef.current = requestPrefillId;
  }, [isEditMode, requestPrefillId, requestPrefillData, setValue]);

  const handleRemoveServiceItem = useCallback((item: QuoteProductServiceItem) => {
    const existingLineId = parseExistingServerEntityId(item.id);
    if (isEditMode && existingLineId != null) {
      setDeletedProductLineIds((prev) =>
        prev.includes(existingLineId) ? prev : [...prev, existingLineId],
      );
    }
    setServiceItems((prev) => prev.filter((row) => row.id !== item.id));
  }, [isEditMode]);

  const handleIntroductionImageChange = useCallback(
    (nextFiles: UploadedFile[]) => {
      setIntroductionImage((prev) => {
        const removedPersisted = prev.some(
          (file) =>
            isPersistedServerUploadedFile(file) &&
            !nextFiles.some((next) => next.id === file.id),
        );
        if (isEditMode && removedPersisted) {
          setRemoveIntroductionImage(true);
        }
        if (nextFiles.some((file) => file.file)) {
          setRemoveIntroductionImage(false);
        }
        return nextFiles;
      });
    },
    [isEditMode],
  );

  const handleAttachmentFilesChange = useCallback(
    (nextFiles: UploadedFile[]) => {
      setAttachmentFiles((prev) => {
        const removed = collectRemovedServerFileIds(prev, nextFiles);
        if (removed.length > 0) {
          setDeletedAttachmentIds((ids) => [...new Set([...ids, ...removed])]);
        }
        return nextFiles;
      });
    },
    [],
  );

  const handleImageFilesChange = useCallback((nextFiles: UploadedFile[]) => {
    setImageFiles((prev) => {
      const removed = collectRemovedServerFileIds(prev, nextFiles);
      if (removed.length > 0) {
        setDeletedImageIds((ids) => [...new Set([...ids, ...removed])]);
      }
      return nextFiles;
    });
  }, []);

  const applyServiceItemPayload = useCallback(
    (
      payload: AddServiceProductSavePayload,
      editingItem: QuoteProductServiceItem | null,
    ) => {
      const mapLine = (prev: QuoteProductServiceItem | null) => {
        const base = applyProductLinePayload(prev, payload);
        return {
          ...base,
          is_optional: prev?.is_optional === true ? true : undefined,
          is_selected:
            prev?.is_optional === true ? prev.is_selected === true : true,
        } satisfies QuoteProductServiceItem;
      };

      if (editingItem) {
        setServiceItems((prev) =>
          prev.map((row) =>
            row.id === editingItem.id ? mapLine(row) : row,
          ),
        );
      } else {
        setServiceItems((prev) => [...prev, mapLine(null)]);
      }
      setProductSectionError(null);
    },
    [],
  );

  const applyTextOnlyLine = useCallback(
    (text: string, editingItem: QuoteProductServiceItem | null) => {
      const now = Date.now();
      if (editingItem) {
        setServiceItems((prev) =>
          prev.map((row) =>
            row.id === editingItem.id
              ? { ...row, title: text, name: text }
              : row,
          ),
        );
      } else {
        setServiceItems((prev) => [
          ...prev,
          {
            id: `text-${now}`,
            title: text,
            name: text,
            description: "",
            qty: 0,
            unitPrice: 0,
            unitCost: 0,
            markupPercent: 0,
            is_text: true,
            is_selected: true,
          } satisfies QuoteProductServiceItem,
        ]);
      }
      setProductSectionError(null);
    },
    [],
  );

  const handleOpenTextOnlyModal = useCallback(() => {
    setEditingTextOnlyItem(null);
    setIsTextOnlyModalOpen(true);
  }, []);

  const handleEditTextOnlyItem = useCallback(
    (item: QuoteProductServiceItem) => {
      setEditingTextOnlyItem(item);
      setIsTextOnlyModalOpen(true);
    },
    [],
  );

  const handleTextOnlySave = useCallback(
    (text: string) => {
      applyTextOnlyLine(text, editingTextOnlyItem);
      setIsTextOnlyModalOpen(false);
      setEditingTextOnlyItem(null);
    },
    [applyTextOnlyLine, editingTextOnlyItem],
  );

  const handleTextOnlyClose = useCallback(() => {
    setIsTextOnlyModalOpen(false);
    setEditingTextOnlyItem(null);
  }, []);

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
          pendingFlow.draft.title?.trim() ||
          pendingFlow.draft.name?.trim() ||
          "",
        name:
          savedSettingsPayload?.name?.trim() ||
          pendingFlow.draft.name?.trim() ||
          "",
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
    (err: unknown) => {
      const axiosErr = err as { response?: { data?: { errors?: Record<string, string[]> } } };
      const apiErrors = axiosErr?.response?.data?.errors;
      if (apiErrors && typeof apiErrors === "object") {
        setCreateCatalogProductApiErrors(apiErrors);
      }
    },
  );

  const onSubmit = async (_action: QuoteSaveMenuAction) => {
    const formData = watch();
    const productErrorKey = validateQuoteProducts(serviceItems);
    if (productErrorKey) {
      setProductSectionError(formatMessage({ id: productErrorKey }));
      scheduleScrollToFormError({ scrollContainer: scrollRootRef.current });
      return;
    }
    setProductSectionError(null);

    const depositErr = validateDepositConfig(
      depositPaymentConfig,
      currentTotal,
      enumsData?.enums,
    );
    if (depositErr) {
      scheduleScrollToFormError({ scrollContainer: scrollRootRef.current });
      return;
    }

    try {
      const selectedTaxId =
        isTaxSectionOpen && Number(formData.tax_amount) > 0
          ? Number(formData.tax_amount)
          : 0;
      const taxRatePercent =
        selectedTaxId > 0
          ? getTaxRatePercentForInvoiceCatalog(
              taxCatalog,
              selectedTaxId,
              staleTaxSnapshot,
            )
          : 0;
      const selectedTax =
        taxCatalog.rates.find((rate) => Number(rate.id) === selectedTaxId) ??
        taxCatalog.groups.find((group) => Number(group.id) === selectedTaxId) ??
        (staleTaxSnapshot != null &&
        Number(staleTaxSnapshot.id) === selectedTaxId
          ? { name: staleTaxSnapshot.label }
          : undefined);
      const payload = buildCreateQuotePayload({
        form: {
          ...formData,
          show_tax: isTaxSectionOpen && selectedTaxId > 0,
          tax_amount: selectedTaxId,
        },
        products: serviceItems,
        showIntroduction,
        taxRatePercent,
        taxRateName: selectedTax?.name,
        savedTaxJson: staleTaxSnapshot?.savedTaxJson ?? null,
        taxCatalog,
        forUpdate: isEditMode,
        depositPaymentConfig,
        clearDepositPaymentSchedule: depositPaymentCleared,
      });

      const introFile = introductionImage.find((f) => f.file)?.file ?? null;
      const attachmentUploads = attachmentFiles
        .map((f) => f.file)
        .filter((f): f is File => f != null);
      const imageUploads = imageFiles
        .map((f) => f.file)
        .filter((f): f is File => f != null);

      const isCreateFromTemplate = isCreateFromTemplateRef.current;
      const isCreateFromSimilar = hasSourceQuote;

      const multipart = buildQuoteFormData({
        payload,
        notes,
        introductionImage: introFile,
        attachmentFiles: attachmentUploads,
        imageFiles: imageUploads,
        isEdit: isEditMode,
        clientView,
        productLines: serviceItems,
        deletedProductLineIds,
        deletedImageIds,
        deletedAttachmentIds,
        removeIntroductionImage,
        customFieldDefinitions: quoteCustomFieldDefinitions,
        customFieldValues:
          getValues("custom_fields") ?? formData.custom_fields ?? {},
        quoteTemplateId:
          isCreateFromTemplate
            ? (quoteTemplateIdRef.current ??
              templateSourceIdRef.current ??
              undefined)
            : undefined,
        keepTemplateAttachmentIds: isCreateFromTemplate
          ? collectPersistedUploadedFileIds(attachmentFiles)
          : undefined,
        keepTemplateImageIds: isCreateFromTemplate
          ? collectPersistedUploadedFileIds(imageFiles)
          : undefined,
        keepIntroductionImage: isCreateFromTemplate
          ? resolveKeepTemplateIntroductionImage(introductionImage)
          : undefined,
        sourceId: isCreateFromSimilar
          ? (similarSourceIdRef.current ?? sourceQuoteId ?? undefined)
          : undefined,
        keepSourceAttachmentIds: isCreateFromSimilar
          ? collectPersistedUploadedFileIds(attachmentFiles)
          : undefined,
        keepSourceImageIds: isCreateFromSimilar
          ? collectPersistedUploadedFileIds(imageFiles)
          : undefined,
        keepSourceIntroductionImage: isCreateFromSimilar
          ? resolveKeepTemplateIntroductionImage(introductionImage)
          : undefined,
        sourceQuoteAttachmentFiles: isCreateFromSimilar
          ? attachmentFiles
          : undefined,
        sourceQuoteImageFiles: isCreateFromSimilar ? imageFiles : undefined,
        serviceRequestId: requestPrefillId ?? undefined,
      });

      let savedId: number | null = null;

      if (isEditMode && quoteId) {
        const urlQuoteId = Number(quoteId);
        const saved = await updateQuoteMutation.mutateAsync({
          quoteId: urlQuoteId,
          formData: multipart,
        });
        toast.success(formatMessage({ id: "quotes.form.updateSuccess" }));
        savedId = resolveQuoteIdAfterSave(saved, urlQuoteId);
      } else {
        const saved = await createQuoteMutation.mutateAsync(multipart);
        toast.success(formatMessage({ id: "quotes.form.saveSuccess" }));
        savedId = resolveQuoteIdAfterSave(saved);
      }

      navigate(savedId != null ? `/quotes/${savedId}` : "/quotes");
    } catch (err: unknown) {
      handleApiFieldErrors(err);
    }
  };

  const handleApiFieldErrors = (error: unknown) => {
    const apiErrorKeys = Object.keys(getBackendValidationErrors(error) ?? {});
    const hasIntroductionError = apiErrorKeys.some((key) =>
      key.replace(/\[(\w+)\]/g, ".$1").startsWith("introduction"),
    );
    if (hasIntroductionError) setShowIntroduction(true);

    const { applied, unmappedMessages } =
      setFormErrorsFromBackendDetailed<AddQuoteFormData>({
        error,
        setError,
        skipUnmappedFields: true,
        ignoreKeyPredicate: isQuoteLineOrNoteErrorKey,
        fieldKeyResolver: resolveQuoteApiFieldPath,
        fieldMap: {
          name: "name",
          quote_number: "quote_number",
          user_id: "user_id",
          opportunity_rating: "opportunity_rating",
          client_id: "client_id",
          property_id: "property_id",
          address_id: "property_id",
          client_message: "client_message",
          contract_disclaimer: "contract_disclaimer",
          discount_type: "discount_type",
          discount_value: "discount_amount",
          tax_amount: "tax_amount",
          introduction_title: "introduction_title",
          introduction_description: "introduction_description",
        },
      });

    if (applied) {
      scheduleScrollToFormError({ scrollContainer: scrollRootRef.current });
    }

    unmappedMessages.forEach((msg) => toast.error(msg));

    if (!applied && unmappedMessages.length === 0) {
      const message = getBackendErrorMessage(error);
      toast.error(message || formatMessage({ id: "quotes.form.saveFailed" }));
    }
  };

  const handleBack = () => navigate("/quotes");
  const currentTaxAmount = Number(watch("tax_amount") ?? 0);
  const serviceSubtotal = useMemo(
    () => computeQuoteProductsSubtotal(serviceItems),
    [serviceItems],
  );

  const enumsData = useSelector(getEnumsData);
  const watchedShowDiscount = useWatch({ control, name: "show_discount" });
  const watchedDiscountType = useWatch({ control, name: "discount_type" });
  const watchedDiscountAmount = useWatch({ control, name: "discount_amount" });
  const watchedTaxAmount = useWatch({ control, name: "tax_amount" });
  const effectiveTaxId =
    isTaxSectionOpen && Number(watchedTaxAmount ?? 0) > 0
      ? Number(watchedTaxAmount)
      : 0;
  const currentTaxRatePercent = useMemo(
    () =>
      getTaxRatePercentForInvoiceCatalog(
        taxCatalog,
        effectiveTaxId,
        staleTaxSnapshot,
      ),
    [taxCatalog, effectiveTaxId, staleTaxSnapshot],
  );
  const currentTotal = useMemo(
    () =>
      computeInvoiceFinancialSummary({
        subtotal: serviceSubtotal,
        showDiscount: watchedShowDiscount,
        discountType: watchedDiscountType ?? "0",
        discountAmount: watchedDiscountAmount ?? 0,
        showTax: isTaxSectionOpen && effectiveTaxId > 0,
        taxRatePercent: currentTaxRatePercent,
      }).total,
    [
      serviceSubtotal,
      watchedShowDiscount,
      watchedDiscountType,
      watchedDiscountAmount,
      isTaxSectionOpen,
      effectiveTaxId,
      currentTaxRatePercent,
    ],
  );
  const depositValidationError = useMemo(() => {
    if (!depositPaymentConfig) return null;
    return validateDepositConfig(
      depositPaymentConfig,
      currentTotal,
      enumsData?.enums,
    );
  }, [depositPaymentConfig, currentTotal, enumsData]);

  const financialFooter = (
    <QuoteFormFinancialSummaryCard
      control={control}
      errors={errors}
      setValue={setValue}
      serviceSubtotal={serviceSubtotal}
      staleTaxSnapshot={staleTaxSnapshot}
      isTaxSectionOpen={isTaxSectionOpen}
      onOpenTaxSection={() => {
        setIsTaxSectionOpen(true);
        setStaleTaxSnapshot(null);
        setValue("show_tax", true, { shouldDirty: true });
        setValue(
          "tax_amount",
          currentTaxAmount > 0
            ? currentTaxAmount
            : resolveDefaultTaxIdFromCatalog(taxCatalog),
          { shouldDirty: true },
        );
      }}
      onCloseTaxSection={() => {
        setIsTaxSectionOpen(false);
        setStaleTaxSnapshot(null);
        setValue("show_tax", false, { shouldDirty: true });
        setValue("tax_amount", 0, { shouldDirty: true });
      }}
      onTaxSelectionFromList={() => setStaleTaxSnapshot(null)}
      depositPaymentConfig={depositPaymentConfig}
      onDepositPaymentConfigChange={handleDepositPaymentConfigChange}
      depositScheduleErrorResult={depositValidationError}
    />
  );

  const headerSubtitle =
    (requestPrefillId ?? "").trim() !== ""
      ? formatMessage(
          { id: "quotes.form.requestSubtitle" },
          { id: requestPrefillId },
        )
      : undefined;

  const isSaving =
    createQuoteMutation.isPending || updateQuoteMutation.isPending;

  const hasValidQuoteShow = hasQuoteShowRecord(quoteShowBundle?.raw);

  if (isEditMode && quoteId && isQuoteEditError) {
    return (
      <div
        className={`flex min-h-[40vh] flex-col items-center justify-center gap-3 bg-[#EEEEEE] px-4 ${isRTL ? "rtl" : "ltr"}`}
      >
        <p className="text-sm text-[var(--color-text-secondary)]">
          {formatMessage({ id: "quotes.detail.notFound" })}
        </p>
        <button
          type="button"
          className="text-sm font-medium text-[#2563EB] hover:underline"
          onClick={handleBack}
        >
          {formatMessage({ id: "quotes.backToList" })}
        </button>
      </div>
    );
  }

  if (
    isEditMode &&
    quoteId &&
    !isQuoteEditLoading &&
    quoteShowBundle != null &&
    !hasValidQuoteShow
  ) {
    return (
      <div
        className={`flex min-h-[40vh] flex-col items-center justify-center gap-3 bg-[#EEEEEE] px-4 ${isRTL ? "rtl" : "ltr"}`}
      >
        <p className="text-sm text-[var(--color-text-secondary)]">
          {formatMessage({ id: "quotes.detail.notFound" })}
        </p>
        <button
          type="button"
          className="text-sm font-medium text-[#2563EB] hover:underline"
          onClick={handleBack}
        >
          {formatMessage({ id: "quotes.backToList" })}
        </button>
      </div>
    );
  }

  if (
    isEditMode &&
    quoteId &&
    (isQuoteEditLoading || !editHydrateReady)
  ) {
    return <FormPageSkeleton />;
  }

  if (!isEditMode && requestPrefillId && isRequestPrefillLoading) {
    return <FormPageSkeleton />;
  }

  if (
    hasSourceQuote &&
    !isQuoteEditLoading &&
    (isQuoteEditError || !hasValidQuoteShow)
  ) {
    return (
      <div
        className={`flex min-h-[40vh] flex-col items-center justify-center gap-3 bg-[#EEEEEE] px-4 ${isRTL ? "rtl" : "ltr"}`}
      >
        <p className="text-sm text-[var(--color-text-secondary)]">
          {formatMessage({ id: "quotes.detail.notFound" })}
        </p>
        <button
          type="button"
          className="text-sm font-medium text-[#2563EB] hover:underline"
          onClick={handleBack}
        >
          {formatMessage({ id: "quotes.backToList" })}
        </button>
      </div>
    );
  }

  if (hasSourceQuote && !similarHydrateReady) {
    return <FormPageSkeleton />;
  }

  if (
    hasQuoteTemplate &&
    isQuoteTemplateLoading &&
    !templateHydratedRef.current
  ) {
    return <FormPageSkeleton />;
  }

  if (
    hasQuoteTemplate &&
    !isQuoteTemplateLoading &&
    (isQuoteTemplateError || !quoteTemplate)
  ) {
    return (
      <div
        className={`flex min-h-[40vh] flex-col items-center justify-center gap-3 bg-[#EEEEEE] px-4 ${isRTL ? "rtl" : "ltr"}`}
      >
        <p className="text-sm text-[var(--color-text-secondary)]">
          {formatMessage({ id: "quotes.templates.notFound" })}
        </p>
        <button
          type="button"
          className="text-sm font-medium text-[#2563EB] hover:underline"
          onClick={handleBack}
        >
          {formatMessage({ id: "quotes.backToList" })}
        </button>
      </div>
    );
  }

  return (
    <div
      className={`flex h-full min-h-0 mb-5 min-w-0 flex-1 flex-col overflow-hidden bg-[#EEEEEE] ${isRTL ? "rtl" : "ltr"} ${isMobile ? "px-4" : "px-0"}`}
    >
      <div
        ref={scrollRootRef}
        tabIndex={-1}
        className={boundedScrollRootClassName}
      >
        <QuoteFormHeader
          isRTL={isRTL}
          containerWidth={containerWidth}
          subtitle={headerSubtitle}
          isEdit={isEditMode}
          onBack={handleBack}
          onSave={(action) => void handleSubmit(() => onSubmit(action))()}
          isSaving={isSaving}
        />
        <div className="flex w-full flex-col items-center">
          <form
            className="flex w-full max-w-full flex-col items-center gap-5 pb-8"
            onSubmit={handleSubmit(() => onSubmit("save"))}
          >
          <QuoteDetailsSection
            containerWidth={containerWidth}
            control={control}
            errors={errors}
            salespersonOptions={salespersonOptions}
          />

          <IntroductionSection
            containerWidth={containerWidth}
            control={control}
            isExpanded={showIntroduction}
            onExpand={() => setShowIntroduction(true)}
            onRemove={() => {
              setShowIntroduction(false);
              setValue("introduction_title", "");
              setValue("introduction_description", "");
              if (
                isEditMode &&
                introductionImage.some(isPersistedServerUploadedFile)
              ) {
                setRemoveIntroductionImage(true);
              }
              setIntroductionImage([]);
            }}
            introductionImage={introductionImage}
            onIntroductionImageChange={handleIntroductionImageChange}
          />

          <QuoteClientDetailsSection
            containerWidth={containerWidth}
            control={control}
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
            setForceShowClientPropertySelects={setForceShowClientPropertySelects}
            setValue={setValue}
            clearErrors={clearErrors}
            onOpenAddClientModal={() => setIsAddClientModalOpen(true)}
            onOpenAddPropertyModal={() => setIsAddPropertyModalOpen(true)}
            onViewClientProfile={(id) =>
              window.open(`/clients/${id}`, "_blank", "noopener,noreferrer")
            }
            selectedClientIdNum={selectedClientIdNum}
            propertySelectResetKey={propertySelectResetKey}
          />

          <QuoteAttachmentsSection
            containerWidth={containerWidth}
            attachmentFiles={attachmentFiles}
            imageFiles={imageFiles}
            onAttachmentFilesChange={handleAttachmentFilesChange}
            onImageFilesChange={handleImageFilesChange}
            attachmentsExpanded={attachmentsExpanded}
            imagesExpanded={imagesExpanded}
            onExpandAttachments={() => setAttachmentsExpanded(true)}
            onExpandImages={() => setImagesExpanded(true)}
            onCollapseAttachments={() => {
              setAttachmentsExpanded(false);
              if (isEditMode) {
                const removed = attachmentFiles
                  .map((file) => parseExistingServerEntityId(file.id))
                  .filter((id): id is number => id != null);
                if (removed.length > 0) {
                  setDeletedAttachmentIds((ids) => [
                    ...new Set([...ids, ...removed]),
                  ]);
                }
              }
              setAttachmentFiles([]);
            }}
            onCollapseImages={() => {
              setImagesExpanded(false);
              if (isEditMode) {
                const removed = imageFiles
                  .map((file) => parseExistingServerEntityId(file.id))
                  .filter((id): id is number => id != null);
                if (removed.length > 0) {
                  setDeletedImageIds((ids) => [...new Set([...ids, ...removed])]);
                }
              }
              setImageFiles([]);
            }}
          />

          <QuoteProductServiceSection
            containerWidth={containerWidth}
            serviceItems={serviceItems}
            setServiceItems={setServiceItems}
            editingServiceItem={editingServiceItem}
            setEditingServiceItem={setEditingServiceItem}
            setIsAddServiceModalOpen={setIsAddServiceModalOpen}
            formatCurrency={formatCurrency}
            getServiceLineHeadline={getServiceLineHeadline}
            sectionError={productSectionError ?? undefined}
            isSubmitting={isSaving}
            onBeforeOpenAddModal={() => setProductSectionError(null)}
            onRemoveServiceItem={handleRemoveServiceItem}
            onOpenTextOnlyModal={handleOpenTextOnlyModal}
            onEditTextOnlyItem={handleEditTextOnlyItem}
            replaceFooter={financialFooter}
            sectionHeaderTrailing={
              <button
                type="button"
                onClick={() => setClientViewOpen(true)}
                className="m-0 flex cursor-pointer items-center gap-1 border-none bg-transparent p-0 text-sm font-medium text-[#4F46E5] underline decoration-[#4F46E5] underline-offset-[3px] hover:opacity-90"
              >
                <HiOutlineEye className="size-4 text-[#4F46E5]" />
                {formatMessage({ id: "quotes.form.clientView" })}
              </button>
            }
          />

          <QuoteExtraFieldsSection
            containerWidth={containerWidth}
            control={control}
            fields={quoteCustomFieldDefinitions}
          />

          <NotesSection
            containerWidth={containerWidth}
            notes={notes}
            onAddNote={() => {
              setEditNote(null);
              setIsNoteModalOpen(true);
            }}
            onEditNote={(note) => {
              setEditNote(note);
              setIsNoteModalOpen(true);
            }}
            onDeleteNote={(noteId) =>
              setNotes((prev) => prev.filter((n) => n.id !== noteId))
            }
          />
          </form>
        </div>
      </div>

      <AddClientModal
        isOpen={isAddClientModalOpen}
        onClose={() => setIsAddClientModalOpen(false)}
        onSuccess={({ clientId, clientName, propertyId, propertyDisplayText }) => {
          setValue("client_id", String(clientId));
          setSelectedClientName(clientName);
          if (propertyId != null) {
            setValue("property_id", String(propertyId));
            setSelectedPropertyText(propertyDisplayText ?? null);
            setForceShowClientPropertySelects(false);
          } else {
            setForceShowClientPropertySelects(true);
          }
          setIsAddClientModalOpen(false);
        }}
      />

      {selectedClientIdNum != null ? (
        <AddPropertyModal
          isOpen={isAddPropertyModalOpen}
          clientId={selectedClientIdNum}
          isSubmitting={addPropertyMutation.isPending}
          onClose={() => {
            if (addPropertyMutation.isPending) return;
            setIsAddPropertyModalOpen(false);
          }}
          onSave={async (property: PropertyAddress) => {
            if (selectedClientIdNum == null) return;
            await addPropertyMutation.mutateAsync(
              { clientId: selectedClientIdNum, dto: property },
              {
                onSuccess: async (created: unknown) => {
                  const fresh = await queryClient.fetchQuery({
                    queryKey: allPropertyAddressesQueryKey(selectedClientIdNum),
                    queryFn: () =>
                      clientService.getAllPropertyAddresses(selectedClientIdNum),
                  });
                  let idNum = extractCreatedPropertyAddressId(created);
                  if (idNum == null && fresh.addresses?.length) {
                    idNum = fresh.addresses[fresh.addresses.length - 1]!.id;
                  }
                  if (idNum != null) {
                    const match = fresh.addresses?.find((a) => a.id === idNum);
                    setValue("property_id", String(idNum));
                    setSelectedPropertyText(
                      match?.title?.trim() ||
                        property.short_address ||
                        [property.city, property.province]
                          .filter(Boolean)
                          .join(", ") ||
                        property.title ||
                        null,
                    );
                    setPropertySelectResetKey((k) => k + 1);
                    setForceShowClientPropertySelects(false);
                  }
                  setIsAddPropertyModalOpen(false);
                },
              },
            );
          }}
        />
      ) : null}

      <AddTextOnlyLineModal
        isOpen={isTextOnlyModalOpen}
        initialText={editingTextOnlyItem?.title ?? editingTextOnlyItem?.name ?? ""}
        onClose={handleTextOnlyClose}
        onSave={handleTextOnlySave}
      />

      <AddServiceProductModal
        isOpen={isAddServiceModalOpen}
        showCosts={showCosts}
        onClose={() => {
          setIsAddServiceModalOpen(false);
          setEditingServiceItem(null);
        }}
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
        closeModalOnSave={false}
        onSave={(payload) => {
          applyServiceItemPayload(payload, editingServiceItem);
          setIsAddServiceModalOpen(false);
          setEditingServiceItem(null);
        }}
        onCreateNewProduct={(draft) => {
          setPendingCreatedProductFlow({
            draft,
            editingItem: editingServiceItem,
          });
          createCatalogProductPayloadRef.current =
            lineDraftToSettingsProductPayload(draft);
          setIsAddServiceModalOpen(false);
          setIsCreateCatalogProductModalOpen(true);
        }}
      />

      <AddProductServiceModal
        isOpen={isCreateCatalogProductModalOpen}
        showCosts={showCosts}
        onClose={() => {
          setIsCreateCatalogProductModalOpen(false);
          setPendingCreatedProductFlow(null);
          createCatalogProductPayloadRef.current = null;
        }}
        prefillData={createCatalogProductPayloadRef.current ?? undefined}
        apiErrors={createCatalogProductApiErrors}
        savePending={createCatalogProductMutation.isPending}
        onSave={(payload) => {
          createCatalogProductPayloadRef.current = payload;
          createCatalogProductMutation.mutate(payload);
        }}
      />

      <QuoteClientViewModal
        isOpen={clientViewOpen}
        onClose={() => setClientViewOpen(false)}
        visibility={clientView}
        onToggle={(key) =>
          setClientView((prev) => ({ ...prev, [key]: !prev[key] }))
        }
      />

      <NoteModal
        isOpen={isNoteModalOpen}
        editNote={editNote}
        onClose={() => {
          setIsNoteModalOpen(false);
          setEditNote(null);
        }}
        onSave={(data: NoteFormData, noteId?: string) => {
          const attachments = [
            ...(data.existingImages ?? []),
            ...(data.newImageItems ?? []).map((item, i) => ({
              id: `new-${Date.now()}-${i}`,
              url: item.url,
              name: item.file.name,
              file: item.file,
            })),
          ];
          const serverDeletes = (data.deleteImageIds ?? []).filter(
            (id) => !id.startsWith("new-"),
          );
          const prevNote = noteId ? notes.find((n) => n.id === noteId) : undefined;
          const deletedAttachmentIdsForNote =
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
          const nextNote: RequestNote = {
            id: noteId ?? `note-${Date.now()}`,
            content: data.content,
            attachments: attachments.length > 0 ? attachments : undefined,
            related_links: data.related_links,
            ...(deletedAttachmentIdsForNote != null &&
            deletedAttachmentIdsForNote.length > 0
              ? { deletedAttachmentIds: deletedAttachmentIdsForNote }
              : {}),
          };
          if (noteId) {
            setNotes((prev) =>
              prev.map((n) => (n.id === noteId ? nextNote : n)),
            );
          } else {
            setNotes((prev) => [...prev, nextNote]);
          }
          setIsNoteModalOpen(false);
          setEditNote(null);
        }}
      />
    </div>
  );
}
