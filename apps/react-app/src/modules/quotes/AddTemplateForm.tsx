import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useIntl } from "react-intl";
import { useForm, type Control } from "react-hook-form";
import { useNavigate, useParams } from "react-router-dom";
import { useMediaQuery } from "usehooks-ts";
import { toast } from "react-toastify";
import {
  boundedScrollRootClassName,
  scheduleScrollToFormError,
  useBoundedScrollRootRef,
} from "@/hooks/useBoundedScrollRoot";
import { useMobileKeyboardFocusGuard } from "@/hooks/useMobileKeyboardFocusGuard";
import { useLayout } from "@/contexts/LayoutContext";
import { FormPageSkeleton } from "@/components/FormPageSkeleton";
import type { UploadedFile } from "@/components/shared";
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
import { useGetWorkSettings } from "@/services/work-settings-service";
import { formatCurrency } from "@/modules/requests/components/addRequest";
import {
  useDeleteQuoteTemplateMutation,
  useQuoteTemplate,
  useUpdateQuoteTemplateMutation,
} from "@/services/quote-service";
import {
  getBackendErrorMessage,
  setFormErrorsFromBackendDetailed,
} from "@/utils/form-errors";
import { validateQuoteProducts } from "@/modules/quotes/quote-create-payload";
import type { AddQuoteFormData } from "@/modules/quotes/components/addQuote/constants";
import { IntroductionSection } from "@/modules/quotes/components/addQuote/IntroductionSection";
import { QuoteAttachmentsSection } from "@/modules/quotes/components/addQuote/QuoteAttachmentsSection";
import { QuoteProductServiceSection } from "@/modules/quotes/components/addQuote/QuoteProductServiceSection";
import type { QuoteProductServiceItem } from "@/modules/quotes/components/addQuote/types";
import { AddTextOnlyLineModal } from "@/modules/quotes/components/addQuote/AddTextOnlyLineModal";
import { QuoteTemplateDeleteConfirmationModal } from "@/modules/quotes/components/QuoteTemplateDeleteConfirmationModal";
import { TemplateFormHeader } from "@/modules/quotes/components/addTemplate/TemplateFormHeader";
import { TemplateDetailsSection } from "@/modules/quotes/components/addTemplate/TemplateDetailsSection";
import { TemplateClientDetailsSection } from "@/modules/quotes/components/addTemplate/TemplateClientDetailsSection";
import {
  TEMPLATE_FORM_DEFAULT_VALUES,
  type AddTemplateFormData,
} from "@/modules/quotes/components/addTemplate/constants";
import { buildQuoteTemplateEditHydrateState } from "@/modules/quotes/quote-template-edit-hydrate";
import { buildQuoteTemplateFormData } from "@/modules/quotes/quote-template-form-data";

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

function resolveTemplateApiFieldPath(
  apiKey: string,
): keyof AddTemplateFormData | undefined {
  const normalized = apiKey.replace(/\[(\w+)\]/g, ".$1");
  if (
    normalized === "name" ||
    normalized === "title" ||
    normalized === "template_name"
  ) {
    return "name";
  }
  if (normalized === "quote_title" || normalized === "quoteTitle") {
    return "quote_title";
  }
  if (normalized === "client_message" || normalized === "clientMessage") {
    return "client_message";
  }
  if (
    normalized === "contract_disclaimer" ||
    normalized === "contractDisclaimer"
  ) {
    return "contract_disclaimer";
  }
  if (normalized === "introduction.title") return "introduction_title";
  if (normalized === "introduction.description") {
    return "introduction_description";
  }
  return undefined;
}

export function AddTemplateForm() {
  const { formatMessage, locale } = useIntl();
  const navigate = useNavigate();
  const { templateId } = useParams<{ templateId?: string }>();
  const numericTemplateId =
    templateId != null && templateId !== "" ? Number(templateId) : NaN;

  const isRTL = locale === "ar";
  const isMobile = useMediaQuery("(max-width: 1000px)");
  const containerWidth = isMobile ? "w-full" : "w-[960px] max-w-[960px]";
  const [skipTemplateShow, setSkipTemplateShow] = useState(false);

  const {
    data: template,
    isLoading: isTemplateLoading,
    isError: isTemplateError,
  } = useQuoteTemplate(
    skipTemplateShow
      ? undefined
      : Number.isFinite(numericTemplateId) && numericTemplateId > 0
        ? numericTemplateId
        : undefined,
  );
  const { data: workSettings } = useGetWorkSettings();
  const updateTemplateMutation = useUpdateQuoteTemplateMutation();
  const deleteTemplateMutation = useDeleteQuoteTemplateMutation();

  const { data: productCatalog = [] } = useGetProductServices(undefined, {
    enabled: true,
  });
  const { data: productsServicesSettings } = useGetProductsAndServicesSettings();
  const showCosts = productsServicesSettings?.show_costs ?? true;

  const defaultQuoteContractDisclaimer =
    workSettings?.quotes?.contract_disclaimer?.trim() ?? "";

  const catalogById = useMemo(
    () => new Map(productCatalog.map((p) => [p.id, p])),
    [productCatalog],
  );

  const [showIntroduction, setShowIntroduction] = useState(false);
  const [introductionImage, setIntroductionImage] = useState<UploadedFile[]>(
    [],
  );
  const [attachmentFiles, setAttachmentFiles] = useState<UploadedFile[]>([]);
  const [imageFiles, setImageFiles] = useState<UploadedFile[]>([]);
  const [attachmentsExpanded, setAttachmentsExpanded] = useState(false);
  const [imagesExpanded, setImagesExpanded] = useState(false);
  const [deletedProductLineIds, setDeletedProductLineIds] = useState<number[]>(
    [],
  );
  const [deletedImageIds, setDeletedImageIds] = useState<number[]>([]);
  const [deletedAttachmentIds, setDeletedAttachmentIds] = useState<number[]>(
    [],
  );
  const [removeIntroductionImage, setRemoveIntroductionImage] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const [serviceItems, setServiceItems] = useState<QuoteProductServiceItem[]>(
    [],
  );
  const [productSectionError, setProductSectionError] = useState<string | null>(
    null,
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

  const templateHydratedRef = useRef(false);

  const {
    control,
    handleSubmit,
    reset,
    setValue,
    setError,
    formState: { errors },
  } = useForm<AddTemplateFormData>({
    mode: "onSubmit",
    reValidateMode: "onChange",
    defaultValues: TEMPLATE_FORM_DEFAULT_VALUES,
  });

  const quoteFormControl = control as unknown as Control<AddQuoteFormData>;

  const scrollRootRef = useBoundedScrollRootRef(true);
  useMobileKeyboardFocusGuard({ enabled: true, rootRef: scrollRootRef });
  const { setHideSidebar } = useLayout();
  useLayoutEffect(() => {
    setHideSidebar(true);
    return () => setHideSidebar(false);
  }, [setHideSidebar]);

  useEffect(() => {
    templateHydratedRef.current = false;
    reset(TEMPLATE_FORM_DEFAULT_VALUES);
    setShowIntroduction(false);
    setIntroductionImage([]);
    setAttachmentFiles([]);
    setImageFiles([]);
    setAttachmentsExpanded(false);
    setImagesExpanded(false);
    setServiceItems([]);
    setDeletedProductLineIds([]);
    setDeletedImageIds([]);
    setDeletedAttachmentIds([]);
    setRemoveIntroductionImage(false);
    setSkipTemplateShow(false);
  }, [templateId, reset]);

  useEffect(() => {
    if (!template?.raw || templateHydratedRef.current) return;

    const hydrated = buildQuoteTemplateEditHydrateState(template.raw, {
      defaultContractDisclaimer: defaultQuoteContractDisclaimer,
    });
    reset(hydrated.formValues);
    setShowIntroduction(hydrated.showIntroduction);
    setIntroductionImage(hydrated.introductionImage);
    setAttachmentFiles(hydrated.attachmentFiles);
    setImageFiles(hydrated.imageFiles);
    setAttachmentsExpanded(hydrated.attachmentsExpanded);
    setImagesExpanded(hydrated.imagesExpanded);
    setServiceItems(hydrated.serviceItems);
    setRemoveIntroductionImage(false);
    templateHydratedRef.current = true;
  }, [defaultQuoteContractDisclaimer, reset, template?.raw]);

  useEffect(() => {
    if (!templateHydratedRef.current || !defaultQuoteContractDisclaimer) return;
    const apiContract = String(template?.raw?.contract_disclaimer ?? "").trim();
    if (!apiContract) {
      setValue("contract_disclaimer", defaultQuoteContractDisclaimer);
    }
  }, [defaultQuoteContractDisclaimer, setValue, template?.raw]);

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

  const handleRemoveServiceItem = useCallback((item: QuoteProductServiceItem) => {
    const existingLineId = parseExistingServerEntityId(item.id);
    if (existingLineId != null) {
      setDeletedProductLineIds((prev) =>
        prev.includes(existingLineId) ? prev : [...prev, existingLineId],
      );
    }
    setServiceItems((prev) => prev.filter((row) => row.id !== item.id));
  }, []);

  const handleIntroductionImageChange = useCallback(
    (nextFiles: UploadedFile[]) => {
      setIntroductionImage((prev) => {
        const removedPersisted = prev.some(
          (file) =>
            isPersistedServerUploadedFile(file) &&
            !nextFiles.some((next) => next.id === file.id),
        );
        if (removedPersisted) {
          setRemoveIntroductionImage(true);
        }
        if (nextFiles.some((file) => file.file)) {
          setRemoveIntroductionImage(false);
        }
        return nextFiles;
      });
    },
    [],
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
      if (editingItem) {
        setServiceItems((prev) =>
          prev.map((row) =>
            row.id === editingItem.id
              ? { ...row, title: text, name: text }
              : row,
          ),
        );
      } else {
        const now = Date.now();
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
      const axiosErr = err as {
        response?: { data?: { errors?: Record<string, string[]> } };
      };
      const apiErrors = axiosErr?.response?.data?.errors;
      if (apiErrors && typeof apiErrors === "object") {
        setCreateCatalogProductApiErrors(apiErrors);
      }
    },
  );

  const onSubmit = async (formData: AddTemplateFormData) => {
    if (serviceItems.length > 0) {
      const productErrorKey = validateQuoteProducts(serviceItems);
      if (productErrorKey) {
        setProductSectionError(formatMessage({ id: productErrorKey }));
        scheduleScrollToFormError({ scrollContainer: scrollRootRef.current });
        return;
      }
    }
    setProductSectionError(null);

    if (!Number.isFinite(numericTemplateId) || numericTemplateId <= 0) {
      return;
    }

    const introFile = introductionImage.find((f) => f.file)?.file ?? null;
    const attachmentUploads = attachmentFiles
      .map((f) => f.file)
      .filter((f): f is File => f != null);
    const imageUploads = imageFiles
      .map((f) => f.file)
      .filter((f): f is File => f != null);

    const multipart = buildQuoteTemplateFormData({
      form: formData,
      products: serviceItems,
      showIntroduction,
      introductionImage: introFile,
      attachmentFiles: attachmentUploads,
      imageFiles: imageUploads,
      deletedProductLineIds,
      deletedImageIds,
      deletedAttachmentIds,
      removeIntroductionImage,
    });

    try {
      await updateTemplateMutation.mutateAsync({
        templateId: numericTemplateId,
        formData: multipart,
      });
      toast.success(formatMessage({ id: "quotes.templates.saveSuccess" }));
      navigate("/quotes");
    } catch (err: unknown) {
      const { applied, unmappedMessages } =
        setFormErrorsFromBackendDetailed<AddTemplateFormData>({
          error: err,
          setError,
          skipUnmappedFields: true,
          fieldKeyResolver: resolveTemplateApiFieldPath,
          fieldMap: {
            title: "name",
            name: "name",
            quote_title: "quote_title",
            client_message: "client_message",
            contract_disclaimer: "contract_disclaimer",
            introduction_title: "introduction_title",
            introduction_description: "introduction_description",
          },
        });

      if (applied) {
        scheduleScrollToFormError({ scrollContainer: scrollRootRef.current });
      }

      unmappedMessages.forEach((msg) => toast.error(msg));

      if (!applied && unmappedMessages.length === 0) {
        const message = getBackendErrorMessage(err);
        toast.error(message || formatMessage({ id: "quotes.form.saveFailed" }));
      }
    }
  };

  const handleDeleteConfirm = async () => {
    if (!Number.isFinite(numericTemplateId) || numericTemplateId <= 0) return;
    setSkipTemplateShow(true);
    setShowDeleteConfirm(false);
    navigate("/quotes", { replace: true });
    try {
      await deleteTemplateMutation.mutateAsync(numericTemplateId);
      toast.success(formatMessage({ id: "quotes.templates.deleteSuccess" }));
    } catch (err: unknown) {
      const message = getBackendErrorMessage(err);
      toast.error(message || formatMessage({ id: "auth.errorGeneric" }));
    }
  };

  const handleBack = () => navigate("/quotes");
  const isSaving = updateTemplateMutation.isPending;
  const isDeleting = deleteTemplateMutation.isPending;

  if (skipTemplateShow || isDeleting) {
    return null;
  }

  if (templateId && isTemplateLoading && !template) {
    return <FormPageSkeleton />;
  }

  if (
    templateId &&
    (isTemplateError || !template || !Number.isFinite(numericTemplateId))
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
      ref={scrollRootRef}
      className={`${boundedScrollRootClassName} flex flex-1 flex-col items-center overflow-y-auto bg-[#EEEEEE] px-4 pb-8 md:px-6`}
    >
      <form
        className="flex w-full flex-col items-center mb-5"
        onSubmit={handleSubmit(onSubmit)}
      >
        <TemplateFormHeader
          isRTL={isRTL}
          containerWidth={containerWidth}
          onBack={handleBack}
          onSave={() => void handleSubmit(onSubmit)()}
          onDelete={() => setShowDeleteConfirm(true)}
          isSaving={isSaving}
          isDeleting={isDeleting}
        />

        <div className={`flex flex-col gap-4 ${containerWidth}`}>
          <TemplateDetailsSection
            containerWidth="w-full"
            control={control}
            errors={errors}
          />

          <IntroductionSection
            containerWidth="w-full"
            control={quoteFormControl}
            isExpanded={showIntroduction}
            onExpand={() => setShowIntroduction(true)}
            onRemove={() => {
              setShowIntroduction(false);
              setValue("introduction_title", "");
              setValue("introduction_description", "");
              if (introductionImage.some(isPersistedServerUploadedFile)) {
                setRemoveIntroductionImage(true);
              }
              setIntroductionImage([]);
            }}
            introductionImage={introductionImage}
            onIntroductionImageChange={handleIntroductionImageChange}
          />

          <TemplateClientDetailsSection
            containerWidth="w-full"
            control={control}
          />

          <QuoteAttachmentsSection
            containerWidth="w-full"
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
              const removed = attachmentFiles
                .map((file) => parseExistingServerEntityId(file.id))
                .filter((id): id is number => id != null);
              if (removed.length > 0) {
                setDeletedAttachmentIds((ids) => [
                  ...new Set([...ids, ...removed]),
                ]);
              }
              setAttachmentFiles([]);
            }}
            onCollapseImages={() => {
              setImagesExpanded(false);
              const removed = imageFiles
                .map((file) => parseExistingServerEntityId(file.id))
                .filter((id): id is number => id != null);
              if (removed.length > 0) {
                setDeletedImageIds((ids) => [...new Set([...ids, ...removed])]);
              }
              setImageFiles([]);
            }}
          />

          <QuoteProductServiceSection
            containerWidth="w-full"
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
          />
        </div>
      </form>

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
            lineDraftToSettingsProductPayload(draft) as ProductServiceSettingsPayload;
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

      <QuoteTemplateDeleteConfirmationModal
        isOpen={showDeleteConfirm}
        onConfirm={() => void handleDeleteConfirm()}
        onClose={() => {
          if (isDeleting) return;
          setShowDeleteConfirm(false);
        }}
        confirmDisabled={isDeleting}
      />
    </div>
  );
}
