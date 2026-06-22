import { useCallback, useEffect, useRef, useState } from "react";
import { useIntl } from "react-intl";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useMediaQuery } from "usehooks-ts";
import { HiMiniArrowLeft, HiMiniArrowRight } from "react-icons/hi2";
import { SidePanel } from "@jadwalh-field/ui";
import { useHasPermission } from "@/hooks/usePermission";
import { useLayout } from "@/contexts/LayoutContext";
import {
  boundedScrollRootClassName,
  useBoundedScrollRootRef,
} from "@/hooks/useBoundedScrollRoot";
import { useMobileKeyboardFocusGuard } from "@/hooks/useMobileKeyboardFocusGuard";
import { useDeleteInvoice, purgeInvoiceDeleteCheckQuery, useViewInvoiceById } from "@/services/invoice-service";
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

type InvoiceLocationState = { invoice?: InvoiceListItem };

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
