import { useCallback, useEffect, useRef, useState } from "react";
import { useIntl } from "react-intl";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useMediaQuery } from "usehooks-ts";
import { HiMiniArrowLeft, HiMiniArrowRight } from "react-icons/hi2";
import { SidePanel } from "@jadwalh-field/ui";
import { toast } from "react-toastify";
import { useQueryClient } from "@tanstack/react-query";
import { getAuthTenant } from "@jadwalh-field/utils";
import { useHasPermission } from "@/hooks/usePermission";
import { useLayout } from "@/contexts/LayoutContext";
import {
  boundedScrollRootClassName,
  useBoundedScrollRootRef,
} from "@/hooks/useBoundedScrollRoot";
import { useMobileKeyboardFocusGuard } from "@/hooks/useMobileKeyboardFocusGuard";
import {
  mapApiToQuoteListItem,
  useViewQuoteById,
  useSendQuoteMutation,
  useSendQuoteEmailMutation,
  useChangeQuoteStatusMutation,
  useDeleteQuoteMutation,
} from "@/services/quote-service";
import { useGetProfileData } from "@/services/client-service";
import { settingsService, useGetClientHubSettings } from "@/services/settings-service";
import { buildClientHubQuotePreviewUrl } from "./client-hub-preview";
import {
  globalService,
  useCreateProductService,
  useDeleteProductService,
  useUpdateProductService,
} from "@/services/global-service";
import { MODULE } from "@/services/moduleType";
import { AddServiceProductModal } from "@/modules/requests/components/productService/AddServiceProductModal";
import type { AddServiceProductInitialData } from "@/modules/requests/components/productService/AddServiceProductModal";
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
import {
  getProductServiceItemFromMutationResponse,
  useCreateProductService as useCreateSettingsProductService,
  useGetProductsAndServicesSettings,
} from "@/services/product-service";
import { productServiceShowToModalInitial } from "@/modules/jobs/components/detail/jobLineToModalInitial";
import type { QuoteProductServiceItem } from "./components/addQuote/types";
import { AddTextOnlyLineModal } from "@/modules/quotes/components/addQuote/AddTextOnlyLineModal";
import {
  buildQuoteLineItemFormData,
  buildTextOnlyLinePayload,
  parseQuoteLineItemId,
  quoteLinePayloadAsFormData,
} from "./quote-details-line-items";
import { getBackendErrorMessage } from "@/utils/form-errors";
import {
  isProfileEmailVerificationPending,
  resolveProfileEmailAddress,
} from "@/utils/profile-email-verification";
import { VerifyEmailPromptModal } from "@/components/VerifyEmailPromptModal";
import { buildQuoteEditHydrateState } from "./quote-edit-hydrate";
import { RequestClientCard } from "@/modules/requests/components/details/RequestClientCard";
import type { QuoteListItem } from "./types";
import { QuoteDetailsSkeleton } from "./components/QuoteDetailsSkeleton";
import { QuoteOverviewCard } from "./components/QuoteOverviewCard";
import { QuoteRequestedChangeCard } from "./components/QuoteRequestedChangeCard";
import { QuoteInfoCard } from "./components/QuoteInfoCard";
import { QuoteProductServiceDisplayCard } from "./components/QuoteProductServiceDisplayCard";
import { QuoteCustomFieldsCard } from "./components/QuoteCustomFieldsCard";
import { NoteCard } from "@/modules/requests/components/note/NoteCard";
import { QuoteDetailsHeaderActions } from "./components/QuoteDetailsHeaderActions";
import { QuoteDeleteConfirmationModal } from "./components/QuoteDeleteConfirmationModal";
import { SendQuoteEmailModal } from "./components/SendQuoteEmailModal";
import {
  buildSendQuoteEmailDefaultsBundle,
  SEND_QUOTE_EMAIL_TEMPLATE_TYPE,
  type SendQuoteEmailDefaultsBundle,
  type SendQuoteEmailPayload,
} from "./send-quote-email";
import { CollectQuoteSignatureModal } from "./CollectQuoteSignatureModal";

type QuoteLocationState = {
  quote?: QuoteListItem;
  openSendEmail?: boolean;
};

function quoteDetailAddressLines(quote: QuoteListItem): string[] {
  const lines = quote.addressLines?.map((l) => l.trim()).filter(Boolean) ?? [];
  if (lines.length > 0) return lines;
  const single = quote.propertyLine?.trim();
  return single ? [single] : [];
}

export function QuoteDetailsPage() {
  const intl = useIntl();
  const navigate = useNavigate();
  const { quoteId } = useParams<{ quoteId: string }>();
  const location = useLocation();
  const isRTL = intl.locale === "ar";
  const { setHideSidebar } = useLayout();
  const isMobile = useMediaQuery("(max-width: 1000px)");
  const containerWidth = isMobile ? "w-full" : "w-[960px] max-w-[960px]";

  const numericId = quoteId != null && quoteId !== "" ? Number(quoteId) : NaN;
  const locationState = location.state as QuoteLocationState | null;
  const fromState = locationState?.quote;

  const viewQuoteId =
    Number.isFinite(numericId) && numericId > 0 ? numericId : undefined;

  const {
    data: quoteFromApi,
    isLoading,
    isError,
    isFetching,
  } = useViewQuoteById(viewQuoteId);


  const hydrateState = quoteFromApi
    ? buildQuoteEditHydrateState(quoteFromApi)
    : undefined;

  const quote: QuoteListItem | undefined = quoteFromApi
    ? mapApiToQuoteListItem(quoteFromApi)
    : fromState != null && fromState.id === numericId
      ? fromState
      : undefined;


  const hasUpdate = useHasPermission("quotes.update");
  const hasDestroy = useHasPermission("quotes.delete");
  const hasStore = useHasPermission("quotes.store");

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showCollectSignatureModal, setShowCollectSignatureModal] =
    useState(false);

  const [isAddServiceModalOpen, setIsAddServiceModalOpen] = useState(false);
  const [editingServiceItem, setEditingServiceItem] =
    useState<QuoteProductServiceItem | null>(null);
  /** Hydrated from GET line-items/:id — not from quote view products. */
  const [productModalInitial, setProductModalInitial] =
    useState<AddServiceProductInitialData | null>(null);
  const [isTextOnlyModalOpen, setIsTextOnlyModalOpen] = useState(false);
  const [editingTextOnlyItem, setEditingTextOnlyItem] =
    useState<QuoteProductServiceItem | null>(null);
  const [productModalBackendError, setProductModalBackendError] =
    useState<unknown>(null);
  const [pendingCreatedProductFlow, setPendingCreatedProductFlow] = useState<{
    draft: AddServiceProductCreateDraft;
    editingLineId: number | null;
  } | null>(null);
  const [isCreateCatalogProductModalOpen, setIsCreateCatalogProductModalOpen] =
    useState(false);
  const [createCatalogProductApiErrors, setCreateCatalogProductApiErrors] =
    useState<Record<string, string[]> | null>(null);
  const createCatalogProductPayloadRef =
    useRef<ProductServiceSettingsPayload | null>(null);
  /** Snapshot when opening edit — stable for `delete_image` even if `productModalInitial` is cleared before save resolves. */
  const lineModalSnapshotForDeleteImageRef =
    useRef<AddServiceProductInitialData | null>(null);

  const queryClient = useQueryClient();
  const quoteIdStr =
    Number.isFinite(numericId) && numericId > 0 ? String(numericId) : "";
  const { data: productsServicesSettings } =
    useGetProductsAndServicesSettings();
  const showCosts = productsServicesSettings?.show_costs ?? true;

  const invalidateOpts =
    Number.isFinite(numericId) && numericId > 0
      ? { invalidateQuoteId: numericId }
      : undefined;

  const closeServiceModal = useCallback(() => {
    setIsAddServiceModalOpen(false);
    setEditingServiceItem(null);
    setProductModalInitial(null);
    setProductModalBackendError(null);
    lineModalSnapshotForDeleteImageRef.current = null;
  }, []);

  const createLineMutation = useCreateProductService(
    closeServiceModal,
    (err) => setProductModalBackendError(err),
    invalidateOpts,
  );
  const updateLineMutation = useUpdateProductService(
    closeServiceModal,
    (err) => setProductModalBackendError(err),
    invalidateOpts,
  );
  const deleteLineMutation = useDeleteProductService(
    MODULE.QUOTE,
    quoteIdStr,
    undefined,
    undefined,
    invalidateOpts,
  );

  const handleAddLine = useCallback(
    (data: AddServiceProductSavePayload) => {
      if (!Number.isFinite(numericId) || numericId <= 0) return;
      const formData = buildQuoteLineItemFormData(data, numericId, {
        editingLineId: null,
        modalInitial: null,
      });
      createLineMutation.mutate(quoteLinePayloadAsFormData(formData));
    },
    [createLineMutation, numericId],
  );

  const handleOpenTextOnlyModal = useCallback(() => {
    setEditingTextOnlyItem(null);
    setIsTextOnlyModalOpen(true);
  }, []);

  const handleEditTextOnlyItem = useCallback(
    (itemId: string) => {
      const item =
        hydrateState?.serviceItems.find((i) => i.id === itemId) ?? null;
      if (item?.is_text) {
        setEditingTextOnlyItem(item);
        setIsTextOnlyModalOpen(true);
      }
    },
    [hydrateState?.serviceItems],
  );

  const handleTextOnlyAdd = useCallback(
    (text: string) => {
      if (!Number.isFinite(numericId) || numericId <= 0) return;
      const formData = buildTextOnlyLinePayload(text, numericId);
      createLineMutation.mutate(quoteLinePayloadAsFormData(formData));
      setIsTextOnlyModalOpen(false);
    },
    [createLineMutation, numericId],
  );

  const handleTextOnlyUpdate = useCallback(
    (text: string) => {
      if (!Number.isFinite(numericId) || numericId <= 0) return;
      const lineId = editingTextOnlyItem
        ? parseQuoteLineItemId(editingTextOnlyItem.id)
        : undefined;
      if (lineId == null || lineId <= 0) return;
      const formData = buildTextOnlyLinePayload(text, numericId);
      updateLineMutation.mutate({
        productId: lineId,
        payload: quoteLinePayloadAsFormData(formData),
      });
      setIsTextOnlyModalOpen(false);
      setEditingTextOnlyItem(null);
    },
    [editingTextOnlyItem, numericId, updateLineMutation],
  );

  const handleTextOnlyClose = useCallback(() => {
    setIsTextOnlyModalOpen(false);
    setEditingTextOnlyItem(null);
  }, []);

  const handleUpdateLine = useCallback(
    (data: AddServiceProductSavePayload, lineIdOverride?: number) => {
      if (!Number.isFinite(numericId) || numericId <= 0) return;
      const lineId =
        lineIdOverride ??
        (editingServiceItem
          ? parseQuoteLineItemId(editingServiceItem.id)
          : undefined) ??
        (productModalInitial?.lineId
          ? parseQuoteLineItemId(productModalInitial.lineId)
          : undefined);
      if (lineId == null || lineId <= 0) return;
      const formData = buildQuoteLineItemFormData(data, numericId, {
        editingLineId: lineId,
        modalInitial:
          lineModalSnapshotForDeleteImageRef.current ?? productModalInitial,
      });
      updateLineMutation.mutate({
        productId: lineId,
        payload: quoteLinePayloadAsFormData(formData),
      });
    },
    [editingServiceItem, numericId, productModalInitial, updateLineMutation],
  );

  const createCatalogProductMutation = useCreateSettingsProductService(
    (data) => {
      const created = getProductServiceItemFromMutationResponse(data);
      const pendingFlow = pendingCreatedProductFlow;
      const savedSettingsPayload = createCatalogProductPayloadRef.current;
      if (!created || !pendingFlow) {
        toast.error(
          intl.formatMessage({ id: "productsServices.errorLoading" }),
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
          savedSettingsPayload?.name?.trim() || pendingFlow.draft.name.trim(),
        description:
          savedSettingsPayload?.description ?? pendingFlow.draft.description,
        unitPrice:
          savedSettingsPayload?.unit_price ?? pendingFlow.draft.unitPrice,
        unitCost: savedSettingsPayload?.cost ?? pendingFlow.draft.unitCost,
        markupPercent:
          savedSettingsPayload?.markup ?? pendingFlow.draft.markupPercent,
        is_optional: pendingFlow.draft.is_optional,
        is_selected: pendingFlow.draft.is_selected,
      });
      if (pendingFlow.editingLineId != null && pendingFlow.editingLineId > 0) {
        handleUpdateLine(nextLinePayload, pendingFlow.editingLineId);
      } else {
        handleAddLine(nextLinePayload);
      }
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

  const openEditLine = useCallback(
    async (itemId: string) => {
      if (!Number.isFinite(numericId) || numericId <= 0) return;
      const lineId = parseQuoteLineItemId(itemId);
      if (lineId == null) return;
      try {
        const row = await queryClient.fetchQuery({
          queryKey: [
            "productAndService",
            "view",
            MODULE.QUOTE,
            quoteIdStr,
            lineId,
          ],
          queryFn: () =>
            globalService.showProductsAndService(
              lineId,
              MODULE.QUOTE,
              quoteIdStr,
            ),
        });
        setProductModalBackendError(null);
        const item =
          hydrateState?.serviceItems.find((i) => i.id === itemId) ?? null;
        setEditingServiceItem(item);
        const initial: AddServiceProductInitialData = {
          ...productServiceShowToModalInitial(row),
          lineId: itemId,
        };
        setProductModalInitial(initial);
        lineModalSnapshotForDeleteImageRef.current = {
          ...initial,
          attachments: (initial.attachments ?? []).map((a) => ({ ...a })),
        };
        setIsAddServiceModalOpen(true);
      } catch {
        toast.error(intl.formatMessage({ id: "auth.errorGeneric" }));
      }
    },
    [hydrateState?.serviceItems, intl, numericId, queryClient, quoteIdStr],
  );

  const handleDeleteLine = useCallback(
    (itemId: string) => {
      const lineId = parseQuoteLineItemId(itemId);
      if (lineId == null) return;
      deleteLineMutation.mutate(lineId);
    },
    [deleteLineMutation],
  );

  const deleteMutation = useDeleteQuoteMutation();
  const sendMutation = useSendQuoteMutation();
  const changeStatusMutation = useChangeQuoteStatusMutation();

  const [sendEmailModalOpen, setSendEmailModalOpen] = useState(false);
  const [verifyEmailModalOpen, setVerifyEmailModalOpen] = useState(false);
  const [sendEmailBundle, setSendEmailBundle] =
    useState<SendQuoteEmailDefaultsBundle | null>(null);
  const { data: profileData, refetch: refetchProfileData } =
    useGetProfileData();
  const { data: clientHubSettings } = useGetClientHubSettings();
  const pendingSendEmailAfterVerifyRef = useRef(false);
  const openSendEmailFromNavigationRef = useRef(
    locationState?.openSendEmail === true,
  );
  const openSendEmailModalStartedRef = useRef(false);

  const closeSendEmailModal = useCallback(() => {
    setSendEmailBundle(null);
    setSendEmailModalOpen(false);
  }, []);

  const sendEmailMutation = useSendQuoteEmailMutation(
    Number.isFinite(numericId) && numericId > 0 ? numericId : undefined,
    closeSendEmailModal,
  );

  const openSendEmailModal = useCallback(async () => {
    if (quote == null) return;

    try {
      const emailTemplatesRaw = await settingsService.getEmailTemplate(
        SEND_QUOTE_EMAIL_TEMPLATE_TYPE,
      );
      const bundle = buildSendQuoteEmailDefaultsBundle({
        emailTemplatesRaw,
        quote,
        profileData,
        intl,
      });
      setSendEmailBundle(bundle);
      setSendEmailModalOpen(true);
    } catch (error: unknown) {
      const message = getBackendErrorMessage(error);
      toast.error(message || intl.formatMessage({ id: "auth.errorGeneric" }));
    }
  }, [quote, profileData, intl]);

  const attemptOpenSendEmailModal = useCallback(async () => {
    if (isProfileEmailVerificationPending(profileData)) {
      pendingSendEmailAfterVerifyRef.current = true;
      setVerifyEmailModalOpen(true);
      return;
    }

    const profileResult = await refetchProfileData();

    if (isProfileEmailVerificationPending(profileResult.data)) {
      pendingSendEmailAfterVerifyRef.current = true;
      setVerifyEmailModalOpen(true);
      return;
    }

    pendingSendEmailAfterVerifyRef.current = false;
    await openSendEmailModal();
  }, [openSendEmailModal, profileData, refetchProfileData]);

  const handleSendEmailConfirm = useCallback(
    (payload: SendQuoteEmailPayload) => {
      sendEmailMutation.mutate(payload);
    },
    [sendEmailMutation],
  );

  const handleBack = useCallback(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    setTimeout(() => navigate("/quotes"), 100);
  }, [navigate]);

  const handleEdit = useCallback(() => {
    if (!Number.isFinite(numericId) || numericId <= 0) return;
    navigate(`/quotes/${numericId}/edit`, { state: { quote } });
  }, [navigate, numericId, quote]);

  const handleDeleteConfirm = useCallback(() => {
    if (!Number.isFinite(numericId) || numericId <= 0) return;
    setShowDeleteConfirm(false);
    deleteMutation.mutate(numericId, {
      onSuccess: () => {
        toast.success(intl.formatMessage({ id: "quotes.form.deleteSuccess" }));
        navigate("/quotes");
      },
      onError: (err) => {
        toast.error(
          err instanceof Error
            ? err.message
            : intl.formatMessage({ id: "auth.errorGeneric" }),
        );
      },
    });
  }, [deleteMutation, intl, navigate, numericId]);

  const handleSendEmail = useCallback(() => {
    if (!Number.isFinite(numericId) || numericId <= 0) return;
    void attemptOpenSendEmailModal();
  }, [attemptOpenSendEmailModal, numericId]);

  const handleConvertToJob = useCallback(() => {
    if (!Number.isFinite(numericId) || numericId <= 0) return;
    navigate(`/jobs/new?quote_id=${numericId}`);
  }, [navigate, numericId]);

  const handleChangeStatus = useCallback(
    (statusKey: number) => {
      if (!Number.isFinite(numericId) || numericId <= 0) return;
      changeStatusMutation.mutate(
        { quoteId: numericId, statusKey },
        {
          onSuccess: () => {
            toast.success(intl.formatMessage({ id: "changedSuccessfully" }));
          },
          onError: (err) => {
            toast.error(
              err instanceof Error
                ? err.message
                : intl.formatMessage({ id: "auth.errorGeneric" }),
            );
          },
        },
      );
    },
    [changeStatusMutation, intl, numericId],
  );

  const handleCreateSimilar = useCallback(() => {
    if (!Number.isFinite(numericId) || numericId <= 0) return;
    const prefill =
      hydrateState != null &&
      hydrateState.formValues.client_id &&
      hydrateState.formValues.property_id
        ? {
            clientId: hydrateState.formValues.client_id,
            propertyId: hydrateState.formValues.property_id,
            ...(hydrateState.selectedClientName
              ? { clientName: hydrateState.selectedClientName }
              : {}),
            ...(hydrateState.selectedPropertyText
              ? { propertyDisplayText: hydrateState.selectedPropertyText }
              : {}),
          }
        : undefined;
    navigate(`/quotes/new?source_quote_id=${numericId}`, {
      state: prefill ? { similarQuotePrefill: prefill } : undefined,
    });
  }, [hydrateState, navigate, numericId]);

  const openQuotePdfInNewTab = useCallback(() => {
    const lang = localStorage.getItem("lang") ?? "";
    window.open(
      `/quotes/${numericId}/pdf${lang ? `?lang=${lang}` : ""}`,
      "_blank",
      "noopener,noreferrer",
    );
  }, [numericId]);

  const handlePreview = useCallback(() => {
    const uuid = quote?.uuid;
    const loginUrl = clientHubSettings?.client_hub_login_url;
    const tenant = getAuthTenant();
    if (!uuid || !loginUrl || !tenant) {
      toast.warn(intl.formatMessage({ id: "quotes.detail.previewUnavailable" }));
      return;
    }
    let origin = "";
    try {
      origin = new URL(loginUrl).origin;
    } catch {
      origin = "";
    }
    if (!origin) {
      toast.warn(intl.formatMessage({ id: "quotes.detail.previewUnavailable" }));
      return;
    }
    window.open(
      buildClientHubQuotePreviewUrl(origin, tenant, uuid),
      "_blank",
      "noopener,noreferrer",
    );
  }, [quote?.uuid, clientHubSettings?.client_hub_login_url, intl]);

  const handlePrint = openQuotePdfInNewTab;

  const handleCollectSignature = useCallback(() => {
    if (!Number.isFinite(numericId) || numericId <= 0) return;
    setShowCollectSignatureModal(true);
  }, [numericId]);

  useEffect(() => {
    if (!locationState?.openSendEmail) return;
    navigate(location.pathname, {
      replace: true,
      state: locationState.quote ? { quote: locationState.quote } : undefined,
    });
  }, [location.pathname, locationState, navigate]);

  useEffect(() => {
    if (!openSendEmailFromNavigationRef.current) return;
    if (openSendEmailModalStartedRef.current) return;
    if (isLoading || isFetching) return;

    if (quote == null) {
      if (isError) {
        openSendEmailFromNavigationRef.current = false;
      }
      return;
    }

    openSendEmailFromNavigationRef.current = false;
    openSendEmailModalStartedRef.current = true;
    void attemptOpenSendEmailModal();
  }, [attemptOpenSendEmailModal, quote, isError, isLoading, isFetching]);

  useEffect(() => {
    openSendEmailModalStartedRef.current = false;
  }, [numericId]);

  useEffect(() => {
    setHideSidebar(true);
    return () => setHideSidebar(false);
  }, [setHideSidebar]);

  const detailVisible =
    Number.isFinite(numericId) &&
    numericId > 0 &&
    !isLoading &&
    !isError &&
    quote != null;
  const detailScrollRef = useBoundedScrollRootRef(detailVisible);
  useMobileKeyboardFocusGuard({
    enabled: isMobile,
    rootRef: detailScrollRef,
  });

  if (!quoteId || !Number.isFinite(numericId) || numericId <= 0) {
    return (
      <div className="flex min-h-0 flex-col gap-4 p-6">
        <span className="text-sm text-[#6B7280]">
          {intl.formatMessage({ id: "invoices.detail.invalidId" })}
        </span>
      </div>
    );
  }

  if (isLoading) {
    return <QuoteDetailsSkeleton />;
  }

  if (isError) {
    return (
      <div className="-m-6 flex flex-1 items-center justify-center bg-[#EEEEEE] px-4">
        <span className="text-sm text-[#6B7280]">
          {intl.formatMessage({ id: "quotes.detail.loadError" })}
        </span>
      </div>
    );
  }

  if (quote == null) {
    return (
      <div className="-m-6 flex flex-1 items-center justify-center bg-[#EEEEEE] px-4">
        <span className="text-sm text-[#6B7280]">
          {intl.formatMessage({ id: "quotes.detail.notFound" })}
        </span>
      </div>
    );
  }

  const pageTitle = quote.quoteTitle?.trim();

  return (
    <div
      className={`flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-[#EEEEEE] ${isMobile ? "px-4" : "px-0"}`}
    >
      <div
        ref={detailScrollRef}
        tabIndex={-1}
        className={boundedScrollRootClassName}
      >
        <div className="sticky top-0 z-10 flex w-full shrink-0 min-h-[64px] border-b-[0.5px] border-[#E5E7EB] bg-[#EEEEEE]">
          <div
            className={`mx-auto flex min-h-[64px] w-full flex-col items-start justify-between gap-4 py-[15px] md:flex-row md:items-center md:gap-0 ${containerWidth}`}
          >
            <div className="flex min-w-0 items-center gap-2 border-none bg-transparent p-0 text-foreground">
              {isRTL ? (
                <HiMiniArrowRight
                  onClick={handleBack}
                  className="h-5 w-5 shrink-0 cursor-pointer"
                  aria-hidden
                />
              ) : (
                <HiMiniArrowLeft
                  onClick={handleBack}
                  className="h-5 w-5 shrink-0 cursor-pointer"
                  aria-hidden
                />
              )}
              <span className="truncate text-lg font-semibold">
                {pageTitle}
              </span>
              {isFetching ? (
                <span
                  className="ms-2 h-4 w-4 shrink-0 animate-pulse rounded-full bg-gray-300"
                  aria-hidden
                />
              ) : null}
            </div>

            <QuoteDetailsHeaderActions
              quote={quote}
              isRTL={isRTL}
              canUpdate={hasUpdate || hasStore}
              canCreateSimilar={hasStore}
              canDelete={hasDestroy}
              onEdit={handleEdit}
              onDelete={() => setShowDeleteConfirm(true)}
              onSendEmail={handleSendEmail}
              onConvertToJob={handleConvertToJob}
              onCreateSimilar={handleCreateSimilar}
              onChangeStatus={handleChangeStatus}
              onPreview={handlePreview}
              onPrint={handlePrint}
              onCollectSignature={
                hasUpdate ? handleCollectSignature : undefined
              }
              isSendPending={
                sendMutation.isPending || sendEmailMutation.isPending
              }
              isConvertPending={false}
              isStatusChangePending={changeStatusMutation.isPending}
            />
          </div>
        </div>

        <div className="flex w-full flex-col items-center">
          <div
            className={`flex gap-4 ${isMobile ? "flex-col" : "flex-row items-start"} mt-5 pb-10 ${containerWidth}`}
          >
            <div className="flex min-w-0 flex-1 flex-col gap-4">
              <RequestClientCard
                object={{
                  clientName: quote.clientName,
                  clientTitle: quote.clientTitle,
                  clientId: quote.clientId,
                  clientStatus: quote.clientStatus,
                  clientStatusLabel: quote.clientStatusLabel,
                  locationLines: quoteDetailAddressLines(quote),
                }}
              />

              <QuoteInfoCard
                introductionTitle={
                  hydrateState?.formValues.introduction_title ?? ""
                }
                introductionDescription={
                  hydrateState?.formValues.introduction_description ?? ""
                }
                imageFiles={hydrateState?.introductionImage ?? []}
                sectionTitle={intl.formatMessage({
                  id: "quotes.detail.introduction",
                })}
              />
              <QuoteInfoCard
                sectionTitle={intl.formatMessage({
                  id: "quotes.detail.quotationInfo",
                })}
                clientMessage={hydrateState?.formValues.client_message ?? ""}
                contractDisclaimer={
                  hydrateState?.formValues.contract_disclaimer ?? ""
                }
                attachmentFiles={hydrateState?.attachmentFiles ?? []}
                imageFiles={hydrateState?.imageFiles ?? []}
              />
              <QuoteProductServiceDisplayCard
                serviceItems={hydrateState?.serviceItems ?? []}
                totalAmount={quote.totalAmount}
                subtotalAmount={quote.subtotalAmount}
                discountAmount={quote.discountAmount}
                vatAmount={quote.vatAmount}
                balanceAmount={quote.balanceAmount}
                depositAmount={quote.depositAmount}
                paymentSchedule={quote.payment_schedule}
                clientView={quote.clientView}
                canUpdate={hasUpdate}
                onAdd={() => {
                  setEditingServiceItem(null);
                  setProductModalInitial(null);
                  setProductModalBackendError(null);
                  lineModalSnapshotForDeleteImageRef.current = null;
                  setIsAddServiceModalOpen(true);
                }}
                onAddTextOnly={handleOpenTextOnlyModal}
                onEdit={(itemId) => {
                  const item =
                    hydrateState?.serviceItems.find(
                      (i) => i.id === itemId,
                    ) ?? null;
                  if (item?.is_text) {
                    handleEditTextOnlyItem(itemId);
                  } else {
                    void openEditLine(itemId);
                  }
                }}
                onDelete={handleDeleteLine}
                quoteId={numericId}
              />
            </div>

            <div
              className={`${isMobile ? "w-full" : "w-[314px]"} shrink-0 space-y-4`}
            >
              <QuoteOverviewCard quote={quote} />
              <QuoteRequestedChangeCard quote={quote} />
              <QuoteCustomFieldsCard quote={quote} />
              <SidePanel
                title={intl.formatMessage({ id: "client.details.notes" })}
              >
                {(hydrateState?.notes?.length ?? 0) > 0 ? (
                  <ul className="m-0 flex list-none flex-col gap-3 p-0">
                    {hydrateState!.notes.map((note) => (
                      <li key={note.id}>
                        <NoteCard note={note} />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="py-2 text-center text-sm text-[#6B7280]">
                    {intl.formatMessage({ id: "client.details.noNotes" })}
                  </p>
                )}
              </SidePanel>
            </div>
          </div>
        </div>
      </div>

      {sendEmailBundle ? (
        <SendQuoteEmailModal
          isOpen={sendEmailModalOpen}
          onClose={() => {
            if (sendEmailMutation.isPending) return;
            closeSendEmailModal();
          }}
          onSubmit={handleSendEmailConfirm}
          isSubmitting={sendEmailMutation.isPending}
          quoteNumber={`${quote.quoteNumber}`}
          modalTitle={intl.formatMessage(
            { id: "quotes.sendEmail.modalTitle" },
            {
              quoteNumber: `#${quote.quoteNumber}`,
              clientName:
                `${quote.clientTitleKey !== 0 ? `${quote.clientTitle} ` : ""}${quote.clientName}` ||
                "—",
            },
          )}
          defaultValues={sendEmailBundle.defaults}
          templatesByLanguage={sendEmailBundle.templatesByLanguage}
          clientId={quote.clientId}
          clientName={quote.clientName}
          clientEmail={quote.clientEmail}
          quote={quote}
          templateContext={sendEmailBundle.templateContext}
          templateVariables={sendEmailBundle.templateVariables}
        />
      ) : null}
      {verifyEmailModalOpen && (
        <VerifyEmailPromptModal
          isOpen={verifyEmailModalOpen}
          email={resolveProfileEmailAddress(profileData)}
          onClose={() => {
            setVerifyEmailModalOpen(false);
          }}
        />
      )}

      {showDeleteConfirm && (
        <QuoteDeleteConfirmationModal
          isOpen={showDeleteConfirm}
          onConfirm={handleDeleteConfirm}
          onClose={() => setShowDeleteConfirm(false)}
          confirmDisabled={deleteMutation.isPending}
        />
      )}

      {Number.isFinite(numericId) && numericId > 0 ? (
        <CollectQuoteSignatureModal
          isOpen={showCollectSignatureModal}
          quoteId={numericId}
          onClose={() => setShowCollectSignatureModal(false)}
        />
      ) : null}

      <AddTextOnlyLineModal
        isOpen={isTextOnlyModalOpen}
        initialText={
          editingTextOnlyItem?.title ?? editingTextOnlyItem?.name ?? ""
        }
        onClose={handleTextOnlyClose}
        onSave={
          editingTextOnlyItem ? handleTextOnlyUpdate : handleTextOnlyAdd
        }
      />

      <AddServiceProductModal
        isOpen={isAddServiceModalOpen}
        showCosts={showCosts}
        showQuoteOptionalControls
        closeModalOnSave={false}
        backendError={productModalBackendError ?? undefined}
        onClearBackendError={() => setProductModalBackendError(null)}
        onClose={closeServiceModal}
        initialData={productModalInitial}
        onSave={(payload) => {
          const editingLineId =
            (editingServiceItem
              ? parseQuoteLineItemId(editingServiceItem.id)
              : undefined) ??
            (productModalInitial?.lineId
              ? parseQuoteLineItemId(productModalInitial.lineId)
              : undefined);
          if (editingLineId != null && editingLineId > 0) {
            handleUpdateLine(payload, editingLineId);
          } else {
            handleAddLine(payload);
          }
        }}
        onCreateNewProduct={(draft) => {
          const editingLineId =
            (editingServiceItem
              ? parseQuoteLineItemId(editingServiceItem.id)
              : undefined) ??
            (productModalInitial?.lineId
              ? parseQuoteLineItemId(productModalInitial.lineId)
              : undefined);
          setPendingCreatedProductFlow({
            draft,
            editingLineId: editingLineId ?? null,
          });
          createCatalogProductPayloadRef.current =
            lineDraftToSettingsProductPayload(draft);
          setIsAddServiceModalOpen(false);
          setIsCreateCatalogProductModalOpen(true);
        }}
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
        onSave={(payload) => {
          createCatalogProductPayloadRef.current = payload;
          setCreateCatalogProductApiErrors(null);
          createCatalogProductMutation.mutate(payload);
        }}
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
