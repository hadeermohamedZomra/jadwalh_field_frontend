import {
    useCallback,
    useEffect,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import { useIntl } from "react-intl";
import { useForm } from "react-hook-form";
import {
    useLocation,
    useNavigate,
    useParams,
    useSearchParams,
} from "react-router-dom";
import { useMediaQuery } from "usehooks-ts";
import { toast } from "react-toastify";
import { useQueryClient } from "@tanstack/react-query";
import {
    boundedScrollRootClassName,
    scheduleScrollToFormError,
    scheduleScrollToProductModalQty,
    scrollElementIntoRouteContainer,
    useBoundedScrollRootRef,
} from "@/hooks/useBoundedScrollRoot";
import { useMobileKeyboardFocusGuard } from "@/hooks/useMobileKeyboardFocusGuard";
import { useLayout } from "@/contexts/LayoutContext";
import { FormPageSkeleton } from "@/components/FormPageSkeleton";
import { InvoiceFormHeader } from "@/modules/invoices/components/addInvoice/InvoiceFormHeader";
import {
    ProductServiceSection,
    formatCurrency,
} from "@/modules/requests/components/addRequest";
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
    ProductServiceItem,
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
import { useCreateInvoice, useUpdateInvoice } from "@/services/invoice-service";
import {
    extractProductIndexFieldErrors,
    getBackendErrorMessage,
    getBackendValidationErrors,
    getFirstProductErrorIndex,
    mapProductErrorsToServiceItemIds,
    setFormErrorsFromBackendDetailed,
    wrapFieldErrorsAsAxiosShape,
} from "@/utils/form-errors";
import { mapNoteApiToNote } from "@/services/request-service";
import type { NoteApi } from "@/services/types";
import { useGetTaxCatalog } from "@/services/settings-service";
import {
    buildCreateInvoicePayload,
    resolveInvoiceEffectiveTaxForm,
    resolveInvoiceIdAfterSave,
    type InvoiceCreatedRecord,
    type InvoiceSaveResult,
    type InvoiceTaxValidationKey,
    collectInvoiceProductValidationErrors,
    collectInvoiceFormValidationErrors,
    type InvoiceCreateValidationKey,
    type InvoiceSaveIntent,
} from "@/modules/invoices/invoice-create-payload";
import { buildInvoiceFormData } from "@/modules/invoices/invoice-form-data";
import { buildJobsWithVisitsFromDisplayAndSelections } from "@/services/invoice-jobs-service";
import {
    getTaxRatePercentForInvoiceCatalog,
    isValidInvoiceTaxSelection,
    resolveDefaultTaxIdFromCatalog,
} from "@/modules/invoices/invoice-financial-summary";
import {
    buildInvoiceDetailsOpenSendEmailPath,
    clearInvoiceSendSavePending,
    isInvoiceSendSavePending,
    markInvoiceSendSavePending,
    markOpenSendInvoiceEmailAfterSave,
    type SendInvoiceEmailPayload,
} from "@/modules/invoices/send-invoice-email";
import { VerifyEmailPromptModal } from "@/components/VerifyEmailPromptModal";
import {
    isProfileEmailVerificationPending,
    resolveProfileEmailAddress,
} from "@/utils/profile-email-verification";
import {
    readInvoiceClientMessageBlockFromShowRaw,
    readInvoiceContractBlockFromShowRaw,
    readInvoiceDiscountAmountFromShowRaw,
    readInvoiceDiscountTypeFromShowRaw,
    readInvoiceDueDateFromShowRaw,
    readInvoiceIssueDateFromShowRaw,
    readInvoiceTypeFromShowRaw,
    resolveInvoiceDueDateForForm,
    readInvoiceServiceItemsFromShowRaw,
    readInvoiceShowDiscountFromShowRaw,
    readInvoiceShowTaxFromShowRaw,
    readInvoiceSubjectFromShowRaw,
    readInvoiceUserIdFromShowRaw,
    readInvoiceTaxSelectIdFromShowRaw,
    readInvoiceTaxSnapshotFromShowRaw,
} from "@/modules/invoices/invoice-edit-hydrate";
import {
    type InvoiceSelectSnapshot,
    parsePaymentTermSnapshotFromShowRaw,
    readPaymentTermNameFromShowRaw,
} from "@/modules/invoices/invoice-show-snapshots";
import { useGetWorkSettings } from "@/services/work-settings-service";
import {
    isCommercialClientFromListItem,
    isInvoiceCustomDatePaymentTermSelected,
    readClientDefaultPaymentTermIdFromListItem,
    resolvePaymentTermNameForClientChange,
    resolveSettingsDefaultPaymentTermId,
    shouldShowSavePaymentTermForClientOption,
} from "@/modules/invoices/invoice-payment-terms";
import {
    clientService,
    useAddPropertyAddress,
    useUpdateClientVatAccountNumber,
    useGetAllClients,
    useGetAllPropertyAddresses,
    useGetProfileData,
} from "@/services/client-service";
import { useGetAllTeamMembers } from "@/services/team-service";
import {
    createInvoice,
    fetchNextInvoiceNumber,
    updateInvoice,
    useShowInvoiceById,
} from "@/services/invoice-service";
import { useGetCustomFieldsByModule } from "@/services/custom-fields-services";
import {
    applyCustomFieldFormValues,
    buildCustomFieldRenderDefinitions,
    buildInitialCustomFieldFormValues,
} from "@/modules/customFields/form/customFieldFormValues";
import { InvoiceClientViewModal } from "./components/InvoiceClientViewModal";
import {
    DEFAULT_CLIENT_VIEW_VISIBILITY,
    parseClientHubVisibilityFromRaw,
    type ClientViewVisibility,
} from "./clientHubVisibility";
import type {
    AddInvoiceFormData,
    InvoiceType,
} from "./components/addInvoice/constants";
import { InvoiceTypeEnum } from "./components/addInvoice/constants";
import { InvoiceFormDetailsCard } from "./components/addInvoice/InvoiceFormDetailsCard";
import { InvoiceVatNumberModal } from "./components/addInvoice/InvoiceVatNumberModal";
import { SelectJobsToInvoiceModal } from "./components/addInvoice/SelectJobsToInvoiceModal";
import { useInvoiceJobSelectionFlow } from "./hooks/useInvoiceJobSelectionFlow";
import { InvoiceFormExtraSectionsCard } from "./components/addInvoice/InvoiceFormExtraSectionsCard";
import { InvoiceExtraFieldsSection } from "./components/addInvoice/InvoiceExtraFieldsSection";
import { InvoiceFormFinancialSummaryCard } from "./components/addInvoice/InvoiceFormFinancialSummaryCard";
import { normalizeDateToApiYmd } from "@/utils/date";
import { propertyAddressToSelectOption } from "@/utils/propertyAddressSelect";
import {
    normalizeInvoiceAddressIds,
    normalizeInvoiceAddressIdsFromApi,
    resolveAddressNamesFromPropertyOptions,
    hasValidInvoiceClientId,
} from "@/modules/invoices/utils/invoiceAddressIds";
import { computeInvoiceProductsSubtotal } from "@/modules/invoices/utils/invoiceJobSelection";
import {
    collectInvoiceTaxApiErrorMessages,
    isInvoiceTaxApiField,
} from "@/modules/invoices/utils/invoiceTaxApiErrors";
import { NotesSection } from "@/modules/requests/components/addRequest/NotesSection";
import { resolveSourceInvoiceId } from "./components/addInvoice/navigationPrefill";
import { buildInvoiceSimilarCreateHydrateState } from "./invoice-similar-create-hydrate";
import { HiOutlineEye } from "react-icons/hi";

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

function buildEmptyDefaults(): AddInvoiceFormData {
    return {
        subject: "",
        client_id: "",
        address_ids: [],
        job_id: "",
        invoice_number: "",
        issued_date: "",
        due_date: "",
        user_id: "",
        payment_terms: "",
        set_payment_term_as_default: false,
        custom_fields: {},
        contract_disclaimer: "",
        show_discount: false,
        discount_type: "0",
        show_tax: false,
        discount_amount: 0,
        tax_amount: 0,
        show_client_message_block: false,
        client_message: "",
        show_contract_block: false,
        type: InvoiceTypeEnum.SimplifiedVatInvoice,
    };
}

export function AddInvoiceForm() {
    const { setHideSidebar } = useLayout();
    useLayoutEffect(() => {
        setHideSidebar(true);
        return () => setHideSidebar(false);
    }, [setHideSidebar]);

    const intl = useIntl();
    const { formatMessage, locale } = intl;
    const navigate = useNavigate();
    const location = useLocation();
    const editInvoiceFromState = (
        location.state as {
            invoice?: { due_date?: string | null; dueDate?: string | null };
        } | null
    )?.invoice;
    const { invoiceId } = useParams<{ invoiceId?: string }>();
    const [searchParams] = useSearchParams();
    const isEditMode =
        Boolean(invoiceId) && /\/edit\/?$/.test(location.pathname);
    const sourceInvoiceId = resolveSourceInvoiceId(searchParams);
    const hasSourceInvoice =
        !isEditMode && sourceInvoiceId != null && sourceInvoiceId > 0;
    const [similarHydrateReady, setSimilarHydrateReady] = useState(
        () => !hasSourceInvoice,
    );
    const { data: workSettings, isSuccess: isWorkSettingsLoaded } =
        useGetWorkSettings();
    const { data: taxCatalog = { rates: [], groups: [] } } = useGetTaxCatalog();
    const taxRates = taxCatalog.rates;
    const [issuedDatePickerOpen, setIssuedDatePickerOpen] = useState(false);
    const [pendingSaveIntent, setPendingSaveIntent] =
        useState<InvoiceSaveIntent>("draft");
    const saveIntentRef = useRef<InvoiceSaveIntent>("draft");
    const pendingSendEmailNavigationRef = useRef(false);
    const skipListNavigationAfterSendSaveRef = useRef(false);
    /** Tax / payment term from show API when no longer in settings list (display only). */
    const [stalePaymentTermSnapshot, setStalePaymentTermSnapshot] =
        useState<InvoiceSelectSnapshot | null>(null);
    const [staleTaxSnapshot, setStaleTaxSnapshot] =
        useState<InvoiceSelectSnapshot | null>(null);
    const [taxSectionError, setTaxSectionError] = useState<string | null>(null);
    const [isTaxSectionOpen, setIsTaxSectionOpen] = useState(false);
    /** User explicitly removed tax via trash — skip tax validation and payload. */
    const [taxSectionOptedOut, setTaxSectionOptedOut] = useState(true);
    const invoiceTaxSectionRef = useRef({
        isTaxSectionOpen,
        taxSectionOptedOut,
        staleTaxSnapshot,
    });
    invoiceTaxSectionRef.current = {
        isTaxSectionOpen,
        taxSectionOptedOut,
        staleTaxSnapshot,
    };
    const noteObjectUrlsRef = useRef<string[]>([]);
    const numericId =
        invoiceId != null && invoiceId !== "" ? Number(invoiceId) : NaN;
    const numericIdRef = useRef(numericId);
    numericIdRef.current = numericId;
    const queryClient = useQueryClient();

    const navigateAfterSendEmailSave = useCallback(
        async (saveResult: InvoiceSaveResult) => {
            const urlInvoiceId =
                numericIdRef.current > 0 ? numericIdRef.current : undefined;

            const id = resolveInvoiceIdAfterSave(
                saveResult.invoice,
                urlInvoiceId,
                saveResult.responseBody,
            );

            pendingSendEmailNavigationRef.current = false;
            skipListNavigationAfterSendSaveRef.current = false;
            clearInvoiceSendSavePending();

            if (id == null) return;

            markOpenSendInvoiceEmailAfterSave(id);
            void queryClient.invalidateQueries({
                queryKey: ["invoices", "view", id],
            });
            navigate(buildInvoiceDetailsOpenSendEmailPath(id), {
                state: { openSendEmail: true as const },
            });
        },
        [navigate, queryClient],
    );

    const saveInvoiceAndNavigateToDetailsForSendEmailRef = useRef<
        (formData: AddInvoiceFormData) => Promise<void>
    >(async () => {});

    const invoiceMutationSharedOptions = {
        skipNavigationOnSuccess: () =>
            isInvoiceSendSavePending() ||
            skipListNavigationAfterSendSaveRef.current,
        navigateToListByDefault: () =>
            !isInvoiceSendSavePending() &&
            !skipListNavigationAfterSendSaveRef.current,
        getSuccessNavigation: (invoice: InvoiceCreatedRecord) => {
            const id = resolveInvoiceIdAfterSave(invoice, numericIdRef.current);
            if (id == null) return undefined;
            return { to: `/invoices/${id}` };
        },
    };

    const createInvoiceMutation = useCreateInvoice({
        ...invoiceMutationSharedOptions,
        getSuccessMessageId: () =>
            isInvoiceSendSavePending()
                ? "invoices.form.saveSuccess"
                : saveIntentRef.current === "verified"
                  ? "invoices.form.verifiedSuccess"
                  : saveIntentRef.current === "sent"
                    ? "invoices.form.sendSuccess"
                    : "invoices.form.saveSuccess",
    });
    const updateInvoiceMutation = useUpdateInvoice({
        ...invoiceMutationSharedOptions,
        getSuccessMessageId: () =>
            isInvoiceSendSavePending()
                ? "invoices.form.updateSuccess"
                : saveIntentRef.current === "verified"
                  ? "invoices.form.verifiedSuccess"
                  : saveIntentRef.current === "sent"
                    ? "invoices.form.sendSuccess"
                    : "invoices.form.updateSuccess",
    });
    const isRTL = locale === "ar";
    const isMobile = useMediaQuery("(max-width: 1000px)");
    const containerWidth = isMobile ? "w-full" : "w-[960px] max-w-[960px]";

    const [isAddClientModalOpen, setIsAddClientModalOpen] = useState(false);
    const [isAddPropertyModalOpen, setIsAddPropertyModalOpen] = useState(false);
    const [selectedClientName, setSelectedClientName] = useState<string | null>(
        null,
    );
    const [selectedPropertyText, setSelectedPropertyText] = useState<
        string | null
    >(null);
    const [clientSettingsMenuOpen, setClientSettingsMenuOpen] = useState(false);
    const [forceShowClientPropertySelects, setForceShowClientPropertySelects] =
        useState(false);
    const [propertySelectResetKey, setPropertySelectResetKey] = useState(0);
    const [clientViewOpen, setClientViewOpen] = useState(false);
    const [clientView, setClientView] = useState<ClientViewVisibility>(() => ({
        ...DEFAULT_CLIENT_VIEW_VISIBILITY,
    }));
    const [notes, setNotes] = useState<RequestNote[]>([]);
    const [noteModalBackendError, setNoteModalBackendError] =
        useState<unknown>(null);
    const [editNote, setEditNote] = useState<NoteModalProps["editNote"]>(null);
    const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
    const [serviceItems, setServiceItems] = useState<ProductServiceItem[]>([]);
    const serviceItemsRef = useRef(serviceItems);
    serviceItemsRef.current = serviceItems;
    const [isAddServiceModalOpen, setIsAddServiceModalOpen] = useState(false);
    const [editingServiceItem, setEditingServiceItem] =
        useState<ProductServiceItem | null>(null);
    const [pendingCreatedProductFlow, setPendingCreatedProductFlow] = useState<{
        draft: AddServiceProductCreateDraft;
        editingItem: ProductServiceItem | null;
    } | null>(null);
    const [
        isCreateCatalogProductModalOpen,
        setIsCreateCatalogProductModalOpen,
    ] = useState(false);
    const [createCatalogProductApiErrors, setCreateCatalogProductApiErrors] =
        useState<Record<string, string[]> | null>(null);
    const createCatalogProductPayloadRef =
        useRef<ProductServiceSettingsPayload | null>(null);
    const [
        productModalFieldErrorsByItemId,
        setProductModalFieldErrorsByItemId,
    ] = useState<
        Record<string, ReturnType<typeof wrapFieldErrorsAsAxiosShape>>
    >({});
    const [productErrorsByItemId, setProductErrorsByItemId] = useState<
        Record<string, string>
    >({});
    const [productSectionError, setProductSectionError] = useState<
        string | undefined
    >();
    const [isVatModalOpen, setIsVatModalOpen] = useState(false);
    const [pendingVatClientId, setPendingVatClientId] = useState<number | null>(
        null,
    );
    const isCheckingClientVatRef = useRef(false);
    /** Prevents Dialog `close` after a successful VAT save from reverting invoice type. */
    const skipVatModalRevertRef = useRef(false);
    const updateVatMutation = useUpdateClientVatAccountNumber();
    const [verifyEmailModalOpen, setVerifyEmailModalOpen] = useState(false);
    const [isSendSaving, setIsSendSaving] = useState(false);
    const pendingSendEmailFormRef = useRef<AddInvoiceFormData | null>(null);
    const pendingSendEmailRef = useRef<SendInvoiceEmailPayload | null>(null);

    const { data: productCatalog = [] } = useGetProductServices(undefined);
    const { data: productsServicesSettings } =
        useGetProductsAndServicesSettings();
    const showCosts = productsServicesSettings?.show_costs ?? true;

    const { data: clientsResponse } = useGetAllClients();
    const clientOptions = (clientsResponse?.clients ?? []).map((c) => ({
        value: String(c.id),
        text:
            [c.first_name, c.last_name].filter(Boolean).join(" ").trim() ||
            c.company_name ||
            String(c.id),
    }));

    const handleNoteSave = (
        data: NoteFormData,
        noteId?: string,
        _onUploadProgress?: (percent: number) => void,
    ) => {
        void _onUploadProgress;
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
                    noteObjectUrlsRef.current =
                        noteObjectUrlsRef.current.filter((u) => u !== img.url);
                }
            });
        }

        const serverDeletes = (data.deleteImageIds ?? []).filter(
            (id) => !id.startsWith("new-"),
        );
        const prevNote = noteId
            ? notes.find((n) => n.id === noteId)
            : undefined;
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
                    noteObjectUrlsRef.current =
                        noteObjectUrlsRef.current.filter((u) => u !== img.url);
                }
            });
        }
        setNotes((prev) => prev.filter((n) => n.id !== id));
    };

    const { data: invoiceCustomFieldsResponse = [] } =
        useGetCustomFieldsByModule("invoice");
    const invoiceCustomFieldDefinitions = useMemo(
        () => buildCustomFieldRenderDefinitions(invoiceCustomFieldsResponse),
        [invoiceCustomFieldsResponse],
    );
    const {
        data: invoiceShowBundle,
        isLoading: isInvoiceEditLoading,
        isError: isInvoiceEditError,
    } = useShowInvoiceById(
        isEditMode && Number.isFinite(numericId) && numericId > 0
            ? numericId
            : hasSourceInvoice
              ? (sourceInvoiceId ?? undefined)
              : undefined,
    );

    const resolvedEditDueDate = useMemo(() => {
        if (!isEditMode) return "";
        return resolveInvoiceDueDateForForm({
            showRaw: invoiceShowBundle?.raw,
            viewDueDate:
                editInvoiceFromState?.due_date ?? editInvoiceFromState?.dueDate,
        });
    }, [isEditMode, invoiceShowBundle?.raw, editInvoiceFromState]);

    const editPaymentTermIdFromShow = useMemo(() => {
        if (!isEditMode || !invoiceShowBundle?.raw) return null;
        const raw = invoiceShowBundle.raw;
        const snap = parsePaymentTermSnapshotFromShowRaw(raw);
        const id =
            snap?.id ??
            (raw.payment_term_id != null
                ? Number.parseInt(String(raw.payment_term_id), 10)
                : null);
        return id != null && Number.isFinite(id) && id > 0 ? id : null;
    }, [isEditMode, invoiceShowBundle?.raw]);

    const editCustomFieldsRaw = invoiceShowBundle?.raw?.custom_fields;

    const initialInvoiceCustomFields = useMemo(
        () =>
            buildInitialCustomFieldFormValues(
                invoiceCustomFieldDefinitions,
                isEditMode ? editCustomFieldsRaw : undefined,
            ),
        [invoiceCustomFieldDefinitions, isEditMode, editCustomFieldsRaw],
    );

    const emptyDefaults = useMemo(() => buildEmptyDefaults(), []);

    const {
        control,
        handleSubmit,
        reset,
        watch,
        getValues,
        setValue,
        setError,
        clearErrors,
        trigger,
        register,
        formState: { errors },
    } = useForm<AddInvoiceFormData>({
        mode: "onSubmit",
        reValidateMode: "onChange",
        defaultValues: emptyDefaults,
    });

    useEffect(() => {
        register("show_tax");
    }, [register]);

    const clientId = watch("client_id");
    const addressIds = watch("address_ids");
    const dueDate = watch("due_date");
    const taxAmount = watch("tax_amount");
    const normalizedAddressIds = useMemo(
        () => normalizeInvoiceAddressIds(addressIds),
        [addressIds],
    );

    useEffect(() => {
        if (hasValidInvoiceClientId(clientId)) {
            clearErrors("client_id");
        }
    }, [clientId, clearErrors]);

    useEffect(() => {
        if (normalizedAddressIds.length > 0) {
            clearErrors("address_ids");
        }
    }, [normalizedAddressIds, clearErrors]);

    useEffect(() => {
        if ((dueDate ?? "").trim()) {
            clearErrors("due_date");
        }
    }, [dueDate, clearErrors]);

    useEffect(() => {
        if (serviceItems.length > 0) {
            setProductSectionError(undefined);
        }

        const { itemErrorKeys } =
            collectInvoiceProductValidationErrors(serviceItems);

        setProductErrorsByItemId((prev) => {
            if (Object.keys(prev).length === 0) return prev;
            const next = { ...prev };
            let changed = false;
            for (const id of Object.keys(next)) {
                if (!itemErrorKeys[id]) {
                    delete next[id];
                    changed = true;
                }
            }
            return changed ? next : prev;
        });
    }, [serviceItems]);

    const selectedClientIdNum =
        clientId && /^\d+$/.test(clientId) ? Number(clientId) : null;

    const selectedClientFromList = useMemo(() => {
        if (!selectedClientIdNum) return undefined;
        return clientsResponse?.clients?.find(
            (c) => c.id === selectedClientIdNum,
        );
    }, [clientsResponse?.clients, selectedClientIdNum]);

    const { data: propertyPages, isPending: isPropertyAddressesPending } =
        useGetAllPropertyAddresses(selectedClientIdNum, undefined);
    const { data: profileData, refetch: refetchProfileData } =
        useGetProfileData();
    const profileDateFormat = profileData?.regional_settings?.date_format;
    const addPropertyMutation = useAddPropertyAddress();

    const propertyOptions = (propertyPages?.addresses ?? []).map(
        propertyAddressToSelectOption,
    );

    const mergedPaymentTermCatalog = useMemo(
        () => workSettings?.invoices?.payment_terms ?? [],
        [workSettings?.invoices?.payment_terms],
    );

    const settingsDefaultPaymentTermId = useMemo(
        () =>
            resolveSettingsDefaultPaymentTermId(
                workSettings?.invoices,
                isCommercialClientFromListItem(selectedClientFromList),
                mergedPaymentTermCatalog,
            ),
        [
            selectedClientFromList,
            workSettings?.invoices,
            mergedPaymentTermCatalog,
        ],
    );

    const clientDefaultPaymentTermId = useMemo(() => {
        if (selectedClientFromList == null) return undefined;
        return readClientDefaultPaymentTermIdFromListItem(
            selectedClientFromList,
        );
    }, [selectedClientFromList]);

    const propertyAddressInList = useMemo(
        () =>
            normalizedAddressIds.length > 0 &&
            normalizedAddressIds.every((id) =>
                propertyOptions.some((o) => o.value === id),
            ),
        [normalizedAddressIds, propertyOptions],
    );

    const showClientPropertyLineSkeleton =
        Boolean(
            clientId &&
            normalizedAddressIds.length > 0 &&
            !forceShowClientPropertySelects &&
            selectedClientIdNum != null,
        ) &&
        !propertyAddressInList &&
        isPropertyAddressesPending;

    const nextInvoiceNumberInFlightRef = useRef(false);
    const nextInvoiceNumberRequestedRef = useRef(false);

    const { data: usersResponse } = useGetAllTeamMembers();

    const salespersonOptions = useMemo(
        () =>
            (usersResponse ?? []).map((u: any) => ({
                value: String(u.id),
                text: u.name?.trim() || u.email || String(u.id),
            })),
        [usersResponse],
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

    const editHydratedRef = useRef(false);
    const similarHydratedRef = useRef(false);
    const editPaymentTermIdRef = useRef<number | null>(null);
    const editPaymentTermNameRef = useRef<string>("");
    const editHydratedClientIdRef = useRef<string | null>(null);
    const lastAutoPaymentTermClientIdRef = useRef<string | null>(null);
    /** True until user picks a payment term or we apply the settings-backed default. */
    const paymentTermAwaitingDefaultRef = useRef(true);
    const customFieldsHydrationKeyRef = useRef<string | null>(null);

    const customFieldsHydrationKey = useMemo(() => {
        const ids = invoiceCustomFieldDefinitions.map((f) => f.id).join(",");
        if (!isEditMode || !invoiceId) return `create:${ids}`;
        return `edit:${invoiceId}:${ids}`;
    }, [isEditMode, invoiceId, invoiceCustomFieldDefinitions]);

    const hydrateCustomFieldValues = (
        values: typeof initialInvoiceCustomFields,
    ) => {
        applyCustomFieldFormValues(
            setValue,
            "custom_fields",
            invoiceCustomFieldDefinitions,
            values,
        );
    };
    useEffect(() => {
        editHydratedRef.current = false;
        similarHydratedRef.current = false;
        setSimilarHydrateReady(!hasSourceInvoice);
        editPaymentTermIdRef.current = null;
        editPaymentTermNameRef.current = "";
        editHydratedClientIdRef.current = null;
        lastAutoPaymentTermClientIdRef.current = null;
        paymentTermAwaitingDefaultRef.current = true;
        customFieldsHydrationKeyRef.current = null;
        setNotes([]);
        setStalePaymentTermSnapshot(null);
        setStaleTaxSnapshot(null);
        if (!isEditMode) {
            reset(buildEmptyDefaults());
        }
    }, [hasSourceInvoice, invoiceId, isEditMode, sourceInvoiceId, reset]);

    useEffect(() => {
        nextInvoiceNumberRequestedRef.current = false;
    }, [isEditMode, invoiceId]);

    useEffect(() => {
        if (!clientId) {
            setValue("address_ids", []);
            setSelectedPropertyText(null);
        }
    }, [clientId, setValue]);

    useEffect(() => {
        if (
            clientId &&
            normalizedAddressIds.length > 0 &&
            forceShowClientPropertySelects
        ) {
            setForceShowClientPropertySelects(false);
        }
    }, [clientId, normalizedAddressIds.length, forceShowClientPropertySelects]);

    useEffect(() => {
        if (!isEditMode || !resolvedEditDueDate) return;
        const paymentTerms = getValues("payment_terms");
        const isCustomDueDate = isInvoiceCustomDatePaymentTermSelected({
            paymentTermsFormValue: paymentTerms,
            catalog: mergedPaymentTermCatalog,
            stalePaymentTermLabel: stalePaymentTermSnapshot?.label,
            editPaymentTermId: editPaymentTermIdFromShow,
        });
        if (!isCustomDueDate) {
            if (getValues("due_date")) {
                setValue("due_date", "", { shouldDirty: false });
            }
            return;
        }
        if (getValues("due_date") !== resolvedEditDueDate) {
            setValue("due_date", resolvedEditDueDate, { shouldDirty: false });
        }
    }, [
        isEditMode,
        resolvedEditDueDate,
        mergedPaymentTermCatalog,
        stalePaymentTermSnapshot?.label,
        editPaymentTermIdFromShow,
        getValues,
        setValue,
    ]);

    const loadNextInvoiceNumber = async ({
        force = false,
        showErrorToast = false,
    }: {
        force?: boolean;
        showErrorToast?: boolean;
    } = {}) => {
        if (nextInvoiceNumberInFlightRef.current) return;

        const currentNumber = getValues("invoice_number").trim();
        if (!force && currentNumber !== "") {
            nextInvoiceNumberRequestedRef.current = true;
            return;
        }

        nextInvoiceNumberInFlightRef.current = true;
        try {
            const next = await fetchNextInvoiceNumber();
            const latestNumber = getValues("invoice_number").trim();
            if (force || latestNumber === "") {
                setValue("invoice_number", next, {
                    shouldDirty: force,
                    shouldTouch: force,
                });
                clearErrors("invoice_number");
            }
            nextInvoiceNumberRequestedRef.current = true;
        } catch {
            if (showErrorToast) {
                toast.error(
                    formatMessage({
                        id: "invoices.form.fetchNextNumberFailed",
                    }),
                );
            }
        } finally {
            nextInvoiceNumberInFlightRef.current = false;
        }
    };

    useEffect(() => {
        if (isEditMode || nextInvoiceNumberRequestedRef.current) return;
        if (hasSourceInvoice && !similarHydratedRef.current) return;
        if (getValues("invoice_number").trim() !== "") {
            nextInvoiceNumberRequestedRef.current = true;
            return;
        }
        void loadNextInvoiceNumber();
    }, [getValues, hasSourceInvoice, isEditMode]);

    useEffect(() => {
        return () => {
            noteObjectUrlsRef.current.forEach((url) =>
                URL.revokeObjectURL(url),
            );
        };
    }, []);

    useEffect(() => {
        if (invoiceCustomFieldDefinitions.length === 0) {
            setValue("custom_fields", {});
            customFieldsHydrationKeyRef.current = "empty";
            return;
        }
        if (customFieldsHydrationKeyRef.current === customFieldsHydrationKey)
            return;
        hydrateCustomFieldValues(initialInvoiceCustomFields);
        customFieldsHydrationKeyRef.current = customFieldsHydrationKey;
    }, [
        customFieldsHydrationKey,
        initialInvoiceCustomFields,
        invoiceCustomFieldDefinitions.length,
        setValue,
        invoiceCustomFieldDefinitions,
    ]);

    useEffect(() => {
        if (!isEditMode || !invoiceShowBundle?.raw || editHydratedRef.current) {
            return;
        }
        const raw = invoiceShowBundle.raw;
        const customFields = buildInitialCustomFieldFormValues(
            invoiceCustomFieldDefinitions,
            raw.custom_fields,
        );

        const client =
            raw.client != null &&
            typeof raw.client === "object" &&
            !Array.isArray(raw.client)
                ? (raw.client as Record<string, unknown>)
                : undefined;
        const address =
            raw.address != null &&
            typeof raw.address === "object" &&
            !Array.isArray(raw.address)
                ? (raw.address as Record<string, unknown>)
                : undefined;

        const paymentSnap = parsePaymentTermSnapshotFromShowRaw(raw);
        const taxSelectId = readInvoiceTaxSelectIdFromShowRaw(raw);
        const hydratedPaymentTermId =
            paymentSnap?.id ??
            (raw.payment_term_id != null
                ? Number.parseInt(String(raw.payment_term_id), 10)
                : null);
        editPaymentTermIdRef.current =
            hydratedPaymentTermId != null &&
            Number.isFinite(hydratedPaymentTermId) &&
            hydratedPaymentTermId > 0
                ? hydratedPaymentTermId
                : null;
        const paymentTermName = readPaymentTermNameFromShowRaw(raw);
        editPaymentTermNameRef.current = paymentTermName;
        const hydratedPaymentTermLabel =
            paymentTermName || (paymentSnap?.label ?? "").trim() || "";
        const hydrateCustomDueDate = isInvoiceCustomDatePaymentTermSelected({
            paymentTermsFormValue: hydratedPaymentTermLabel,
            catalog: mergedPaymentTermCatalog,
            stalePaymentTermLabel: paymentSnap?.label ?? null,
            editPaymentTermId: hydratedPaymentTermId,
        });

        reset({
            subject: readInvoiceSubjectFromShowRaw(raw),
            client_id:
                raw.customer_id != null
                    ? String(raw.customer_id)
                    : raw.client_id != null
                      ? String(raw.client_id)
                      : client?.id != null
                        ? String(client.id)
                        : "",
            address_ids: normalizeInvoiceAddressIdsFromApi(
                raw.address_ids ?? raw.addresses ?? address?.id,
            ),
            invoice_number: String(
                raw.number ?? raw.invoice_number ?? "",
            ).replace(/\D/g, ""),
            job_id: raw.job_id != null ? String(raw.job_id) : "",
            issued_date: readInvoiceIssueDateFromShowRaw(raw),
            due_date: hydrateCustomDueDate
                ? resolvedEditDueDate || readInvoiceDueDateFromShowRaw(raw)
                : "",
            user_id: readInvoiceUserIdFromShowRaw(raw),
            payment_terms: hydratedPaymentTermLabel,
            set_payment_term_as_default: false,
            custom_fields: customFields,
            contract_disclaimer: String(raw.contract_disclaimer ?? ""),
            show_discount: readInvoiceShowDiscountFromShowRaw(raw),
            discount_type: readInvoiceDiscountTypeFromShowRaw(raw),
            show_tax: readInvoiceShowTaxFromShowRaw(raw),
            discount_amount: readInvoiceDiscountAmountFromShowRaw(raw),
            tax_amount: taxSelectId,
            show_client_message_block:
                readInvoiceClientMessageBlockFromShowRaw(raw),
            client_message: String(raw.client_message ?? ""),
            show_contract_block: readInvoiceContractBlockFromShowRaw(raw),
            type: readInvoiceTypeFromShowRaw(raw),
        });
        setIsTaxSectionOpen(
            readInvoiceShowTaxFromShowRaw(raw) || taxSelectId > 0,
        );
        setTaxSectionOptedOut(
            !readInvoiceShowTaxFromShowRaw(raw) && taxSelectId <= 0,
        );
        setTaxSectionError(null);
        hydrateCustomFieldValues(customFields);
        customFieldsHydrationKeyRef.current = customFieldsHydrationKey;

        const clientName = client
            ? [client.first_name, client.last_name]
                  .filter((part) => part != null && String(part).trim() !== "")
                  .join(" ")
                  .trim() ||
              String(client.company_name ?? client.name ?? "").trim() ||
              null
            : null;
        setSelectedClientName(clientName);

        setSelectedPropertyText(null);
        setForceShowClientPropertySelects(false);

        const notesRaw = raw.notes;
        if (Array.isArray(notesRaw)) {
            setNotes(
                notesRaw.map((n) => {
                    const mapped = mapNoteApiToNote(n as NoteApi);
                    return {
                        id: mapped.id,
                        content: mapped.content,
                        attachments: mapped.attachments?.map((a) => ({
                            id: a.id,
                            url: a.url,
                            name: a.name ?? "",
                            size: a.size,
                        })),
                        related_links: mapped.related_links,
                    };
                }),
            );
        } else if (typeof notesRaw === "string" && notesRaw.trim()) {
            setNotes([{ id: crypto.randomUUID(), content: notesRaw.trim() }]);
        } else {
            setNotes([]);
        }

        setServiceItems(readInvoiceServiceItemsFromShowRaw(raw));

        const parsedHub = parseClientHubVisibilityFromRaw(raw.client_view);
        if (parsedHub) setClientView(parsedHub);

        const hydratedClientId =
            raw.customer_id != null
                ? String(raw.customer_id)
                : raw.client_id != null
                  ? String(raw.client_id)
                  : client?.id != null
                    ? String(client.id)
                    : "";
        if (hydratedClientId) {
            editHydratedClientIdRef.current = hydratedClientId;
            lastAutoPaymentTermClientIdRef.current = hydratedClientId;
        }

        editHydratedRef.current = true;
        paymentTermAwaitingDefaultRef.current = false;
    }, [
        isEditMode,
        invoiceShowBundle?.raw,
        editInvoiceFromState,
        resolvedEditDueDate,
        mergedPaymentTermCatalog,
        reset,
        invoiceCustomFieldDefinitions,
        customFieldsHydrationKey,
    ]);

    useEffect(() => {
        if (
            !hasSourceInvoice ||
            !invoiceShowBundle?.raw ||
            similarHydratedRef.current
        ) {
            return;
        }

        const raw = invoiceShowBundle.raw;
        const paymentSnap = parsePaymentTermSnapshotFromShowRaw(raw);
        const hydratedPaymentTermId =
            paymentSnap?.id ??
            (raw.payment_term_id != null
                ? Number.parseInt(String(raw.payment_term_id), 10)
                : null);
        const paymentTermName = readPaymentTermNameFromShowRaw(raw);
        const hydratedPaymentTermLabel =
            paymentTermName || (paymentSnap?.label ?? "").trim() || "";
        const hydrateCustomDueDate = isInvoiceCustomDatePaymentTermSelected({
            paymentTermsFormValue: hydratedPaymentTermLabel,
            catalog: mergedPaymentTermCatalog,
            stalePaymentTermLabel: paymentSnap?.label ?? null,
            editPaymentTermId: hydratedPaymentTermId,
        });

        const hydrated = buildInvoiceSimilarCreateHydrateState(
            raw,
            invoiceCustomFieldDefinitions,
            {
                hydrateCustomDueDate,
                dueDate: hydrateCustomDueDate
                    ? readInvoiceDueDateFromShowRaw(raw)
                    : undefined,
            },
        );

        reset(hydrated.formValues);
        setIsTaxSectionOpen(hydrated.isTaxSectionOpen);
        setTaxSectionOptedOut(hydrated.taxSectionOptedOut);
        setTaxSectionError(null);
        hydrateCustomFieldValues(hydrated.formValues.custom_fields);
        customFieldsHydrationKeyRef.current = customFieldsHydrationKey;
        setSelectedClientName(hydrated.selectedClientName);
        setSelectedPropertyText(null);
        setForceShowClientPropertySelects(false);
        setNotes([]);
        setServiceItems(hydrated.serviceItems);

        const parsedHub = parseClientHubVisibilityFromRaw(raw.client_view);
        if (parsedHub) setClientView(parsedHub);

        editPaymentTermIdRef.current = hydrated.editPaymentTermId;
        editPaymentTermNameRef.current = hydrated.editPaymentTermName;
        if (hydrated.hydratedClientId) {
            editHydratedClientIdRef.current = hydrated.hydratedClientId;
            lastAutoPaymentTermClientIdRef.current = hydrated.hydratedClientId;
        }
        setStalePaymentTermSnapshot(hydrated.stalePaymentTermSnapshot);
        setStaleTaxSnapshot(hydrated.staleTaxSnapshot);

        similarHydratedRef.current = true;
        setSimilarHydrateReady(true);
        paymentTermAwaitingDefaultRef.current = false;
        nextInvoiceNumberRequestedRef.current = false;
        void loadNextInvoiceNumber();
    }, [
        customFieldsHydrationKey,
        hasSourceInvoice,
        hydrateCustomFieldValues,
        invoiceCustomFieldDefinitions,
        invoiceShowBundle?.raw,
        loadNextInvoiceNumber,
        mergedPaymentTermCatalog,
        reset,
    ]);

    useEffect(() => {
        if (!isEditMode || normalizedAddressIds.length === 0) return;
        const names = resolveAddressNamesFromPropertyOptions(
            normalizedAddressIds,
            propertyOptions,
            propertyPages?.addresses ?? [],
        );
        if (names.length === 0) return;
        setSelectedPropertyText(names.join(" · "));
    }, [
        isEditMode,
        normalizedAddressIds,
        propertyOptions,
        propertyPages?.addresses,
    ]);

    useEffect(() => {
        if ((!isEditMode && !hasSourceInvoice) || !invoiceShowBundle?.raw) {
            setStalePaymentTermSnapshot(null);
            setStaleTaxSnapshot(null);
            return;
        }
        const raw = invoiceShowBundle.raw;
        setStalePaymentTermSnapshot(
            parsePaymentTermSnapshotFromShowRaw(raw) ?? null,
        );
        setStaleTaxSnapshot(readInvoiceTaxSnapshotFromShowRaw(raw) ?? null);
    }, [hasSourceInvoice, isEditMode, invoiceShowBundle?.raw]);

    const createCatalogProductMutation = useCreateSettingsProductService(
        (data) => {
            const created = getProductServiceItemFromMutationResponse(data);
            const pendingFlow = pendingCreatedProductFlow;
            const savedSettingsPayload = createCatalogProductPayloadRef.current;
            if (!created || !pendingFlow) {
                toast.error(
                    formatMessage({ id: "productsServices.errorLoading" }),
                );
                return;
            }
            const nextLinePayload = createdProductToLineItemPayload(created, {
                ...pendingFlow.draft,
                title:
                    savedSettingsPayload?.name?.trim() ||
                    pendingFlow.draft.title.trim() ||
                    pendingFlow.draft.name.trim(),
                name:
                    savedSettingsPayload?.name?.trim() ||
                    pendingFlow.draft.name.trim(),
                description:
                    savedSettingsPayload?.description ??
                    pendingFlow.draft.description,
                unitPrice:
                    savedSettingsPayload?.unit_price ??
                    pendingFlow.draft.unitPrice,
                unitCost:
                    savedSettingsPayload?.cost ?? pendingFlow.draft.unitCost,
                markupPercent:
                    savedSettingsPayload?.markup ??
                    pendingFlow.draft.markupPercent,
            });
            applyServiceItemPayload(nextLinePayload, pendingFlow.editingItem);
            setCreateCatalogProductApiErrors(null);
            setPendingCreatedProductFlow(null);
            setIsCreateCatalogProductModalOpen(false);
            createCatalogProductPayloadRef.current = null;
        },
        (err: unknown) => {
            const errors = (
                err as { response?: { data?: { errors?: unknown } } }
            )?.response?.data?.errors;
            if (errors && typeof errors === "object") {
                setCreateCatalogProductApiErrors(
                    errors as Record<string, string[]>,
                );
            }
        },
    );

    const formMainVisible =
        !isEditMode ||
        !invoiceId ||
        (!isInvoiceEditLoading &&
            !isInvoiceEditError &&
            invoiceShowBundle != null);

    const formScrollRef = useBoundedScrollRootRef(formMainVisible);
    useMobileKeyboardFocusGuard({
        enabled: isMobile,
        rootRef: formScrollRef,
    });

    const handleBack = useCallback(() => {
        navigate("/invoices");
    }, [navigate]);

    useEffect(() => {
        if (isEditMode) return;
        if (searchParams.get("from_job") === "1") return;
        const jobFromQuery =
            searchParams.get("job_id") ?? searchParams.get("jobId");
        if (jobFromQuery?.trim()) {
            setValue("job_id", jobFromQuery.trim());
        }
    }, [isEditMode, searchParams, setValue]);

    const isSaving =
        createInvoiceMutation.isPending ||
        updateInvoiceMutation.isPending ||
        isSendSaving;

    useEffect(() => {
        if (isEditMode) return;
        const subject = workSettings?.invoices?.invoice_subject?.trim() || "";
        if (subject && !getValues("subject")?.trim()) {
            setValue("subject", subject.slice(0, 100));
        }
    }, [isEditMode, workSettings, getValues, setValue]);

    const applyDefaultPaymentTermForClient = useCallback(
        (forClientId: string | null) => {
            const terms = mergedPaymentTermCatalog;
            if (terms.length === 0) return;

            const listClient =
                forClientId != null
                    ? clientsResponse?.clients?.find(
                          (c) => String(c.id) === forClientId,
                      )
                    : undefined;

            const clientDefaultFromList =
                listClient != null
                    ? readClientDefaultPaymentTermIdFromListItem(listClient)
                    : null;

            const needsSettingsDefault =
                forClientId == null || clientDefaultFromList == null;
            if (needsSettingsDefault && !workSettings?.invoices) return;

            const commercial =
                forClientId != null &&
                isCommercialClientFromListItem(listClient);

            const paymentTermName = resolvePaymentTermNameForClientChange({
                clientDefaultPaymentTermId: forClientId
                    ? clientDefaultFromList
                    : null,
                invoicesSettings: workSettings?.invoices,
                isCommercialClient: commercial,
                catalog: terms,
            });

            if (paymentTermName) {
                setValue("payment_terms", paymentTermName);
                setValue("set_payment_term_as_default", false);
                setStalePaymentTermSnapshot(null);
                paymentTermAwaitingDefaultRef.current = false;
                if (
                    !isInvoiceCustomDatePaymentTermSelected({
                        paymentTermsFormValue: paymentTermName,
                        catalog: terms,
                    })
                ) {
                    setValue("due_date", "");
                    clearErrors("due_date");
                }
            }
        },
        [
            mergedPaymentTermCatalog,
            clientsResponse?.clients,
            workSettings?.invoices,
            setValue,
            clearErrors,
        ],
    );

    const handlePaymentTermUserChange = useCallback(() => {
        paymentTermAwaitingDefaultRef.current = false;
        setStalePaymentTermSnapshot(null);
    }, []);

    const resolveExpectedPaymentTermNameForClient = useCallback(
        (forClientId: string | null): string => {
            if (mergedPaymentTermCatalog.length === 0) return "";

            const listClient =
                forClientId != null
                    ? clientsResponse?.clients?.find(
                          (c) => String(c.id) === forClientId,
                      )
                    : undefined;
            const clientDefaultFromList =
                listClient != null
                    ? readClientDefaultPaymentTermIdFromListItem(listClient)
                    : null;
            const commercial =
                forClientId != null &&
                isCommercialClientFromListItem(listClient);

            return (
                resolvePaymentTermNameForClientChange({
                    clientDefaultPaymentTermId: forClientId
                        ? clientDefaultFromList
                        : null,
                    invoicesSettings: workSettings?.invoices,
                    isCommercialClient: commercial,
                    catalog: mergedPaymentTermCatalog,
                }) ?? ""
            );
        },
        [
            mergedPaymentTermCatalog,
            clientsResponse?.clients,
            workSettings?.invoices,
        ],
    );

    useEffect(() => {
        if (isEditMode) return;
        if (!isWorkSettingsLoaded) return;
        if (mergedPaymentTermCatalog.length === 0) return;

        const forClientId = clientId?.trim() || null;
        const current = getValues("payment_terms")?.trim() ?? "";

        if (!forClientId) {
            if (lastAutoPaymentTermClientIdRef.current !== null) {
                lastAutoPaymentTermClientIdRef.current = null;
                paymentTermAwaitingDefaultRef.current = true;
            }
            if (paymentTermAwaitingDefaultRef.current || !current) {
                applyDefaultPaymentTermForClient(null);
            }
            return;
        }

        const listClient = clientsResponse?.clients?.find(
            (c) => String(c.id) === forClientId,
        );
        const clientDefaultFromList =
            listClient != null
                ? readClientDefaultPaymentTermIdFromListItem(listClient)
                : null;
        if (clientDefaultFromList == null && !workSettings?.invoices) return;

        const expectedName =
            resolveExpectedPaymentTermNameForClient(forClientId);
        const clientChanged =
            lastAutoPaymentTermClientIdRef.current !== forClientId;
        const shouldApply =
            paymentTermAwaitingDefaultRef.current ||
            !current ||
            clientChanged ||
            (expectedName !== "" && current !== expectedName);

        if (shouldApply && expectedName) {
            applyDefaultPaymentTermForClient(forClientId);
            lastAutoPaymentTermClientIdRef.current = forClientId;
        } else if (!shouldApply) {
            paymentTermAwaitingDefaultRef.current = false;
        }
    }, [
        isEditMode,
        isWorkSettingsLoaded,
        clientId,
        mergedPaymentTermCatalog,
        workSettings?.invoices,
        clientsResponse?.clients,
        getValues,
        applyDefaultPaymentTermForClient,
        resolveExpectedPaymentTermNameForClient,
    ]);

    useEffect(() => {
        if (!isEditMode) return;
        if (!clientId || !/^\d+$/.test(clientId)) return;
        if (clientId === editHydratedClientIdRef.current) return;
        if (mergedPaymentTermCatalog.length === 0) return;
        if (!isWorkSettingsLoaded) return;

        const listClient = clientsResponse?.clients?.find(
            (c) => String(c.id) === clientId,
        );
        const clientDefaultFromList =
            listClient != null
                ? readClientDefaultPaymentTermIdFromListItem(listClient)
                : null;
        if (clientDefaultFromList == null && !workSettings?.invoices) return;

        const expectedName = resolveExpectedPaymentTermNameForClient(clientId);
        const current = getValues("payment_terms")?.trim() ?? "";
        const clientChanged =
            lastAutoPaymentTermClientIdRef.current !== clientId;

        if (
            !clientChanged &&
            lastAutoPaymentTermClientIdRef.current === clientId &&
            expectedName &&
            current === expectedName
        ) {
            return;
        }

        if (expectedName) {
            applyDefaultPaymentTermForClient(clientId);
            lastAutoPaymentTermClientIdRef.current = clientId;
        }
    }, [
        isEditMode,
        isWorkSettingsLoaded,
        clientId,
        mergedPaymentTermCatalog,
        workSettings?.invoices,
        clientsResponse?.clients,
        getValues,
        applyDefaultPaymentTermForClient,
        resolveExpectedPaymentTermNameForClient,
    ]);

    const getClientDisplayName = useCallback(
        (id: number) => {
            const client = clientsResponse?.clients?.find((c) => c.id === id);
            if (!client) return null;
            const parts = [client.first_name, client.last_name]
                .map((part) => (part != null ? String(part).trim() : ""))
                .filter(Boolean);
            const fullName = parts.join(" ").trim();
            return fullName || client.company_name?.trim() || null;
        },
        [clientsResponse?.clients],
    );

    const resolveJobsModalCancelPath = useCallback(() => {
        const jobFromQuery =
            searchParams.get("job_id") ?? searchParams.get("jobId");
        if (jobFromQuery?.trim() && /^\d+$/.test(jobFromQuery.trim())) {
            return `/jobs/${jobFromQuery.trim()}`;
        }
        return "/invoices";
    }, [searchParams]);

    const {
        jobsModalOpen,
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
        resolveLinkedJobsFromJobIds,
        cancelJobsModal,
        removeJobSelection,
    } = useInvoiceJobSelectionFlow({
        isEditMode,
        setValue,
        setSelectedClientName,
        setSelectedPropertyText,
        setServiceItems,
        applyDefaultPaymentTermForClient,
        getClientDisplayName,
        propertyPages,
        setForceShowClientPropertySelects: setForceShowClientPropertySelects,
    });

    const serviceSubtotal = useMemo(
        () => computeInvoiceProductsSubtotal(serviceItems),
        [serviceItems],
    );

    const resetTaxAndDiscountFields = useCallback(() => {
        setValue("show_discount", false, { shouldDirty: true });
        setValue("discount_type", "0", { shouldDirty: true });
        setValue("discount_amount", 0, { shouldDirty: true });
        setValue("show_tax", false, { shouldDirty: true });
        setValue("tax_amount", 0, { shouldDirty: true });
        setIsTaxSectionOpen(false);
        setTaxSectionOptedOut(true);
        setTaxSectionError(null);
        setStaleTaxSnapshot(null);
        clearErrors(["tax_amount", "discount_type", "discount_amount"]);
    }, [clearErrors, setValue]);

    const handleClientChangeReset = useCallback(() => {
        lastAutoPaymentTermClientIdRef.current = null;
        paymentTermAwaitingDefaultRef.current = true;
        resetFormForClientChange();
        resetTaxAndDiscountFields();
        setValue("type", InvoiceTypeEnum.SimplifiedVatInvoice, {
            shouldDirty: true,
        });
    }, [resetFormForClientChange, resetTaxAndDiscountFields, setValue]);

    const handleJobsModalCancel = useCallback(() => {
        cancelJobsModal();
        navigate(resolveJobsModalCancelPath());
    }, [cancelJobsModal, navigate, resolveJobsModalCancelPath]);

    const handleEditClientProperty = useCallback(() => {
        resetClientPropertyForEdit();
        resetTaxAndDiscountFields();
        setPropertySelectResetKey((key) => key + 1);
        clearErrors("client_id");
        clearErrors("address_ids");
    }, [clearErrors, resetClientPropertyForEdit, resetTaxAndDiscountFields]);

    const closeVatModalAndRevertType = useCallback(() => {
        setIsVatModalOpen(false);
        setPendingVatClientId(null);
        // Syncfusion Dialog also fires `close` when we hide after a successful
        // confirm — skip the revert in that case so Vat Invoice stays selected.
        if (skipVatModalRevertRef.current) {
            skipVatModalRevertRef.current = false;
            return;
        }
        setValue("type", InvoiceTypeEnum.SimplifiedVatInvoice, {
            shouldDirty: true,
        });
    }, [setValue]);

    const handleInvoiceTypeChange = useCallback(
        async (type: InvoiceType) => {
            if (type !== InvoiceTypeEnum.VatInvoice) return;
            if (isCheckingClientVatRef.current) return;

            const rawClientId = clientId?.trim();
            const clientIdNum =
                rawClientId && /^\d+$/.test(rawClientId)
                    ? Number(rawClientId)
                    : null;
            if (clientIdNum == null) return;

            isCheckingClientVatRef.current = true;
            try {
                const client = clientsResponse?.clients.find(
                    (item) => item.id === clientIdNum,
                );
                const vatNumberRaw =
                    client?.vat_account_number ??
                    client?.vatAccountNumber ??
                    "";
                const hasVat = Boolean(vatNumberRaw?.trim());

                if (hasVat) {
                    setValue("type", InvoiceTypeEnum.VatInvoice, {
                        shouldDirty: true,
                    });
                    return;
                }

                // Keep Simplified selected until the user confirms a VAT number.
                setPendingVatClientId(clientIdNum);
                setIsVatModalOpen(true);
            } catch (error) {
                const message = getBackendErrorMessage(error);
                toast.error(
                    message ||
                        formatMessage({ id: "editClient.clientUpdatedFailed" }),
                );
            } finally {
                isCheckingClientVatRef.current = false;
            }
        },
        [
            clientId,
            clientsResponse?.clients,
            formatMessage,
            queryClient,
            setValue,
        ],
    );

    const handleVatModalConfirm = useCallback(
        (vatNumber: string) => {
            const clientIdNum = pendingVatClientId;
            if (clientIdNum == null) {
                setIsVatModalOpen(false);
                return;
            }

            updateVatMutation.mutate(
                { id: clientIdNum, vatAccountNumber: vatNumber },
                {
                    onSuccess: () => {
                        skipVatModalRevertRef.current = true;
                        setValue("type", InvoiceTypeEnum.VatInvoice, {
                            shouldDirty: true,
                        });
                        setIsVatModalOpen(false);
                        setPendingVatClientId(null);
                        void queryClient.invalidateQueries({
                            queryKey: ["clients", clientIdNum],
                        });
                        void queryClient.invalidateQueries({
                            queryKey: ["clients"],
                        });
                    },
                    onError: () => {
                        toast.error(
                            formatMessage({
                                id: "editClient.clientUpdatedFailed",
                            }),
                        );
                    },
                },
            );
        },
        [
            pendingVatClientId,
            updateVatMutation,
            queryClient,
            formatMessage,
            setValue,
        ],
    );

    const handleVatModalDecline = useCallback(() => {
        closeVatModalAndRevertType();
    }, [closeVatModalAndRevertType]);

    const resolvedJobsModalClientName = useMemo(() => {
        if (jobsModalClientName.trim()) return jobsModalClientName.trim();
        if (selectedClientName?.trim()) return selectedClientName.trim();
        if (selectedClientIdNum != null) {
            const fromList = getClientDisplayName(selectedClientIdNum);
            if (fromList?.trim()) return fromList.trim();
        }
        const fromOptions = clientOptions.find(
            (o) => o.value === clientId,
        )?.text;
        return fromOptions?.trim() || "";
    }, [
        clientId,
        clientOptions,
        getClientDisplayName,
        jobsModalClientName,
        selectedClientIdNum,
        selectedClientName,
    ]);

    useEffect(() => {
        if (isEditMode) return;
        if (searchParams.get("from_job") !== "1") return;

        const clientFromQuery = searchParams.get("client_id");
        if (!clientFromQuery?.trim() || !/^\d+$/.test(clientFromQuery.trim())) {
            return;
        }

        const jobFromQuery =
            searchParams.get("job_id") ?? searchParams.get("jobId");
        const addressFromQuery =
            searchParams.get("address_ids") ?? searchParams.get("property_id");
        const clientNameFromQuery = searchParams.get("client_name");

        handleFromJobViewPrefill({
            clientId: Number(clientFromQuery.trim()),
            clientName: clientNameFromQuery?.trim() || undefined,
            addressId:
                addressFromQuery?.trim() &&
                /^\d+$/.test(addressFromQuery.trim())
                    ? Number(addressFromQuery.trim())
                    : undefined,
            jobId:
                jobFromQuery?.trim() && /^\d+$/.test(jobFromQuery.trim())
                    ? Number(jobFromQuery.trim())
                    : undefined,
        });
    }, [handleFromJobViewPrefill, isEditMode, searchParams]);

    useEffect(() => {
        if (isEditMode || linkedJobs.length > 0) return;
        const raw = getValues("job_id")?.trim();
        if (!raw) return;
        const ids = raw
            .split(",")
            .map((part) => part.trim())
            .filter((part) => /^\d+$/.test(part));
        if (ids.length === 0) return;
        syncLinkedJobsToForm(resolveLinkedJobsFromJobIds(ids.map(Number)));
    }, [
        getValues,
        isEditMode,
        linkedJobs.length,
        resolveLinkedJobsFromJobIds,
        syncLinkedJobsToForm,
    ]);

    useEffect(() => {
        if (isEditMode || !clientId || !/^\d+$/.test(clientId)) return;
        if (clientId === editHydratedClientIdRef.current) return;

        const listClient = clientsResponse?.clients?.find(
            (c) => String(c.id) === clientId,
        );
        if (!listClient) return;

        const displayName = getClientDisplayName(Number(clientId));
        handleClientSelectedForJobs(Number(clientId), displayName ?? undefined);
    }, [
        isEditMode,
        clientId,
        clientsResponse?.clients,
        getClientDisplayName,
        handleClientSelectedForJobs,
    ]);

    const scrollContainer = () => formScrollRef.current;

    const scrollToProductSection = () => {
        scheduleScrollToFormError<AddInvoiceFormData>({
            preferProductSection: true,
            scrollContainer: scrollContainer(),
        });
    };

    const scrollToFirstFieldError = (
        fieldErrors?: import("react-hook-form").FieldErrors<AddInvoiceFormData>,
    ) => {
        scheduleScrollToFormError<AddInvoiceFormData>({
            fieldErrors: fieldErrors ?? errors,
            scrollContainer: scrollContainer(),
        });
    };

    const scrollToFinancialSummary = () => {
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                window.setTimeout(() => {
                    const target =
                        document.getElementById("invoice-tax-section-error") ??
                        document.getElementById("invoice-add-tax-btn") ??
                        document.getElementById("invoice-tax");
                    if (target) {
                        scrollElementIntoRouteContainer(target, {
                            behavior: "smooth",
                            block: "center",
                            scrollContainer: scrollContainer(),
                        });
                    }
                }, 120);
            });
        });
    };

    const applyProductValidationFromCollected = (
        productErrors: import("@/modules/invoices/invoice-create-payload").InvoiceProductValidationResult,
        options?: { scroll?: boolean },
    ): boolean => {
        const messageForKey = (key: InvoiceCreateValidationKey) =>
            formatMessage({ id: key });

        setProductSectionError(
            productErrors.sectionErrorKey
                ? messageForKey(productErrors.sectionErrorKey)
                : undefined,
        );
        const byId: Record<string, string> = {};
        for (const [id, key] of Object.entries(productErrors.itemErrorKeys)) {
            byId[id] = messageForKey(key);
        }
        setProductErrorsByItemId(byId);

        const hasErrors =
            Boolean(productErrors.sectionErrorKey) ||
            Object.keys(productErrors.itemErrorKeys).length > 0;
        if (hasErrors && options?.scroll !== false) scrollToProductSection();
        return !hasErrors;
    };

    const clearProductValidation = () => {
        setProductErrorsByItemId({});
        setProductSectionError(undefined);
        setProductModalFieldErrorsByItemId({});
    };

    const buildInvoiceValidationInput = (
        effectiveForm: AddInvoiceFormData,
        staleTaxForValidation: InvoiceSelectSnapshot | null = staleTaxSnapshot,
    ): import("@/modules/invoices/invoice-create-payload").BuildCreateInvoiceInput => {
        const selectedTaxId = Number(effectiveForm.tax_amount);
        const taxRatePercent = getTaxRatePercentForInvoiceCatalog(
            taxCatalog,
            selectedTaxId,
            staleTaxForValidation,
        );
        const selectedTax =
            taxRates.find((t) => t.id === selectedTaxId) ??
            taxCatalog.groups.find((g) => g.id === selectedTaxId) ??
            (staleTaxForValidation &&
            Number(staleTaxForValidation.id) === selectedTaxId
                ? { name: staleTaxForValidation.label }
                : undefined);

        return {
            form: effectiveForm,
            products: serviceItemsRef.current,
            taxRatePercent,
            taxRateName: selectedTax?.name,
            savedTaxJson: staleTaxForValidation?.savedTaxJson ?? null,
            taxCatalog,
            paymentTermCatalog: mergedPaymentTermCatalog,
            stalePaymentTermLabel: stalePaymentTermSnapshot?.label ?? null,
            editPaymentTermId: editPaymentTermIdFromShow,
            invoiceJobSelections,
            clientJobsCatalog,
        };
    };

    const applyAllInvoiceValidationErrors = (
        formData: AddInvoiceFormData,
        options?: {
            mergeFieldErrors?: import("react-hook-form").FieldErrors<AddInvoiceFormData>;
            scroll?: boolean;
        },
    ): boolean => {
        clearProductValidation();
        clearTaxSectionError();

        const taxSectionState = invoiceTaxSectionRef.current;
        const { effectiveForm, taxSectionActive } =
            resolveInvoiceEffectiveTaxForm(formData, {
                isTaxSectionOpen: taxSectionState.isTaxSectionOpen,
                taxSectionOptedOut: taxSectionState.taxSectionOptedOut,
                taxCatalog,
                staleTaxSnapshot: taxSectionState.staleTaxSnapshot,
            });
        const invoiceValidationInput = buildInvoiceValidationInput(
            effectiveForm,
            taxSectionState.staleTaxSnapshot,
        );
        const collected = collectInvoiceFormValidationErrors(
            invoiceValidationInput,
            {
                issuedDatePickerOpen,
                taxSectionActive,
                requireTaxSection: !isEditMode,
            },
        );

        const fieldErrors: import("react-hook-form").FieldErrors<AddInvoiceFormData> =
            {
                ...(options?.mergeFieldErrors ?? {}),
            };

        if (collected.clientProperty.length > 0) {
            setForceShowClientPropertySelects(true);
            for (const key of collected.clientProperty) {
                const message = formatMessage({ id: key });
                if (key === "invoices.form.validation.customerRequired") {
                    setError("client_id", { type: "manual", message });
                    fieldErrors.client_id = { type: "manual", message };
                } else {
                    setError("address_ids", { type: "manual", message });
                    fieldErrors.address_ids = { type: "manual", message };
                }
            }
        }

        if (collected.dueDate) {
            const message = formatMessage({ id: collected.dueDate });
            setError("due_date", { type: "manual", message });
            fieldErrors.due_date = { type: "manual", message };
        }

        if (collected.issuedDate) {
            const message = formatMessage({ id: collected.issuedDate });
            setError("issued_date", { type: "manual", message });
            fieldErrors.issued_date = { type: "manual", message };
        }

        if (collected.discount) {
            const message = formatMessage({ id: collected.discount });
            setError("discount_amount", { type: "manual", message });
            fieldErrors.discount_amount = { type: "manual", message };
        }

        if (collected.tax) {
            setTaxSectionValidationError(collected.tax);
            const message = formatMessage({ id: collected.tax });
            fieldErrors.tax_amount = { type: "manual", message };
        }

        applyProductValidationFromCollected(collected.products, {
            scroll: false,
        });

        const hasProductErrors =
            collected.products.sectionErrorKey != null ||
            Object.keys(collected.products.itemErrorKeys).length > 0;
        const hasFieldErrors = Object.keys(fieldErrors).length > 0;
        const hasErrors = hasFieldErrors || hasProductErrors;

        if (hasErrors && options?.scroll !== false) {
            if (hasFieldErrors) {
                scrollToFirstFieldError(fieldErrors);
            } else if (hasProductErrors) {
                scrollToProductSection();
            }
        }

        return !hasErrors;
    };

    const clearTaxSectionError = useCallback(() => {
        setTaxSectionError(null);
        clearErrors("tax_amount");
    }, [clearErrors]);

    useEffect(() => {
        const selectedTaxId = Math.trunc(Number(taxAmount)) || 0;
        if (
            isTaxSectionOpen &&
            isValidInvoiceTaxSelection(
                selectedTaxId,
                taxCatalog,
                staleTaxSnapshot,
            )
        ) {
            clearTaxSectionError();
        }
    }, [
        taxAmount,
        isTaxSectionOpen,
        taxCatalog,
        staleTaxSnapshot,
        clearTaxSectionError,
    ]);

    const handleSaveFormFieldErrors = useCallback(
        (
            fieldErrors: import("react-hook-form").FieldErrors<AddInvoiceFormData>,
        ) => {
            applyAllInvoiceValidationErrors(getValues(), {
                mergeFieldErrors: fieldErrors,
            });
        },
        [getValues],
    );

    const openTaxSection = useCallback(() => {
        setTaxSectionOptedOut(false);
        setIsTaxSectionOpen(true);
        setValue("show_tax", true, { shouldDirty: true, shouldValidate: true });
        clearTaxSectionError();
        setStaleTaxSnapshot(null);
        const defaultTaxId = resolveDefaultTaxIdFromCatalog(taxCatalog);
        setValue("tax_amount", defaultTaxId > 0 ? defaultTaxId : 0, {
            shouldDirty: true,
            shouldValidate: true,
        });
    }, [clearTaxSectionError, setValue, taxCatalog]);

    const closeTaxSection = useCallback(() => {
        setTaxSectionOptedOut(true);
        setIsTaxSectionOpen(false);
        setValue("show_tax", false, {
            shouldDirty: true,
            shouldValidate: true,
        });
        setValue("tax_amount", 0, { shouldDirty: true, shouldValidate: true });
        clearTaxSectionError();
        setStaleTaxSnapshot(null);
    }, [clearTaxSectionError, setValue]);

    const setTaxSectionDisplayError = useCallback(
        (message: string, errorType: "manual" | "server" = "manual") => {
            const trimmed = message.trim();
            if (!trimmed) return;

            setTaxSectionError(trimmed);
            setError("tax_amount", {
                type: errorType,
                message: trimmed,
            });
            scrollToFinancialSummary();
        },
        [setError],
    );

    const setTaxSectionApiError = useCallback(
        (message: string) => {
            const trimmed = message.trim();
            if (!trimmed) return;

            if (isTaxSectionOpen) {
                setValue("show_tax", true, { shouldDirty: true });
            } else {
                setIsTaxSectionOpen(false);
                setTaxSectionOptedOut(true);
                setValue("show_tax", false, { shouldDirty: true });
            }
            setTaxSectionDisplayError(trimmed, "server");
        },
        [isTaxSectionOpen, setTaxSectionDisplayError, setValue],
    );

    const setTaxSectionValidationError = useCallback(
        (
            validationKey: InvoiceTaxValidationKey = "invoices.form.validation.taxRequired",
        ) => {
            setTaxSectionDisplayError(
                formatMessage({ id: validationKey }),
                "manual",
            );
            if (isTaxSectionOpen) {
                setTaxSectionOptedOut(false);
                setValue("show_tax", true, {
                    shouldDirty: true,
                    shouldValidate: true,
                });
            }
        },
        [formatMessage, isTaxSectionOpen, setTaxSectionDisplayError, setValue],
    );

    const handleInvoiceApiErrors = (error: unknown) => {
        pendingSendEmailNavigationRef.current = false;
        skipListNavigationAfterSendSaveRef.current = false;
        clearInvoiceSendSavePending();
        const taxApiMessages = collectInvoiceTaxApiErrorMessages(error);
        let displayedTaxApiMessage: string | undefined;

        if (taxApiMessages.length > 0) {
            displayedTaxApiMessage = taxApiMessages[0];
            setTaxSectionApiError(displayedTaxApiMessage);
        } else {
            const apiErrors = getBackendValidationErrors(error);
            const hasTaxField =
                apiErrors != null &&
                Object.keys(apiErrors).some(isInvoiceTaxApiField);
            if (hasTaxField) {
                const fallback = getBackendErrorMessage(error)?.trim();
                if (fallback) {
                    displayedTaxApiMessage = fallback;
                    setTaxSectionApiError(fallback);
                }
            }
        }

        const taxApiMessageSet = new Set([
            ...taxApiMessages,
            ...(displayedTaxApiMessage ? [displayedTaxApiMessage] : []),
        ]);

        setProductErrorsByItemId(
            mapProductErrorsToServiceItemIds(error, serviceItems),
        );
        const productIdx = getFirstProductErrorIndex(error);
        const apiErrors = getBackendValidationErrors(error);
        const invoiceNumberErr =
            (Array.isArray(apiErrors?.number)
                ? apiErrors?.number[0]
                : apiErrors?.number) ??
            (Array.isArray(apiErrors?.invoice_number)
                ? apiErrors?.invoice_number[0]
                : apiErrors?.invoice_number);

        const { applied, unmappedMessages } =
            setFormErrorsFromBackendDetailed<AddInvoiceFormData>({
                error,
                setError,
                skipUnmappedFields: true,
                ignoreKeyPredicate: (key) =>
                    /^products\.\d+\./.test(key) ||
                    /^products_and_services\.\d+\./.test(key) ||
                    isInvoiceTaxApiField(key),
                fieldMap: {
                    title: "subject",
                    subject: "subject",
                    number: "invoice_number",
                    invoice_number: "invoice_number",
                    client_id: "client_id",
                    address_id: "address_ids",
                    address_ids: "address_ids",
                    job_id: "job_id",
                    user_id: "user_id",
                    issue_date: "issued_date",
                    issued_date: "issued_date",
                    due_date: "due_date",
                    set_payment_term_as_default: "set_payment_term_as_default",
                    payment_term_id: "payment_terms",
                    payment_terms: "payment_terms",
                    tax_amount: "tax_amount",
                    discount_type: "discount_type",
                    discount_value: "discount_amount",
                    client_message: "client_message",
                    contract_disclaimer: "contract_disclaimer",
                },
            });

        if (typeof invoiceNumberErr === "string" && invoiceNumberErr.trim()) {
            setError("invoice_number", {
                type: "server",
                message: formatMessage({
                    id: "invoices.form.validation.invoiceNumberUnique",
                }),
            });
        }

        let openedProductModal = false;
        if (productIdx != null && serviceItems[productIdx]) {
            const nested = extractProductIndexFieldErrors(error, productIdx);
            if (nested && Object.keys(nested).length > 0) {
                const item = serviceItems[productIdx];
                setProductModalFieldErrorsByItemId((prev) => ({
                    ...prev,
                    [item.id]: wrapFieldErrorsAsAxiosShape(nested),
                }));
                setEditingServiceItem(item);
                setIsAddServiceModalOpen(true);
                openedProductModal = true;
                scheduleScrollToProductModalQty();
            }
        }

        if (productIdx != null && !openedProductModal) {
            scrollToProductSection();
        } else if (applied || invoiceNumberErr) {
            scheduleScrollToFormError<AddInvoiceFormData>({
                fieldErrors: invoiceNumberErr
                    ? {
                          invoice_number: {
                              type: "server",
                              message: formatMessage({
                                  id: "invoices.form.validation.invoiceNumberUnique",
                              }),
                          },
                      }
                    : undefined,
                scrollContainer: scrollContainer(),
            });
        }

        unmappedMessages
            .filter((msg) => !taxApiMessageSet.has(msg))
            .forEach((msg) => toast.error(msg));
        if (
            !applied &&
            unmappedMessages.filter((msg) => !taxApiMessageSet.has(msg))
                .length === 0 &&
            productIdx == null &&
            !displayedTaxApiMessage &&
            !(typeof invoiceNumberErr === "string" && invoiceNumberErr.trim())
        ) {
            const fallback = getBackendErrorMessage(error);
            if (fallback) toast.error(fallback);
        }
    };

    /**
     * When a Vat Invoice submit fails because the client has no VAT number,
     * open the VAT-entry modal instead of showing a generic field error.
     * Returns true when the VAT flow was triggered.
     */
    const maybeHandleMissingClientVatError = (
        error: unknown,
        clientId: number | null,
    ): boolean => {
        if (clientId == null) return false;
        const apiErrors = getBackendValidationErrors(error);
        if (!apiErrors) return false;
        const hasVatError = Object.keys(apiErrors).some(
            (key) => key === "client_vat_number",
        );
        if (!hasVatError) return false;
        setPendingVatClientId(clientId);
        setIsVatModalOpen(true);
        return true;
    };

    const submitInvoiceCore = (
        formData: AddInvoiceFormData,
        saveIntent: InvoiceSaveIntent,
        sendEmail?: SendInvoiceEmailPayload,
    ) => {
        const mutationFormData = buildInvoiceMutationFormData(
            formData,
            saveIntent,
            sendEmail,
        );
        if (!mutationFormData) {
            pendingSendEmailNavigationRef.current = false;
            skipListNavigationAfterSendSaveRef.current = false;
            clearInvoiceSendSavePending();
            return;
        }

        saveIntentRef.current = saveIntent;

        const mutationErrorHandler = {
            onError: (error: unknown) => {
                clearInvoiceSendSavePending();
                const rawClientId = formData.client_id?.trim();
                const clientIdNum =
                    rawClientId && /^\d+$/.test(rawClientId)
                        ? Number(rawClientId)
                        : null;
                if (
                    formData.type === InvoiceTypeEnum.VatInvoice &&
                    maybeHandleMissingClientVatError(error, clientIdNum)
                ) {
                    return;
                }
                handleInvoiceApiErrors(error);
            },
        };

        if (isEditMode && invoiceId) {
            updateInvoiceMutation.mutate(
                { invoiceId: Number(invoiceId), payload: mutationFormData },
                mutationErrorHandler,
            );
        } else {
            createInvoiceMutation.mutate(
                mutationFormData,
                mutationErrorHandler,
            );
        }
    };

    const buildInvoiceMutationFormData = (
        formData: AddInvoiceFormData,
        saveIntent: InvoiceSaveIntent,
        sendEmail?: SendInvoiceEmailPayload,
    ): FormData | null => {
        const taxSectionState = invoiceTaxSectionRef.current;
        const { effectiveForm } = resolveInvoiceEffectiveTaxForm(formData, {
            isTaxSectionOpen: taxSectionState.isTaxSectionOpen,
            taxSectionOptedOut: taxSectionState.taxSectionOptedOut,
            taxCatalog,
            staleTaxSnapshot: taxSectionState.staleTaxSnapshot,
        });
        const taxRatePercent = getTaxRatePercentForInvoiceCatalog(
            taxCatalog,
            Number(effectiveForm.tax_amount),
            taxSectionState.staleTaxSnapshot,
        );
        const selectedTaxId = Number(effectiveForm.tax_amount);
        const selectedTax =
            taxRates.find((t) => t.id === selectedTaxId) ??
            taxCatalog.groups.find((g) => g.id === selectedTaxId) ??
            (taxSectionState.staleTaxSnapshot &&
            Number(taxSectionState.staleTaxSnapshot.id) === selectedTaxId
                ? { name: taxSectionState.staleTaxSnapshot.label }
                : undefined);

        const issueDateIso = effectiveForm.issued_date.trim() || undefined;

        let invoicePayload;
        try {
            invoicePayload = buildCreateInvoicePayload({
                form: effectiveForm,
                products: serviceItemsRef.current,
                taxRatePercent,
                taxRateName: selectedTax?.name,
                savedTaxJson:
                    taxSectionState.staleTaxSnapshot?.savedTaxJson ?? null,
                taxCatalog,
                forUpdate: isEditMode,
                ...(issueDateIso ? { issueDateIso } : {}),
                clientView,
                paymentTermCatalog: mergedPaymentTermCatalog,
                stalePaymentTermLabel: stalePaymentTermSnapshot?.label ?? null,
                editPaymentTermId: isEditMode
                    ? editPaymentTermIdRef.current
                    : null,
                canSetPaymentTermAsDefault:
                    shouldShowSavePaymentTermForClientOption({
                        paymentTermsFormValue: effectiveForm.payment_terms,
                        settingsDefaultPaymentTermId,
                        clientDefaultPaymentTermId,
                        catalog: mergedPaymentTermCatalog,
                    }),
                jobsWithVisits: buildJobsWithVisitsFromDisplayAndSelections(
                    displayJobs,
                    invoiceJobSelections,
                ),
                invoiceJobSelections,
                clientJobsCatalog,
                ...(isEditMode
                    ? {
                          originalPaymentTermId: editPaymentTermIdRef.current,
                          originalPaymentTermName:
                              editPaymentTermNameRef.current,
                      }
                    : {}),
            });
        } catch {
            setError("payment_terms", {
                type: "manual",
                message: formatMessage({
                    id: "invoices.form.validation.dueDateRequired",
                }),
            });
            scrollToFirstFieldError();
            return null;
        }

        return buildInvoiceFormData({
            payload: invoicePayload,
            notes,
            isEdit: isEditMode,
            customFieldDefinitions: invoiceCustomFieldDefinitions,
            customFieldValues:
                getValues("custom_fields") ?? formData.custom_fields ?? {},
            sendEmail: saveIntent === "sent" ? sendEmail : undefined,
            is_verified: saveIntent === "verified",
        });
    };

    const submitInvoice = (
        formData: AddInvoiceFormData,
        saveIntent: InvoiceSaveIntent,
        sendEmail?: SendInvoiceEmailPayload,
    ) => {
        if (!applyAllInvoiceValidationErrors(formData)) {
            return;
        }
        submitInvoiceCore(formData, saveIntent, sendEmail);
    };

    const saveInvoiceAndNavigateToDetailsForSendEmail = async (
        formData: AddInvoiceFormData,
    ) => {
        if (!applyAllInvoiceValidationErrors(formData)) return;
        pendingSendEmailNavigationRef.current = true;
        skipListNavigationAfterSendSaveRef.current = true;
        markInvoiceSendSavePending(
            Number.isFinite(numericIdRef.current) && numericIdRef.current > 0
                ? numericIdRef.current
                : undefined,
        );
        pendingSendEmailFormRef.current = formData;
        saveIntentRef.current = "draft";

        const mutationFormData = buildInvoiceMutationFormData(
            formData,
            "draft",
        );
        if (!mutationFormData) {
            pendingSendEmailNavigationRef.current = false;
            skipListNavigationAfterSendSaveRef.current = false;
            clearInvoiceSendSavePending();
            return;
        }

        try {
            setIsSendSaving(true);
            const saveResult =
                isEditMode && invoiceId
                    ? await updateInvoice(Number(invoiceId), mutationFormData)
                    : await createInvoice(mutationFormData);

            toast.success(
                formatMessage({
                    id: isEditMode
                        ? "invoices.form.updateSuccess"
                        : "invoices.form.saveSuccess",
                }),
            );

            await navigateAfterSendEmailSave(saveResult);
        } catch (error) {
            pendingSendEmailNavigationRef.current = false;
            skipListNavigationAfterSendSaveRef.current = false;
            clearInvoiceSendSavePending();
            handleInvoiceApiErrors(error);
        } finally {
            setIsSendSaving(false);
        }
    };
    saveInvoiceAndNavigateToDetailsForSendEmailRef.current =
        saveInvoiceAndNavigateToDetailsForSendEmail;

    const runSendEmailFlow = async (formData: AddInvoiceFormData) => {
        if (!applyAllInvoiceValidationErrors(formData)) return;
        pendingSendEmailFormRef.current = formData;

        if (isProfileEmailVerificationPending(profileData)) {
            setVerifyEmailModalOpen(true);
            return;
        }

        const profileResult = await refetchProfileData();

        if (isProfileEmailVerificationPending(profileResult.data)) {
            setVerifyEmailModalOpen(true);
            return;
        }

        await saveInvoiceAndNavigateToDetailsForSendEmailRef.current(formData);
    };

    const attemptOpenSendEmailModal = async () => {
        setPendingSaveIntent("sent");
        await trigger();
        await handleSubmit(
            (formData) => void runSendEmailFlow(formData),
            handleSaveFormFieldErrors,
        )();
    };

    const attemptSave = async (saveIntent: InvoiceSaveIntent) => {
        setPendingSaveIntent(saveIntent);
        await trigger();
        await handleSubmit(
            (formData) => submitInvoice(formData, saveIntent),
            handleSaveFormFieldErrors,
        )();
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
            setValue("address_ids", [String(result.propertyId)]);
            setSelectedPropertyText(result.propertyDisplayText ?? null);
        } else {
            clientService
                .getPropertyAddresses(result.clientId, { page: 1, limit: 10 })
                .then((res) => {
                    const first = res?.data?.[0];
                    if (first) {
                        setValue("address_ids", [String(first.id)]);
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
                        const match = fresh.addresses?.find(
                            (a) => a.id === idNum,
                        );
                        if (match?.title) displayText = match.title;
                        setValue("address_ids", [String(idNum)], {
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

        if (editingItemOverride) {
            setServiceItems((prev) =>
                prev.map((i) =>
                    i.id === editingItemOverride.id
                        ? applyProductLinePayload(i, payload)
                        : i,
                ),
            );
        } else {
            const newItem = applyProductLinePayload(null, payload);
            setServiceItems((prev) => [...prev, newItem]);
            setProductErrorsByItemId((prev) => {
                const next = { ...prev };
                delete next[newItem.id];
                return next;
            });
        }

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

        setProductSectionError(undefined);
        setIsAddServiceModalOpen(false);
        setEditingServiceItem(null);
    };

    const handleAddServiceSave = (payload: AddServiceProductSavePayload) => {
        applyServiceItemPayload(payload, editingServiceItem);
    };

    const handleStartCreateCatalogProduct = (
        draft: AddServiceProductCreateDraft,
    ) => {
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

    const handleServiceDateChange = (lineId: string, isoDate: string) => {
        const normalized = normalizeDateToApiYmd(isoDate) ?? "";
        setServiceItems((prev) =>
            prev.map((i) =>
                i.id === lineId
                    ? { ...i, serviceDate: normalized || undefined }
                    : i,
            ),
        );
    };

    if (
        (isEditMode &&
            invoiceId &&
            isInvoiceEditLoading &&
            !invoiceShowBundle) ||
        (hasSourceInvoice && !similarHydrateReady)
    ) {
        return <FormPageSkeleton />;
    }

    if (isEditMode && invoiceId && (isInvoiceEditError || !invoiceShowBundle)) {
        return (
            <div
                className={`flex min-h-[40vh] flex-col items-center justify-center gap-3 bg-[#EEEEEE] ${isRTL ? "rtl" : "ltr"} px-4`}>
                <p className="text-sm text-[var(--color-text-secondary)]">
                    {formatMessage({ id: "invoices.detail.notFound" })}
                </p>
                <button
                    type="button"
                    className="text-sm font-medium text-[#2563EB] hover:underline"
                    onClick={handleBack}>
                    {formatMessage({ id: "invoices.backToList" })}
                </button>
            </div>
        );
    }

    const financialFooter = (
        <InvoiceFormFinancialSummaryCard
            control={control}
            errors={errors}
            setValue={setValue}
            serviceSubtotal={serviceSubtotal}
            staleTaxSnapshot={staleTaxSnapshot}
            isTaxSectionOpen={isTaxSectionOpen}
            taxValidationActive={isTaxSectionOpen}
            onOpenTaxSection={openTaxSection}
            onCloseTaxSection={closeTaxSection}
            taxSectionError={taxSectionError}
            onClearTaxSectionError={clearTaxSectionError}
            onTaxSelectionFromList={() => setStaleTaxSnapshot(null)}
        />
    );

    const productSectionHeaderTrailing = (
        // serviceItems.length > 0 ? (
        <>
            <button
                type="button"
                onClick={() => setClientViewOpen(true)}
                className="m-0 cursor-pointer border-none bg-transparent p-0 flex items-center gap-1 text-sm font-medium text-[#4F46E5] underline decoration-[#4F46E5] underline-offset-[3px] hover:opacity-90">
                <HiOutlineEye className="size-4 text-[#4F46E5]" />
                {formatMessage({ id: "invoices.form.shownForClient" })}
            </button>
        </>
    );
    // ) : undefined;

    return (
        <div
            className={`flex h-full min-h-0 mb-5 min-w-0 flex-1 flex-col overflow-hidden bg-[#EEEEEE] ${isRTL ? "rtl" : "ltr"} ${isMobile ? "px-4" : "px-0"}`}>
            <div
                ref={formScrollRef}
                tabIndex={-1}
                className={boundedScrollRootClassName}>
                <InvoiceFormHeader
                    isRTL={isRTL}
                    containerWidth={containerWidth}
                    isMobile={isMobile}
                    onBack={handleBack}
                    onSaveDraft={() => attemptSave("draft")}
                    onSend={() => void attemptOpenSendEmailModal()}
                    onVerify={() => attemptSave("verified")}
                    isSaving={isSaving}
                    isEditMode={isEditMode}
                    titleKey={
                        isEditMode
                            ? "invoices.form.editPageTitle"
                            : "invoices.form.pageTitle"
                    }
                />
                <div className="flex w-full flex-col items-center">
                    <form
                        className="flex w-full max-w-full flex-col items-center gap-5 pb-8"
                        onSubmit={handleSubmit(
                            (data) => submitInvoice(data, pendingSaveIntent),
                            handleSaveFormFieldErrors,
                        )}>
                        <InvoiceFormDetailsCard
                            containerWidth={containerWidth}
                            control={control}
                            errors={errors}
                            clientOptions={clientOptions}
                            clientId={clientId}
                            addressIds={normalizedAddressIds}
                            propertyOptions={propertyOptions}
                            propertyAddresses={propertyPages?.addresses ?? []}
                            selectedClientName={selectedClientName}
                            selectedPropertyText={selectedPropertyText}
                            setSelectedClientName={setSelectedClientName}
                            setSelectedPropertyText={setSelectedPropertyText}
                            clientSettingsMenuOpen={clientSettingsMenuOpen}
                            setClientSettingsMenuOpen={
                                setClientSettingsMenuOpen
                            }
                            forceShowClientPropertySelects={
                                forceShowClientPropertySelects
                            }
                            setForceShowClientPropertySelects={
                                setForceShowClientPropertySelects
                            }
                            setValue={setValue}
                            clearErrors={clearErrors}
                            onOpenAddClientModal={() => {
                                setIsAddClientModalOpen(true);
                                clearErrors("client_id");
                                clearErrors("address_ids");
                            }}
                            onOpenAddPropertyModal={() => {
                                setIsAddPropertyModalOpen(true);
                                clearErrors("address_ids");
                            }}
                            onViewClientInNewTab={(id) => {
                                window.open(
                                    `/clients/${id}`,
                                    "_blank",
                                    "noopener,noreferrer",
                                );
                            }}
                            selectedClientIdNum={selectedClientIdNum ?? null}
                            propertySelectResetKey={propertySelectResetKey}
                            showClientPropertyLineSkeleton={
                                showClientPropertyLineSkeleton
                            }
                            onIssuedDatePickerOpenChange={
                                setIssuedDatePickerOpen
                            }
                            isEditMode={isEditMode}
                            issuedDateAutoOpenKey={invoiceId}
                            stalePaymentTermSnapshot={stalePaymentTermSnapshot}
                            onPaymentTermSelectionFromList={
                                handlePaymentTermUserChange
                            }
                            onPaymentTermUserChange={
                                handlePaymentTermUserChange
                            }
                            effectiveDefaultPaymentTermId={
                                settingsDefaultPaymentTermId
                            }
                            clientDefaultPaymentTermId={
                                clientDefaultPaymentTermId
                            }
                            paymentTermCatalog={mergedPaymentTermCatalog}
                            editPaymentTermId={editPaymentTermIdFromShow}
                            salespersonOptions={salespersonOptions}
                            linkedJobs={linkedJobs}
                            linkedJobAddressLines={linkedJobAddressLines}
                            clientJobsCatalog={clientJobsCatalog}
                            onClientChangeReset={handleClientChangeReset}
                            onEditClientProperty={handleEditClientProperty}
                            onInvoiceTypeChange={handleInvoiceTypeChange}
                        />

                        <InvoiceExtraFieldsSection
                            containerWidth={containerWidth}
                            control={control}
                            fields={invoiceCustomFieldDefinitions}
                        />

                        <ProductServiceSection
                            containerWidth={containerWidth}
                            hideLineCardMedia
                            serviceItems={serviceItems}
                            setServiceItems={setServiceItems}
                            editingServiceItem={editingServiceItem}
                            setEditingServiceItem={setEditingServiceItem}
                            isAddServiceModalOpen={isAddServiceModalOpen}
                            setIsAddServiceModalOpen={setIsAddServiceModalOpen}
                            formatCurrency={formatCurrency}
                            onBeforeOpenAddModal={clearProductValidation}
                            getServiceLineHeadline={getServiceLineHeadline}
                            serviceItemErrors={productErrorsByItemId}
                            sectionError={productSectionError}
                            replaceFooter={financialFooter}
                            sectionHeaderTrailing={productSectionHeaderTrailing}
                            showServiceDatePerLine
                            onServiceDateChange={handleServiceDateChange}
                            profileDateFormat={profileDateFormat}
                            onRemoveServiceItem={(item) => {
                                setServiceItems((prev) =>
                                    prev.filter((i) => i.id !== item.id),
                                );
                                removeJobSelection(item.id);
                                setProductModalFieldErrorsByItemId((prev) => {
                                    const next = { ...prev };
                                    delete next[item.id];
                                    return next;
                                });
                                setProductErrorsByItemId((prev) => {
                                    const next = { ...prev };
                                    delete next[item.id];
                                    return next;
                                });
                            }}
                        />

                        <InvoiceFormExtraSectionsCard
                            containerWidth={containerWidth}
                            control={control}
                            setValue={setValue}
                            getValues={getValues}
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

            <SelectJobsToInvoiceModal
                isOpen={jobsModalOpen}
                clientName={resolvedJobsModalClientName}
                jobs={jobsModalJobs}
                isLoading={jobsModalLoading}
                isApplying={jobsModalApplying}
                initialSelectedJobIds={jobsModalInitialIds}
                onCancel={handleJobsModalCancel}
                onClose={handleJobsModalCancel}
                onContinue={(payload) => {
                    void applySelectedJobs(payload);
                }}
            />

            <AddClientModal
                isOpen={isAddClientModalOpen}
                onClose={() => setIsAddClientModalOpen(false)}
                onSuccess={handleAddClientSuccess}
            />

            <InvoiceVatNumberModal
                isOpen={isVatModalOpen}
                isPending={updateVatMutation.isPending}
                onConfirm={handleVatModalConfirm}
                onDecline={handleVatModalDecline}
                onClose={closeVatModalAndRevertType}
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

            <AddServiceProductModal
                isOpen={isAddServiceModalOpen}
                showCosts={false}
                showAttachments={false}
                showCatalogImage={false}
                catalogParams={undefined}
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
                        ? lineDraftToSettingsProductPayload(
                              pendingCreatedProductFlow.draft,
                          )
                        : null
                }
                apiErrors={createCatalogProductApiErrors}
                showCosts={showCosts}
                savePending={createCatalogProductMutation.isPending}
            />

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

            <InvoiceClientViewModal
                variant="edit"
                isOpen={clientViewOpen}
                onClose={() => setClientViewOpen(false)}
                visibility={clientView}
                onToggle={(key) =>
                    setClientView((prev) => ({ ...prev, [key]: !prev[key] }))
                }
            />

            <VerifyEmailPromptModal
                isOpen={verifyEmailModalOpen}
                email={resolveProfileEmailAddress(profileData)}
                onClose={() => {
                    setVerifyEmailModalOpen(false);
                    const savedForm = pendingSendEmailFormRef.current;
                    pendingSendEmailRef.current = null;
                    if (!savedForm) return;

                    void refetchProfileData().then((result) => {
                        if (isProfileEmailVerificationPending(result.data))
                            return;
                        void saveInvoiceAndNavigateToDetailsForSendEmailRef.current(
                            savedForm,
                        );
                    });
                }}
            />
        </div>
    );
}
