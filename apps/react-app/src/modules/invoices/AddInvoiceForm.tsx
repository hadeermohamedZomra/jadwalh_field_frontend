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
import { toast } from "react-toastify";
import { useQueryClient } from "@tanstack/react-query";
import {
  boundedScrollRootClassName,
  useBoundedScrollRootRef,
} from "@/hooks/useBoundedScrollRoot";
import { useLayout } from "@/contexts/LayoutContext";
import { FormPageSkeleton } from "@/components/FormPageSkeleton";
import { AddRequestFormHeader } from "@/modules/requests/components/addRequest/AddRequestFormHeader";
import {
  ProductServiceSection,
  formatCurrency,
} from "@/modules/requests/components/addRequest";
import {
  productLineTotal,
  roundMoney2,
} from "@/modules/requests/components/addRequest/moneyRounding";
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
import {
  useCreateInvoice,
  useUpdateInvoice,
} from "@/services/invoice-service";
import { useGetPaymentTerms } from "@/services/work-settings-service";
import {
  buildCreateInvoicePayload,
  validateInvoiceCreateInput,
} from "@/modules/invoices/invoice-create-payload";
import {
  clientService,
  useAddPropertyAddress,
  useGetAllClients,
  useGetAllPropertyAddresses,
} from "@/services/client-service";
import {
  fetchNextInvoiceNumber,
  useShowInvoiceById,
} from "@/services/invoice-service";
import { coalesceUnitPriceFromApi } from "@/utils/coalesce-unit-price";
import { useGetCustomFieldsByModule } from "@/services/custom-fields-services";
import {
  buildCustomFieldRenderDefinitions,
  buildInitialCustomFieldFormValues,
  customFieldFormKey,
  type CustomFieldsFormMap,
} from "@/modules/customFields/form/customFieldFormValues";
import { InvoiceClientViewModal } from "./components/InvoiceClientViewModal";
import type { ClientViewVisibility } from "./clientHubVisibility";
import type { AddInvoiceFormData } from "./components/addInvoice/constants";
import { InvoiceFormDetailsCard } from "./components/addInvoice/InvoiceFormDetailsCard";
import { InvoiceFormExtraSectionsCard } from "./components/addInvoice/InvoiceFormExtraSectionsCard";
import { InvoiceExtraFieldsSection } from "./components/addInvoice/InvoiceExtraFieldsSection";
import { InvoiceFormFinancialSummaryCard } from "./components/addInvoice/InvoiceFormFinancialSummaryCard";
import { wrapFieldErrorsAsAxiosShape } from "@/utils/form-errors";
import { propertyAddressToSelectOption } from "@/utils/propertyAddressSelect";
import { NotesSection } from "@/modules/requests/components/addRequest/NotesSection";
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

function buildEmptyDefaults(
  formatMessage: ReturnType<typeof useIntl>["formatMessage"],
): AddInvoiceFormData {
  return {
    subject: formatMessage({ id: "invoices.form.defaultSubject" }),
    client_id: "",
    address_id: "",
    job_id: "",
    invoice_number: "",
    issued_date: "",
    due_date: "",
    payment_terms: "",
    custom_fields: {},
    contract_disclaimer: formatMessage({
      id: "invoices.form.contractDisclaimerDefault",
    }),
    show_discount: false,
    show_tax: false,
    discount_amount: 0,
    tax_amount: 0,
    show_client_message_block: false,
    client_message: "",
    show_contract_block: false,
  };
}

export function AddInvoiceForm() {
  const { setHideSidebar } = useLayout();
  useLayoutEffect(() => {
    setHideSidebar(true);
    return () => setHideSidebar(false);
  }, [setHideSidebar]);

  const { formatMessage, locale } = useIntl();
  const navigate = useNavigate();
  const location = useLocation();
  const { invoiceId } = useParams<{ invoiceId?: string }>();
  const [searchParams] = useSearchParams();
  const isEditMode = Boolean(invoiceId) && /\/edit\/?$/.test(location.pathname);
  const { data: paymentTerms } = useGetPaymentTerms();
  const noteObjectUrlsRef = useRef<string[]>([]);
  const numericId =
    invoiceId != null && invoiceId !== "" ? Number(invoiceId) : NaN;

  const createInvoiceMutation = useCreateInvoice();
  const updateInvoiceMutation = useUpdateInvoice();
  const isRTL = locale === "ar";
  const isMobile = useMediaQuery("(max-width: 1000px)");
  const containerWidth = isMobile ? "w-full" : "w-[960px] max-w-[960px]";
  const queryClient = useQueryClient();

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
  const [clientView, setClientView] = useState<ClientViewVisibility>({
    quantities: true,
    unitPrices: true,
    lineTotals: true,
    accountBalance: true,
    lateStamp: true,
  });
  const [notes, setNotes] = useState<RequestNote[]>([]);
  const [noteModalBackendError, setNoteModalBackendError] =
    useState<unknown>(null);
  const [editNote, setEditNote] = useState<NoteModalProps["editNote"]>(null);
  const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
  const [serviceItems, setServiceItems] = useState<ProductServiceItem[]>([]);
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

  const { data: productCatalog = [] } = useGetProductServices(undefined, {
    useCatalogEndpoint: true,
  });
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
      : undefined,
  );

  const editCustomFieldsRaw = invoiceShowBundle?.raw?.custom_fields;

  const initialInvoiceCustomFields = useMemo(
    () =>
      buildInitialCustomFieldFormValues(
        invoiceCustomFieldDefinitions,
        isEditMode ? editCustomFieldsRaw : undefined,
      ),
    [invoiceCustomFieldDefinitions, isEditMode, editCustomFieldsRaw],
  );

  const emptyDefaults = useMemo(
    () => buildEmptyDefaults(formatMessage),
    [formatMessage],
  );

  const {
    control,
    handleSubmit,
    reset,
    watch,
    getValues,
    setValue,
    clearErrors,
    formState: { errors },
  } = useForm<AddInvoiceFormData>({
    mode: "onSubmit",
    reValidateMode: "onChange",
    defaultValues: emptyDefaults,
  });

  const clientId = watch("client_id");
  const addressId = watch("address_id");

  const selectedClientIdNum =
    clientId && /^\d+$/.test(clientId) ? Number(clientId) : null;
  const { data: propertyPages, isPending: isPropertyAddressesPending } =
    useGetAllPropertyAddresses(selectedClientIdNum, undefined);
  const addPropertyMutation = useAddPropertyAddress();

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

  const nextInvoiceNumberInFlightRef = useRef(false);
  const nextInvoiceNumberRequestedRef = useRef(false);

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

  const serviceSubtotal = useMemo(
    () =>
      roundMoney2(
        serviceItems.reduce(
          (sum, i) => sum + productLineTotal(i.qty, i.unitPrice),
          0,
        ),
      ),
    [serviceItems],
  );

  const editHydratedRef = useRef(false);
  const customFieldsHydrationKeyRef = useRef<string | null>(null);

  const customFieldsHydrationKey = useMemo(() => {
    const ids = invoiceCustomFieldDefinitions.map((f) => f.id).join(",");
    if (!isEditMode || !invoiceId) return `create:${ids}`;
    return `edit:${invoiceId}:${ids}`;
  }, [isEditMode, invoiceId, invoiceCustomFieldDefinitions]);

  const hydrateCustomFieldValues = (
    values: typeof initialInvoiceCustomFields,
    options?: { shouldDirty?: boolean; shouldTouch?: boolean },
  ) => {
    setValue("custom_fields", values, {
      shouldDirty: options?.shouldDirty ?? false,
      shouldTouch: options?.shouldTouch ?? false,
    });
    invoiceCustomFieldDefinitions.forEach((field) => {
      const key = customFieldFormKey(field.id);
      setValue(
        `custom_fields.${key}` as keyof AddInvoiceFormData,
        values[key] as CustomFieldsFormMap,
        values[key] as CustomFieldsFormMap,
      );
    });
  };
  useEffect(() => {
    editHydratedRef.current = false;
    customFieldsHydrationKeyRef.current = null;
    setNotes([]);
  }, [invoiceId]);

  useEffect(() => {
    nextInvoiceNumberRequestedRef.current = false;
  }, [isEditMode, invoiceId]);

  useEffect(() => {
    if (!clientId) {
      setValue("address_id", "");
      setSelectedPropertyText(null);
    }
  }, [clientId, setValue]);

  useEffect(() => {
    if (clientId && addressId && forceShowClientPropertySelects) {
      setForceShowClientPropertySelects(false);
    }
  }, [clientId, addressId, forceShowClientPropertySelects]);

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
          formatMessage({ id: "invoices.form.fetchNextNumberFailed" }),
        );
      }
    } finally {
      nextInvoiceNumberInFlightRef.current = false;
    }
  };

  useEffect(() => {
    if (isEditMode || nextInvoiceNumberRequestedRef.current) return;
    if (getValues("invoice_number").trim() !== "") {
      nextInvoiceNumberRequestedRef.current = true;
      return;
    }
    void loadNextInvoiceNumber();
  }, [getValues, isEditMode]);

  useEffect(() => {
    return () => {
      noteObjectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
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

    reset({
      subject: String(raw.subject ?? ""),
      client_id:
        raw.customer_id != null
          ? String(raw.customer_id)
          : raw.client_id != null
            ? String(raw.client_id)
            : client?.id != null
              ? String(client.id)
              : "",
      address_id:
        raw.address_id != null
          ? String(raw.address_id)
          : address?.id != null
            ? String(address.id)
            : "",
      invoice_number: String(raw.number ?? raw.invoice_number ?? "").replace(
        /\D/g,
        "",
      ),
      job_id:
        raw.job_id != null
          ? String(raw.job_id)
          : "",
      issued_date: String(
        raw.issue_date ?? raw.issued_date ?? raw.issued_at ?? "",
      ),
      due_date: String(raw.due_date ?? raw.dueDate ?? ""),
      payment_terms:
        raw.payment_term_id != null
          ? String(raw.payment_term_id)
          : raw.payment_terms != null
            ? String(raw.payment_terms)
            : "",
      custom_fields: customFields,
      contract_disclaimer: String(raw.contract_disclaimer ?? ""),
      show_discount: raw.show_discount === true || raw.show_discount === 1,
      show_tax: raw.show_tax === true || raw.show_tax === 1,
      discount_amount: Number(raw.discount ?? raw.discount_amount) || 0,
      tax_amount: Number(raw.tax ?? raw.tax_amount) || 0,
      show_client_message_block:
        raw.show_client_message_block === true ||
        raw.show_client_message_block === 1,
      client_message: String(raw.client_message ?? ""),
      show_contract_block:
        raw.show_contract_block === true || raw.show_contract_block === 1,
    });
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

    const addressLabel =
      address != null
        ? String(address.title ?? address.name ?? address.short_address ?? "").trim() ||
          null
        : null;
    setSelectedPropertyText(addressLabel);
    setForceShowClientPropertySelects(false);

    const notesRaw = raw.notes;
    if (typeof notesRaw === "string" && notesRaw.trim()) {
      setNotes([{ id: crypto.randomUUID(), content: notesRaw.trim() }]);
    }

    const productLines = Array.isArray(raw.items)
      ? raw.items
      : Array.isArray(raw.products)
        ? raw.products
        : [];
    setServiceItems(
      productLines.map((row, index) => {
        const line =
          row != null && typeof row === "object" && !Array.isArray(row)
            ? (row as Record<string, unknown>)
            : {};
        const itemTypeRaw = line.item_type ?? line.itemType;
        const isCustom =
          itemTypeRaw === "custom" ||
          itemTypeRaw === "custom_line" ||
          line.is_private === true ||
          line.is_private === 1;
        const isService =
          itemTypeRaw === "service" || itemTypeRaw === 2 || itemTypeRaw === "2";
        return {
          id: line.id != null ? String(line.id) : `inv-prod-${index}`,
          productId:
            line.product_id != null ? Number(line.product_id) : undefined,
          item_type: isCustom
            ? undefined
            : isService
              ? 2
              : 1,
          is_private: isCustom,
          title: String(line.title ?? line.name ?? ""),
          description: String(line.description ?? ""),
          qty: Number(line.quantity ?? line.qty) || 0,
          unitPrice: coalesceUnitPriceFromApi(line.unit_price ?? line.unitPrice),
          unitCost: Number(line.unit_cost ?? line.unitCost) || 0,
          markupPercent: Number(line.markup ?? line.mark_up) || 0,
          serviceDate:
            line.service_date != null
              ? String(line.service_date)
              : line.serviceDate != null
                ? String(line.serviceDate)
                : undefined,
          attachments: [],
        };
      }),
    );

    const hub = raw.client_hub_visibility;
    if (hub != null && typeof hub === "object" && !Array.isArray(hub)) {
      const visibility = hub as Record<string, unknown>;
      setClientView({
        quantities: visibility.quantities === true || visibility.quantities === 1,
        unitPrices:
          visibility.unit_prices === true ||
          visibility.unit_prices === 1 ||
          visibility.unitPrices === true ||
          visibility.unitPrices === 1,
        lineTotals:
          visibility.line_totals === true ||
          visibility.line_totals === 1 ||
          visibility.lineTotals === true ||
          visibility.lineTotals === 1,
        accountBalance:
          visibility.account_balance === true ||
          visibility.account_balance === 1 ||
          visibility.accountBalance === true ||
          visibility.accountBalance === 1,
        lateStamp:
          visibility.late_stamp === true ||
          visibility.late_stamp === 1 ||
          visibility.lateStamp === true ||
          visibility.lateStamp === 1,
      });
    }

    editHydratedRef.current = true;
  }, [
    isEditMode,
    invoiceShowBundle?.raw,
    reset,
    invoiceCustomFieldDefinitions,
    customFieldsHydrationKey,
  ]);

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
    (err: unknown) => {
      const errors = (err as { response?: { data?: { errors?: unknown } } })
        ?.response?.data?.errors;
      if (errors && typeof errors === "object") {
        setCreateCatalogProductApiErrors(errors as Record<string, string[]>);
      }
    },
  );

  const contractDefaultText = formatMessage({
    id: "invoices.form.contractDisclaimerDefault",
  });

  const formMainVisible =
    !isEditMode ||
    !invoiceId ||
    (!isInvoiceEditLoading && !isInvoiceEditError && invoiceShowBundle != null);

  const formScrollRef = useBoundedScrollRootRef(formMainVisible);

  const handleBack = () => navigate("/invoices");

  useEffect(() => {
    if (isEditMode) return;
    const jobFromQuery = searchParams.get("job_id") ?? searchParams.get("jobId");
    if (jobFromQuery?.trim()) {
      setValue("job_id", jobFromQuery.trim());
    }
  }, [isEditMode, searchParams, setValue]);

  const onSubmit = (formData: AddInvoiceFormData) => {
    const notesText = notes
      .map((n) => n.content.trim())
      .filter(Boolean)
      .join("\n\n");
    const selectedTerm = paymentTerms?.find(
      (t) => t.id.toString() === formData.payment_terms,
    );
    const termsText =
      selectedTerm?.name?.trim() ||
      (formData.show_contract_block
        ? formData.contract_disclaimer.trim()
        : "");

    const validationKey = validateInvoiceCreateInput({
      form: formData,
      items: serviceItems,
    });
    if (validationKey) {
      toast.error(formatMessage({ id: validationKey }));
      return;
    }

    let payload;
    try {
      payload = buildCreateInvoicePayload({
        form: formData,
        items: serviceItems,
        notesText,
        termsText,
      });
    } catch {
      toast.error(
        formatMessage({ id: "invoices.form.validation.dueDateRequired" }),
      );
      return;
    }

    if (isEditMode && invoiceId) {
      updateInvoiceMutation.mutate({
        invoiceId: Number(invoiceId),
        payload,
      });
    } else {
      createInvoiceMutation.mutate(payload);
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
      setServiceItems((prev) => [
        ...prev,
        applyProductLinePayload(null, payload),
      ]);
    }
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
    setServiceItems((prev) =>
      prev.map((i) => (i.id === lineId ? { ...i, serviceDate: isoDate } : i)),
    );
  };

  if (isEditMode && invoiceId && isInvoiceEditLoading && !invoiceShowBundle) {
    return <FormPageSkeleton />;
  }

  if (isEditMode && invoiceId && (isInvoiceEditError || !invoiceShowBundle)) {
    return (
      <div
        className={`flex min-h-[40vh] flex-col items-center justify-center gap-3 bg-[#EEEEEE] ${isRTL ? "rtl" : "ltr"} px-4`}
      >
        <p className="text-sm text-[var(--color-text-secondary)]">
          {formatMessage({ id: "invoices.detail.notFound" })}
        </p>
        <button
          type="button"
          className="text-sm font-medium text-[#2563EB] hover:underline"
          onClick={handleBack}
        >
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
    />
  );

  const productSectionHeaderTrailing =
    serviceItems.length > 0 ? (
      <>
        <button
          type="button"
          onClick={() => setClientViewOpen(true)}
          className="m-0 cursor-pointer border-none bg-transparent p-0 flex items-center gap-1 text-sm font-medium text-[#4F46E5] underline decoration-[#4F46E5] underline-offset-[3px] hover:opacity-90"
        >
          <HiOutlineEye className="size-4 text-[#4F46E5]" />
          {formatMessage({ id: "invoices.form.shownForClient" })}
        </button>
      </>
    ) : undefined;

  return (
    <div
      className={`flex h-full min-h-0 mb-5 min-w-0 flex-1 flex-col overflow-hidden bg-[#EEEEEE] ${isRTL ? "rtl" : "ltr"} ${isMobile ? "px-4" : "px-0"}`}
    >
      <div
        ref={formScrollRef}
        tabIndex={-1}
        className={boundedScrollRootClassName}
      >
        <AddRequestFormHeader
          isRTL={isRTL}
          containerWidth={containerWidth}
          isMobile={isMobile}
          onBack={handleBack}
          onSave={() => handleSubmit(onSubmit)()}
          isEditMode={isEditMode}
          titleKey={
            isEditMode
              ? "invoices.form.editPageTitle"
              : "invoices.form.pageTitle"
          }
          saveSubmitLabelId="invoices.form.saveInvoice"
        />
        <div className="flex w-full flex-col items-center">
          <form
            className="flex w-full max-w-full flex-col items-center gap-5 pb-8"
            onSubmit={handleSubmit(onSubmit)}
          >
            <InvoiceFormDetailsCard
              containerWidth={containerWidth}
              control={control}
              errors={errors}
              clientOptions={clientOptions}
              clientId={clientId}
              addressId={addressId}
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
              showClientPropertyLineSkeleton={showClientPropertyLineSkeleton}
            />

            <InvoiceExtraFieldsSection
              containerWidth={containerWidth}
              control={control}
              fields={invoiceCustomFieldDefinitions}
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
              onBeforeOpenAddModal={() => {}}
              getServiceLineHeadline={getServiceLineHeadline}
              serviceItemErrors={{}}
              replaceFooter={financialFooter}
              sectionHeaderTrailing={productSectionHeaderTrailing}
              showServiceDatePerLine
              onServiceDateChange={handleServiceDateChange}
              onRemoveServiceItem={(item) => {
                setServiceItems((prev) => prev.filter((i) => i.id !== item.id));
                setProductModalFieldErrorsByItemId((prev) => {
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
              contractDefaultText={contractDefaultText}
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

      <AddServiceProductModal
        isOpen={isAddServiceModalOpen}
        showCosts={showCosts}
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
            ? lineDraftToSettingsProductPayload(pendingCreatedProductFlow.draft)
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
    </div>
  );
}
