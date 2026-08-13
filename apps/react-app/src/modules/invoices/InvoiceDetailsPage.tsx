import { useCallback, useEffect, useRef, useState } from "react";
import { useIntl } from "react-intl";
import {
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { useMediaQuery } from "usehooks-ts";
import { HiMiniArrowLeft, HiMiniArrowRight } from "react-icons/hi2";
import { SidePanel } from "@jadwalh-field/ui";
import { toast } from "react-toastify";
import { useHasPermission } from "@/hooks/usePermission";
import { useLayout } from "@/contexts/LayoutContext";
import {
  boundedScrollRootClassName,
  useBoundedScrollRootRef,
} from "@/hooks/useBoundedScrollRoot";
import {
  fetchSendInvoiceEmailDefaultsBundle,
  useDeleteInvoice,
  useSendInvoiceById,
  useViewInvoiceById,
  useInvoiceDetailAction,
  purgeInvoiceDeleteCheckQuery,
} from "@/services/invoice-service";
import { useGetProfileData } from "@/services/client-service";
import { settingsService } from "@/services/settings-service";
import { getBackendErrorMessage } from "@/utils/form-errors";
import {
  isProfileEmailVerificationPending,
  resolveProfileEmailAddress,
} from "@/utils/profile-email-verification";
import { VerifyEmailPromptModal } from "@/components/VerifyEmailPromptModal";
import { useMobileKeyboardFocusGuard } from "@/hooks/useMobileKeyboardFocusGuard";
import { RequestClientCard } from "@/modules/requests/components/details/RequestClientCard";
import type { InvoiceListItem } from "./types";
import { InvoiceDetailActionKey } from "./invoice-detail-actions";
import { invoiceDetailAddressLines } from "./invoice-list-card-display";
import { InvoiceDetailsSkeleton } from "./components/InvoiceDetailsSkeleton";
import { InvoiceOverviewCard } from "./components/InvoiceOverviewCard";
import { InvoiceContractDisclaimerCard } from "./components/InvoiceContractDisclaimerCard";
import { InvoiceProductServiceCard } from "./components/InvoiceProductServiceCard";
import { InvoiceCustomFieldsCard } from "./components/InvoiceCustomFieldsCard";
import { NoteCard } from "@/modules/requests/components/note/NoteCard";
import { InvoiceDetailsHeaderActions } from "./components/InvoiceDetailsHeaderActions";
import { InvoiceDeleteConfirmationModal } from "./components/InvoiceDeleteConfirmationModal";
import { CancelInvoiceConfirmationModal } from "./components/CancelInvoiceConfirmationModal";
import { CancelInvoiceBlockedModal } from "./components/CancelInvoiceBlockedModal";
import { SendInvoiceEmailModal } from "./components/addInvoice/SendInvoiceEmailModal";
import {
  buildInvoicePdfPreviewUrl,
  buildSendInvoiceEmailContentByLanguage,
  buildSendInvoiceEmailTemplateVariablesFromInvoiceView,
  createEmptyInvoiceEmailTemplatesByLanguage,
  mapNewInvoiceEmailTemplatesFromApi,
  NEW_INVOICE_EMAIL_TEMPLATE_TYPE,
  buildSendInvoiceEmailTemplateContextFromProfile,
  clearOpenSendInvoiceEmailAfterSave,
  OPEN_SEND_INVOICE_EMAIL_QUERY_PARAM,
  resolveSendInvoiceEmailDefaultLanguage,
  resolveSendInvoiceEmailLanguageFromToRecipients,
  shouldOpenSendInvoiceEmailForInvoice,
  type SendInvoiceEmailDefaultsBundle,
  type SendInvoiceEmailPayload,
} from "./send-invoice-email";

type InvoiceLocationState = {
  invoice?: InvoiceListItem;
  openSendEmail?: boolean;
};

export function InvoiceDetailsPage() {
  const intl = useIntl();
  const navigate = useNavigate();
  const { invoiceId } = useParams<{ invoiceId: string }>();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const isRTL = intl.locale === "ar";
  const { setHideSidebar } = useLayout();
  const isMobile = useMediaQuery("(max-width: 1000px)");
  const containerWidth = isMobile ? "w-full" : "w-[960px] max-w-[960px]";

  const numericId =
    invoiceId != null && invoiceId !== "" ? Number(invoiceId) : NaN;
  const fromState = (location.state as InvoiceLocationState | null)?.invoice;

  const skipViewFetchRef = useRef(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeletingInvoice, setIsDeletingInvoice] = useState(false);
  const deleteInvoiceMutation = useDeleteInvoice(undefined, () => {
    skipViewFetchRef.current = false;
    setIsDeletingInvoice(false);
  });

  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [showCancelBlocked, setShowCancelBlocked] = useState(false);
  const cancelActionMutation = useInvoiceDetailAction(numericId);


  const handleCancelConfirm = useCallback(() => {
    setShowCancelConfirm(false);
    cancelActionMutation.mutate(InvoiceDetailActionKey.CancelInvoice);
  }, [cancelActionMutation]);

  const viewInvoiceId =
    isDeletingInvoice ||
    skipViewFetchRef.current ||
    deleteInvoiceMutation.isPending ||
    deleteInvoiceMutation.isSuccess
      ? undefined
      : Number.isFinite(numericId) && numericId > 0
        ? numericId
        : undefined;

  const {
    data: invoiceFromApi,
    isLoading,
    isPending,
    isError,
    isFetching,
  } = useViewInvoiceById(viewInvoiceId);


  const invoice =
    invoiceFromApi ??
    (fromState != null && fromState.id === numericId ? fromState : undefined);


    
  const handleCancelInvoice = useCallback(() => {
    if (invoice == null) return;
    if (invoice.hasReceiptVouchers) {
      setShowCancelBlocked(true);
    } else {
      setShowCancelConfirm(true);
    }
  }, [invoice]);

  const hasUpdate = useHasPermission("invoices.store");
  const hasDestroy = useHasPermission("invoices.store");
  const [sendEmailModalOpen, setSendEmailModalOpen] = useState(false);
  const [verifyEmailModalOpen, setVerifyEmailModalOpen] = useState(false);
  const [sendEmailBundle, setSendEmailBundle] =
    useState<SendInvoiceEmailDefaultsBundle | null>(null);
  const { data: profileData, refetch: refetchProfileData } =
    useGetProfileData();

  const closeSendEmailModal = useCallback(() => {
    setSendEmailBundle(null);
    setSendEmailModalOpen(false);
  }, []);

  const sendInvoiceMutation = useSendInvoiceById(
    Number.isFinite(numericId) && numericId > 0 ? numericId : undefined,
    closeSendEmailModal,
  );
  const openSendEmailFromNavigationRef = useRef(false);
  const pendingSendEmailAfterVerifyRef = useRef(false);
  const openSendEmailModalStartedRef = useRef(false);

  const locationState = location.state as InvoiceLocationState | null;
  const hasOpenSendEmailIntent =
    searchParams.get(OPEN_SEND_INVOICE_EMAIL_QUERY_PARAM) === "1" ||
    locationState?.openSendEmail ||
    (Number.isFinite(numericId) &&
      numericId > 0 &&
      shouldOpenSendInvoiceEmailForInvoice(numericId));

  if (hasOpenSendEmailIntent) {
    openSendEmailFromNavigationRef.current = true;
  }

  const handleBack = useCallback(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    setTimeout(() => navigate("/invoices"), 100);
  }, [navigate]);

  const handleEdit = useCallback(() => {
    if (!Number.isFinite(numericId) || numericId <= 0) return;
    navigate(`/invoices/${numericId}/edit`, { state: { invoice } });
  }, [navigate, numericId, invoice]);

  const handleCreateSimilar = useCallback(() => {
    if (!Number.isFinite(numericId) || numericId <= 0) return;
    navigate(`/invoices/new?source_invoice_id=${numericId}`);
  }, [navigate, numericId]);

  const handleCollectPayment = useCallback(() => {
    if (!Number.isFinite(numericId) || numericId <= 0) return;
    navigate(`/receipt-vouchers/new?from_invoice_id=${numericId}`, {
      state: { fromInvoice: invoice },
    });
  }, [navigate, numericId, invoice]);

  const handleDownloadPdf = useCallback(() => {
    const pdfUrl =
      invoice?.pdf?.url?.trim() || buildInvoicePdfPreviewUrl(numericId);
    if (!pdfUrl) {
      toast.warn(
        intl.formatMessage({ id: "invoices.detail.downloadPdfComingSoon" }),
      );
      return;
    }
    window.open(pdfUrl, "_blank", "noopener,noreferrer");
  }, [invoice?.pdf?.url, intl, numericId]);

  const handleDeleteConfirm = useCallback(() => {
    if (!Number.isFinite(numericId) || numericId <= 0) return;
    skipViewFetchRef.current = true;
    setIsDeletingInvoice(true);
    setShowDeleteConfirm(false);
    purgeInvoiceDeleteCheckQuery(numericId);
    deleteInvoiceMutation.mutate(numericId);
  }, [deleteInvoiceMutation, numericId]);

  const openSendEmailModal = useCallback(async () => {
    if (invoice == null) return;

    try {
      const fetchedBundle = await fetchSendInvoiceEmailDefaultsBundle(
        new FormData(),
        numericId,
      );

      const profileEmail = resolveProfileEmailAddress(profileData).trim();
      const defaultReplyTo =
        fetchedBundle.defaultReplyTo ?? (profileEmail || undefined);

      const clientEmail = invoice.clientEmail?.trim();
      const templateContext =
        buildSendInvoiceEmailTemplateContextFromProfile(profileData);

      const templateVariables =
        buildSendInvoiceEmailTemplateVariablesFromInvoiceView(
          {
            invoice,
            language: fetchedBundle.defaults.language,
            ...templateContext,
          },
          intl,
        );

      let templatesByLanguage = createEmptyInvoiceEmailTemplatesByLanguage();
      try {
        const emailTemplateBody = await settingsService.getEmailTemplate(
          NEW_INVOICE_EMAIL_TEMPLATE_TYPE,
        );
        templatesByLanguage =
          mapNewInvoiceEmailTemplatesFromApi(emailTemplateBody);
      } catch {
        // Keep empty templates when settings template is unavailable.
      }

      const defaultLanguage =
        resolveSendInvoiceEmailLanguageFromToRecipients({
          toEmails:
            fetchedBundle.defaults.to.length > 0
              ? fetchedBundle.defaults.to
              : clientEmail
                ? [clientEmail]
                : [],
          contactOptions: fetchedBundle.contactOptions,
          mainClientLanguageKey: fetchedBundle.clientLanguageKey,
          fallback: resolveSendInvoiceEmailDefaultLanguage(intl.locale),
        }) ?? resolveSendInvoiceEmailDefaultLanguage(intl.locale);
      const resolvedContent = buildSendInvoiceEmailContentByLanguage(
        {
          defaultValues: fetchedBundle.defaults,
          templatesByLanguage,
          invoice,
          templateContext,
        },
        intl,
      );
      const activeTemplate = resolvedContent[defaultLanguage];

      const defaults = {
        ...fetchedBundle.defaults,
        language: defaultLanguage,
        to:
          fetchedBundle.defaults.to.length > 0
            ? fetchedBundle.defaults.to
            : clientEmail
              ? [clientEmail]
              : [],
        subject: activeTemplate.subject,
        message: activeTemplate.message,
      };

      const bundle: SendInvoiceEmailDefaultsBundle = {
        ...fetchedBundle,
        defaults,
        templatesByLanguage,
        defaultReplyTo,
        clientDisplayName:
          fetchedBundle.clientDisplayName ?? invoice.clientName,
        templateVariables,
        templateContext,
      };

      setSendEmailBundle(bundle);
      setSendEmailModalOpen(true);
    } catch (error: unknown) {
      const message = getBackendErrorMessage(error);
      toast.error(message || intl.formatMessage({ id: "auth.errorGeneric" }));
    }
  }, [invoice, intl, numericId, profileData]);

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
    (payload: SendInvoiceEmailPayload) => {
      sendInvoiceMutation.mutate(payload);
    },
    [sendInvoiceMutation],
  );

  useEffect(() => {
    if (!locationState?.openSendEmail) return;

    navigate(location.pathname, {
      replace: true,
      state: locationState.invoice
        ? { invoice: locationState.invoice }
        : undefined,
    });
  }, [location.pathname, locationState, navigate]);

  const clearOpenSendEmailQueryParam = useCallback(() => {
    if (searchParams.get(OPEN_SEND_INVOICE_EMAIL_QUERY_PARAM) !== "1") return;
    const next = new URLSearchParams(searchParams);
    next.delete(OPEN_SEND_INVOICE_EMAIL_QUERY_PARAM);
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams]);

  const clearOpenSendEmailIntent = useCallback(() => {
    clearOpenSendEmailQueryParam();
    if (Number.isFinite(numericId) && numericId > 0) {
      clearOpenSendInvoiceEmailAfterSave(numericId);
    }
  }, [clearOpenSendEmailQueryParam, numericId]);

  useEffect(() => {
    if (!openSendEmailFromNavigationRef.current) return;
    if (openSendEmailModalStartedRef.current) return;
    if (isPending || isFetching) return;

    if (invoice == null) {
      if (isError) {
        openSendEmailFromNavigationRef.current = false;
        clearOpenSendEmailIntent();
      }
      return;
    }

    openSendEmailFromNavigationRef.current = false;
    openSendEmailModalStartedRef.current = true;
    clearOpenSendEmailIntent();
    void attemptOpenSendEmailModal();
  }, [
    attemptOpenSendEmailModal,
    clearOpenSendEmailIntent,
    invoice,
    isError,
    isFetching,
    isPending,
  ]);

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
    invoice != null;
  const detailScrollRef = useBoundedScrollRootRef(detailVisible);
  useMobileKeyboardFocusGuard({
    enabled: isMobile,
    rootRef: detailScrollRef,
  });

  if (!invoiceId || !Number.isFinite(numericId) || numericId <= 0) {
    return (
      <div className="flex min-h-0 flex-col gap-4 p-6">
        <span className="text-sm text-[#6B7280]">
          {intl.formatMessage({ id: "invoices.detail.invalidId" })}
        </span>
      </div>
    );
  }

  if (isLoading) {
    return <InvoiceDetailsSkeleton />;
  }

  if (isError) {
    return (
      <div className="-m-6 flex flex-1 items-center justify-center bg-[#EEEEEE] px-4">
        <span className="text-sm text-[#6B7280]">
          {intl.formatMessage({ id: "invoices.detail.loadError" })}
        </span>
      </div>
    );
  }

  if (invoice == null) {
    return (
      <div className="-m-6 flex flex-1 items-center justify-center bg-[#EEEEEE] px-4">
        <span className="text-sm text-[#6B7280]">
          {intl.formatMessage({ id: "invoices.detail.notFound" })}
        </span>
      </div>
    );
  }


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
                {invoice.subject?.trim() }
              </span>
              {isFetching ? (
                <span
                  className="ms-2 h-4 w-4 shrink-0 animate-pulse rounded-full bg-gray-300"
                  aria-hidden
                />
              ) : null}
            </div>

            <InvoiceDetailsHeaderActions
              invoice={invoice}
              isRTL={isRTL}
              canUpdate={hasUpdate}
              canDelete={hasDestroy}
              onEdit={handleEdit}
              onDelete={() => setShowDeleteConfirm(true)}
              onSendInvoice={() => void attemptOpenSendEmailModal()}
              onCancelInvoice={handleCancelInvoice}
              onCollectPayment={handleCollectPayment}
              onCreateSimilar={handleCreateSimilar}
              onDownloadPdf={handleDownloadPdf}
              isSendPending={sendInvoiceMutation.isPending}
            />
          </div>
        </div>

        <div className="flex w-full flex-col items-center">
          <div
            className={`flex ${isMobile ? "flex-col" : "flex-row items-start"} mt-5 gap-4 pb-10 ${containerWidth}`}
          >
            <div className="flex min-w-0 flex-1 flex-col gap-4">
              <RequestClientCard
                object={{
                  clientName: invoice.clientName,
                  clientTitle: invoice.clientTitle,
                  clientId: invoice.clientId,
                  clientStatus: invoice.clientStatus,
                  clientStatusLabel: invoice.clientStatusLabel,
                  locationLines: invoiceDetailAddressLines(invoice),
                }}
              />
              <InvoiceContractDisclaimerCard invoice={invoice} />
              <InvoiceProductServiceCard invoice={invoice} />
            </div>

            <div
              className={`${isMobile ? "w-full" : "w-[314px]"} shrink-0 space-y-4`}
            >
              <InvoiceOverviewCard invoice={invoice} />
              <InvoiceCustomFieldsCard invoice={invoice} />
              <SidePanel
                title={intl.formatMessage({ id: "client.details.notes" })}
              >
                {(invoice.notes?.length ?? 0) > 0 ? (
                  <ul className="m-0 flex list-none flex-col gap-3 p-0">
                    {invoice.notes!.map((note) => (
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
        <SendInvoiceEmailModal
          isOpen={sendEmailModalOpen}
          onClose={() => {
            if (sendInvoiceMutation.isPending) return;
            closeSendEmailModal();
          }}
          onSubmit={handleSendEmailConfirm}
          isSubmitting={sendInvoiceMutation.isPending}
          templatesByLanguage={sendEmailBundle.templatesByLanguage}
          clientId={invoice.clientId}
          clientName={invoice.clientName}
          clientEmail={invoice.clientEmail}
          clientLanguageKey={sendEmailBundle.clientLanguageKey}
          modalTitle={intl.formatMessage(
            { id: "invoices.sendEmail.modalTitle" },
            {
              invoiceNumber: invoice.invoiceNumberDisplay?.trim() || "—",
              clientName:
                `${invoice.clientTitleKey !== 0 ? `${invoice.clientTitle} ` : ""}${sendEmailBundle.clientDisplayName}` ||
                invoice.clientName?.trim() ||
                "—",
            },
          )}
          invoiceNumber={invoice.invoiceNumberDisplay ?? ""}
          invoicePdfUrl={
            invoice.pdf?.url ??
            sendEmailBundle.invoicePdfUrl ??
            buildInvoicePdfPreviewUrl(numericId)
          }
          defaultValues={sendEmailBundle.defaults}
          defaultReplyTo={sendEmailBundle.defaultReplyTo}
          invoice={invoice}
          templateContext={sendEmailBundle.templateContext}
          templateVariables={sendEmailBundle.templateVariables}
        />
      ) : null}

      <VerifyEmailPromptModal
        isOpen={verifyEmailModalOpen}
        email={resolveProfileEmailAddress(profileData)}
        onClose={() => {
          setVerifyEmailModalOpen(false);
        }}
      />
      {showDeleteConfirm ? (
        <InvoiceDeleteConfirmationModal
          invoiceId={numericId}
          onConfirm={handleDeleteConfirm}
          onClose={() => setShowDeleteConfirm(false)}
          confirmDisabled={deleteInvoiceMutation.isPending}
        />
      ) : null}

      {showCancelConfirm ? (
        <CancelInvoiceConfirmationModal
          isOpen={showCancelConfirm}
          isPending={cancelActionMutation.isPending}
          onConfirm={handleCancelConfirm}
          onClose={() => setShowCancelConfirm(false)}
        />
      ) : null}

      {showCancelBlocked ? (
        <CancelInvoiceBlockedModal
          isOpen={showCancelBlocked}
          invoiceNumberDisplay={invoice.invoiceNumberDisplay}
          onClose={() => setShowCancelBlocked(false)}
        />
      ) : null}
    </div>
  );
}
