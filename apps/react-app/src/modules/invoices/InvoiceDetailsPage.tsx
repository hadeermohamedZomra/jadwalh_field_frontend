import { useCallback, useEffect, useRef, useState } from "react";
import { useIntl } from "react-intl";
import { useLocation, useNavigate, useParams } from "react-router-dom";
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
  purgeInvoiceDeleteCheckQuery
} from "@/services/invoice-service";
import { clientService, useGetProfileData } from "@/services/client-service";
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
import { invoiceDetailAddressLines } from "./invoice-list-card-display";
import { InvoiceDetailsSkeleton } from "./components/InvoiceDetailsSkeleton";
import { InvoiceOverviewCard } from "./components/InvoiceOverviewCard";
import { InvoiceContractDisclaimerCard } from "./components/InvoiceContractDisclaimerCard";
import { InvoiceProductServiceCard } from "./components/InvoiceProductServiceCard";
import { InvoiceCustomFieldsCard } from "./components/InvoiceCustomFieldsCard";
import { NoteCard } from "@/modules/requests/components/note/NoteCard";
import { InvoiceDetailsHeaderActions } from "./components/InvoiceDetailsHeaderActions";
import { InvoiceDeleteConfirmationModal } from "./components/InvoiceDeleteConfirmationModal";
import { SendInvoiceEmailModal } from "./components/addInvoice/SendInvoiceEmailModal";
import {
  buildInvoicePdfPreviewUrl,
  buildSendInvoiceEmailContentByLanguage,
  buildSendInvoiceEmailTemplateVariablesFromInvoiceView,
  createEmptyInvoiceEmailTemplatesByLanguage,
  mapNewInvoiceEmailTemplatesFromApi,
  NEW_INVOICE_EMAIL_TEMPLATE_TYPE,
  resolveSendInvoiceEmailDefaultLanguage,
  resolveSendInvoiceEmailCompanyFromProfile,
  type SendInvoiceEmailDefaultsBundle,
  type SendInvoiceEmailPayload,
  type SendInvoiceEmailTemplateContext,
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
    isError,
    isFetching,
  } = useViewInvoiceById(viewInvoiceId);

  const invoice =
    invoiceFromApi ??
    (fromState != null && fromState.id === numericId ? fromState : undefined);

  const hasUpdate = useHasPermission("invoices.store");
  const hasDestroy = useHasPermission("invoices.store");
  const [sendEmailModalOpen, setSendEmailModalOpen] = useState(false);
  const [verifyEmailModalOpen, setVerifyEmailModalOpen] = useState(false);
  const [sendEmailBundle, setSendEmailBundle] =
    useState<SendInvoiceEmailDefaultsBundle | null>(null);
  const { data: profileData, refetch: refetchProfileData } = useGetProfileData();

  const closeSendEmailModal = useCallback(() => {
    setSendEmailBundle(null);
    setSendEmailModalOpen(false);
  }, []);

  const sendInvoiceMutation = useSendInvoiceById(
    Number.isFinite(numericId) && numericId > 0 ? numericId : undefined,
    closeSendEmailModal,
  );
  const openSendEmailFromNavigationRef = useRef(false);

  const handleBack = useCallback(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    setTimeout(() => navigate("/invoices"), 100);
  }, [navigate]);

  const handleEdit = useCallback(() => {
    if (!Number.isFinite(numericId) || numericId <= 0) return;
    navigate(`/invoices/${numericId}/edit`, { state: { invoice } });
  }, [navigate, numericId, invoice]);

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
        fetchedBundle.defaultReplyTo ??
        (profileEmail || undefined);

      const clientEmail = invoice.clientEmail?.trim();
      let clientView: Awaited<ReturnType<typeof clientService.getClientView>> | null =
        null;

      if (invoice.clientId != null && invoice.clientId > 0) {
        try {
          clientView = await clientService.getClientView(invoice.clientId);
        } catch {
          // Template variables fall back to invoice row data when client view fails.
        }
      }

      const profileCompany = resolveSendInvoiceEmailCompanyFromProfile(profileData);
      let companyEmail = profileCompany.companyEmail;
      let companyName = profileCompany.companyName;
      let companyPhoneCountryCode = profileCompany.companyPhoneCountryCode;
      let companyPhoneNationalNumber = profileCompany.companyPhoneNationalNumber;
      try {
        const companyDetails = await settingsService.getCompanyDetails();
        companyEmail =
          companyEmail ||
          companyDetails.company_profile.email?.trim() ||
          "";
        companyName =
          companyName ||
          companyDetails.company_profile.company_name?.trim() ||
          "";
        companyPhoneCountryCode =
          companyPhoneCountryCode ??
          companyDetails.company_profile.phone_country_code;
        companyPhoneNationalNumber =
          companyPhoneNationalNumber ??
          companyDetails.company_profile.phone_national_number;
      } catch {
        // Fall back to profile company when company settings are unavailable.
      }

      const templateContext: SendInvoiceEmailTemplateContext = {
        dateFormat: profileData?.regional_settings?.date_format,
        currencyCode: profileData?.currency,
        clientView,
        companyName,
        companyEmail,
        companyPhoneCountryCode,
        companyPhoneNationalNumber,
      };

      const templateVariables = buildSendInvoiceEmailTemplateVariablesFromInvoiceView(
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
        templatesByLanguage = mapNewInvoiceEmailTemplatesFromApi(
          emailTemplateBody,
        );
      } catch {
        // Keep empty templates when settings template is unavailable.
      }

      const defaultLanguage = resolveSendInvoiceEmailDefaultLanguage(intl.locale);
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
        clientDisplayName: fetchedBundle.clientDisplayName ?? invoice.clientName,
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
      setVerifyEmailModalOpen(true);
      return;
    }

    const profileResult = await refetchProfileData();

    if (isProfileEmailVerificationPending(profileResult.data)) {
      setVerifyEmailModalOpen(true);
      return;
    }

    await openSendEmailModal();
  }, [openSendEmailModal, profileData, refetchProfileData]);

  const handleSendEmailConfirm = useCallback(
    (payload: SendInvoiceEmailPayload) => {
      sendInvoiceMutation.mutate(payload);
    },
    [sendInvoiceMutation],
  );

  useEffect(() => {
    const state = location.state as InvoiceLocationState | null;
    if (!state?.openSendEmail) return;

    openSendEmailFromNavigationRef.current = true;
    navigate(location.pathname, {
      replace: true,
      state: state.invoice ? { invoice: state.invoice } : undefined,
    });
  }, [location.pathname, location.state, navigate]);

  useEffect(() => {
    if (!openSendEmailFromNavigationRef.current) return;
    if (isLoading) return;
    if (invoice == null) {
      openSendEmailFromNavigationRef.current = false;
      return;
    }
    openSendEmailFromNavigationRef.current = false;
    void attemptOpenSendEmailModal();
  }, [invoice, isLoading, attemptOpenSendEmailModal]);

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
                {invoice.subject?.trim() ||
                  intl.formatMessage(
                    { id: "invoices.detail.pageTitle" },
                    { number: invoice.invoiceNumberDisplay },
                  )}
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
              invoiceId={numericId}
              isRTL={isRTL}
              canUpdate={hasUpdate}
              canDelete={hasDestroy}
              onEdit={handleEdit}
              onDelete={() => setShowDeleteConfirm(true)}
              onSendInvoice={() => void attemptOpenSendEmailModal()}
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
          modalTitle={intl.formatMessage(
            { id: "invoices.sendEmail.modalTitle" },
            {
              invoiceNumber: invoice.invoiceNumberDisplay?.trim() || "—",
              clientName:
                sendEmailBundle.clientDisplayName ||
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
        onClose={() => setVerifyEmailModalOpen(false)}
      />
      {showDeleteConfirm ? (
        <InvoiceDeleteConfirmationModal
          invoiceId={numericId}
          onConfirm={handleDeleteConfirm}
          onClose={() => setShowDeleteConfirm(false)}
          confirmDisabled={deleteInvoiceMutation.isPending}
        />
      ) : null}
    </div>
  );
}
