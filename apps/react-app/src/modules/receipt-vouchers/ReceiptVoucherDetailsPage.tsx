import { useCallback, useEffect, useState } from "react";
import { useIntl } from "react-intl";
import { useNavigate, useParams } from "react-router-dom";
import { useMediaQuery } from "usehooks-ts";
import { HiMiniArrowLeft, HiMiniArrowRight } from "react-icons/hi2";
import { DeleteConfirmationModal } from "@jadwalh-field/ui";
import { NotesPanel } from "@/modules/requests/components/note/NotesPanel";
import { useHasPermission } from "@/hooks/usePermission";
import { useLayout } from "@/contexts/LayoutContext";
import {
  boundedScrollRootClassName,
  useBoundedScrollRootRef,
} from "@/hooks/useBoundedScrollRoot";
import {
  useReceiptVoucherById,
  useDeleteReceiptVoucher,
} from "@/services/receipt-vouchers-service";
import { formatAmountWithProfileCurrency } from "@/utils/profile-currency";
import { useSelector } from "react-redux";
import { getProfileData } from "@/store/profile.slice";
import { ReceiptVoucherDetailsSkeleton } from "./components/ReceiptVoucherDetailsSkeleton";
import { ReceiptVoucherDetailsHeaderActions } from "./components/ReceiptVoucherDetailsHeaderActions";
import { ReceiptVoucherInvoiceCard } from "./components/ReceiptVoucherInvoiceCard";
import { ReceiptVoucherOverviewCard } from "./components/ReceiptVoucherOverviewCard";
import { RequestClientCard } from "@/modules/requests/components/details/RequestClientCard";
import { clientBadgeStatus } from "@/modules/clients/utils/clientListMapper";
import type { StatusBadgeStatus } from "@jadwalh-field/ui";

export function ReceiptVoucherDetailsPage() {
  const intl = useIntl();
  const navigate = useNavigate();
  const { voucherId } = useParams<{ voucherId: string }>();
  const isRTL = intl.locale === "ar";
  const { setHideSidebar } = useLayout();
  const isMobile = useMediaQuery("(max-width: 1000px)");
  const containerWidth = isMobile ? "w-full" : "w-[960px] max-w-[960px]";
  const profileData = useSelector(getProfileData);
  const currencyCode = profileData?.currency ?? "";

  const numericId =
    voucherId != null && voucherId !== "" ? Number(voucherId) : NaN;

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const deleteMutation = useDeleteReceiptVoucher();

  const {
    data: voucher,
    isLoading,
    isError,
    isFetching,
  } = useReceiptVoucherById(
    Number.isFinite(numericId) && numericId > 0 ? numericId : undefined,
  );

  const hasUpdate = useHasPermission("invoices.store");
  const hasDestroy = useHasPermission("invoices.store");

  const handleBack = useCallback(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    setTimeout(() => navigate("/receipt-vouchers"), 100);
  }, [navigate]);

  const handleEdit = useCallback(() => {
    if (!Number.isFinite(numericId) || numericId <= 0) return;
    navigate(`/receipt-vouchers/${numericId}/edit`);
  }, [navigate, numericId]);

  const handleDeleteConfirm = useCallback(() => {
    if (!Number.isFinite(numericId) || numericId <= 0) return;
    setShowDeleteConfirm(false);
    deleteMutation.mutate(numericId);
  }, [deleteMutation, numericId]);

  useEffect(() => {
    setHideSidebar(true);
    return () => setHideSidebar(false);
  }, [setHideSidebar]);

  const detailVisible =
    Number.isFinite(numericId) &&
    numericId > 0 &&
    !isLoading &&
    !isError &&
    voucher != null;
  const detailScrollRef = useBoundedScrollRootRef(detailVisible);

  const formatAmount = (item: {
    amount?: number | null;
    amountDisplay?: string;
  }) => {
    if (item.amountDisplay) return item.amountDisplay;
    if (item.amount != null) {
      return formatAmountWithProfileCurrency(item.amount, intl, currencyCode);
    }
    return "\u2014";
  };

  if (!voucherId || !Number.isFinite(numericId) || numericId <= 0) {
    return (
      <div className="flex min-h-0 flex-col gap-4 p-6">
        <span className="text-sm text-[#6B7280]">
          {intl.formatMessage({ id: "receiptVouchers.detail.invalidId" })}
        </span>
      </div>
    );
  }

  if (isLoading) {
    return <ReceiptVoucherDetailsSkeleton />;
  }

  if (isError) {
    return (
      <div className="-m-6 flex flex-1 items-center justify-center bg-[#EEEEEE] px-4">
        <span className="text-sm text-[#6B7280]">
          {intl.formatMessage({ id: "receiptVouchers.detail.loadError" })}
        </span>
      </div>
    );
  }

  if (voucher == null) {
    return (
      <div className="-m-6 flex flex-1 items-center justify-center bg-[#EEEEEE] px-4">
        <span className="text-sm text-[#6B7280]">
          {intl.formatMessage({ id: "receiptVouchers.detail.notFound" })}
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
               {intl.formatMessage({ id: "receiptVouchers.detail.titlePrefix" })} {voucher.voucherNumber}
              </span>
              {isFetching ? (
                <span
                  className="ms-2 h-4 w-4 shrink-0 animate-pulse rounded-full bg-gray-300"
                  aria-hidden
                />
              ) : null}
            </div>

            <ReceiptVoucherDetailsHeaderActions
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
                  clientName: voucher.client?.firstName
                    ? `${voucher.client.firstName} ${voucher.client.lastName}`.trim()
                    : voucher.clientName,
                  clientTitle:
                    voucher.client && voucher.client.titleKey !== 0
                      ? voucher.client.titleValue
                      : undefined,
                  clientId: voucher.clientId ?? voucher.client?.id,
                  clientStatus: voucher.client
                    ? (clientBadgeStatus(
                        voucher.client.statusKey,
                        voucher.client.statusLabel,
                      ) as StatusBadgeStatus)
                    : undefined,
                  clientStatusLabel: voucher.client?.statusLabel,
                }}
              />

              <div className="w-full rounded-lg border-[0.5px] border-[#3C3C434A] bg-white">
                <div className="flex items-center justify-between rounded-t-lg border-b-[0.5px] border-[#3C3C434A] bg-[#F9FAFB] px-4 py-2 min-h-[48px]">
                  <h3 className="text-sm font-semibold text-foreground">
                    {intl.formatMessage(
                      { id: "receiptVouchers.detail.affectedInvoices" },
                      { count: voucher.invoices.length },
                    )}
                  </h3>
                </div>
                <div className="flex flex-col p-3 gap-3">
                  {voucher.invoices.length === 0 ? (
                    <p className="text-center text-sm text-[#6B7280] py-8">
                      {intl.formatMessage({
                        id: "receiptVouchers.detail.noInvoices",
                      })}
                    </p>
                  ) : (
                    voucher.invoices.map((inv) => (
                      <ReceiptVoucherInvoiceCard
                        key={inv.id}
                        invoice={inv}
                        isRTL={isRTL}
                      />
                    ))
                  )}
                </div>
              </div>
            </div>

            <div
              className={`${isMobile ? "w-full" : "w-[314px]"} shrink-0 space-y-4`}
            >
              <ReceiptVoucherOverviewCard
                voucherNumber={voucher.voucherNumber}
                amount={formatAmount(voucher)}
                issuedDate={voucher.issuedDate}
              />
              <NotesPanel
                moduleInfo={{ moduleId: numericId, module: "receipt_voucher" }}
                notes={voucher.notes ?? []}
                onChange={() => {}}
                isInAddView={false}
              />
            </div>
          </div>
        </div>
      </div>

      <DeleteConfirmationModal
        isOpen={showDeleteConfirm}
        title={intl.formatMessage({ id: "receiptVouchers.deleteConfirmTitle" })}
        message={intl.formatMessage({
          id: "receiptVouchers.deleteConfirmMessage",
        })}
        onConfirm={handleDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        confirmLabel={intl.formatMessage({
          id: "receiptVouchers.action.confirmDelete",
        })}
        cancelLabel={intl.formatMessage({
          id: "receiptVouchers.action.cancel",
        })}
        confirmDisabled={deleteMutation.isPending}
      />
    </div>
  );
}
