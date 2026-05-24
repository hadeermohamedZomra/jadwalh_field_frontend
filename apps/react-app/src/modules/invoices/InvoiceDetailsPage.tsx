import { useCallback, useEffect, useState } from "react";
import { useIntl } from "react-intl";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useMediaQuery } from "usehooks-ts";
import {
  HiMiniArrowLeft,
  HiMiniArrowRight,
  HiOutlineChevronDown,
  HiOutlineEllipsisHorizontal,
  HiOutlinePencilSquare,
} from "react-icons/hi2";
import {
  DeleteConfirmationModal,
  DropdownMenu,
  SidePanel,
  SyncfusionButton,
} from "@jadwalh-field/ui";
import { useHasPermission } from "@/hooks/usePermission";
import { useLayout } from "@/contexts/LayoutContext";
import {
  boundedScrollRootClassName,
  useBoundedScrollRootRef,
} from "@/hooks/useBoundedScrollRoot";
import { useDeleteInvoice, useViewInvoiceById, useSendInvoiceById } from "@/services/invoice-service";
import { RequestClientCard } from "@/modules/requests/components/details/RequestClientCard";
import type { InvoiceListItem } from "./types";
import { InvoiceDetailsSkeleton } from "./components/InvoiceDetailsSkeleton";
import { InvoiceOverviewCard } from "./components/InvoiceOverviewCard";
import { InvoiceContractDisclaimerCard } from "./components/InvoiceContractDisclaimerCard";
import { InvoiceProductServiceCard } from "./components/InvoiceProductServiceCard";
import { InvoiceCustomFieldsCard } from "./components/InvoiceCustomFieldsCard";
import { NoteCard } from "@/modules/requests/components/note/NoteCard";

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

  const {
    data: invoiceFromApi,
    isLoading,
    isError,
    isFetching,
  } = useViewInvoiceById(
    Number.isFinite(numericId) && numericId > 0 ? numericId : undefined,
  );

  const invoice =
    invoiceFromApi ??
    (fromState != null && fromState.id === numericId ? fromState : undefined);

  const hasUpdate = useHasPermission("invoices.store");
  const hasDestroy = useHasPermission("invoices.store");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const deleteInvoiceMutation = useDeleteInvoice();
  const sendInvoiceMutation = useSendInvoiceById(numericId);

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
    deleteInvoiceMutation.mutate(numericId, {
      onSettled: () => setShowDeleteConfirm(false),
    });
  }, [deleteInvoiceMutation, numericId]);

  const handleSendInvoice = useCallback(() => {
    if (!Number.isFinite(numericId) || numericId <= 0) return;
    sendInvoiceMutation.mutate();
  }, [sendInvoiceMutation, numericId]);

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

  if (!invoiceId || !Number.isFinite(numericId) || numericId <= 0) {
    return (
      <div className="flex min-h-0 flex-col gap-4 p-6">
        <span className="text-sm text-[#6B7280]">
          {intl.formatMessage({ id: "invoices.detail.invalidId" })}
        </span>
      </div>
    );
  }

  if (isLoading && invoice == null) {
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

            <div className="flex shrink-0 items-center gap-2">
              {hasUpdate ? (
                <SyncfusionButton variant="secondary" onClick={handleEdit}>
                  <span className="flex items-center gap-2">
                    <HiOutlinePencilSquare
                      style={{ width: 16, height: 16, flexShrink: 0 }}
                    />
                    {intl.formatMessage({ id: "invoices.detail.edit" })}
                  </span>
                </SyncfusionButton>
              ) : null}

              <DropdownMenu
                isRTL={isRTL}
                width={200}
                align="right"
                trigger={
                  <button
                    type="button"
                    className="flex h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#D1D5DB] bg-white px-3 text-sm font-medium text-label transition-colors hover:bg-gray-50"
                  >
                    <HiOutlineEllipsisHorizontal className="h-4 w-4" />
                    {intl.formatMessage({ id: "settings.more" })}
                    <HiOutlineChevronDown className="h-4 w-4 opacity-70" />
                  </button>
                }
              >
                {(close) => (
                  <div className="py-1">
                    {hasDestroy ? (
                      <button
                        type="button"
                        onClick={() => {
                          setShowDeleteConfirm(true);
                          close();
                        }}
                        className="w-full cursor-pointer border-none bg-transparent px-4 py-2 text-start text-sm text-label hover:bg-gray-50"
                      >
                        {intl.formatMessage({ id: "invoices.detail.delete" })}
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => {
                        handleSendInvoice();
                        close();
                      }}
                      className="w-full cursor-pointer border-none bg-transparent px-4 py-2 text-start text-sm text-label hover:bg-gray-50"
                    >
                      {intl.formatMessage({ id: "invoices.detail.sendEmail" })}
                    </button>
                  </div>
                )}
              </DropdownMenu>
            </div>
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
                  location: invoice.propertyLine || undefined,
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

      <DeleteConfirmationModal
        isOpen={showDeleteConfirm}
        title={intl.formatMessage({
          id: "invoices.detail.deleteConfirmTitle",
        })}
        message={intl.formatMessage({
          id: "invoices.detail.deleteConfirmMessage",
        })}
        onConfirm={handleDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        cancelLabel={intl.formatMessage({ id: "client.details.deleteTag.no" })}
        confirmLabel={intl.formatMessage({
          id: "client.details.deleteTag.yes",
        })}
      />
    </div>
  );
}
