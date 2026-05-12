import { useCallback, useEffect } from "react";
import { useIntl } from "react-intl";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useMediaQuery } from "usehooks-ts";
import { HiMiniArrowLeft, HiMiniArrowRight } from "react-icons/hi2";
import { toast } from "react-toastify";
import { SidePanel, SyncfusionButton } from "@jadwalh-field/ui";
import { useLayout } from "@/contexts/LayoutContext";
import {
  boundedScrollRootClassName,
  useBoundedScrollRootRef,
} from "@/hooks/useBoundedScrollRoot";
import { useInvoiceListItem } from "@/services/invoice-service";
import { RequestClientCard } from "@/modules/requests/components/details/RequestClientCard";
import type { InvoiceListItem } from "./types";
import { InvoiceDetailsSkeleton } from "./components/InvoiceDetailsSkeleton";
import { InvoiceOverviewCard } from "./components/InvoiceOverviewCard";
import { InvoiceContractDisclaimerCard } from "./components/InvoiceContractDisclaimerCard";
import { InvoiceProductServiceCard } from "./components/InvoiceProductServiceCard";
import { InvoiceCustomFieldsCard } from "./components/InvoiceCustomFieldsCard";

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
  const placeholderInvoice =
    fromState != null && fromState.id === numericId ? fromState : undefined;

  // const {
  //   data: invoice,
  //   isLoading,
  //   isError,
  //   isFetching,
  // } = useInvoiceListItem(
  //   Number.isFinite(numericId) && numericId > 0 ? numericId : undefined,
  //   placeholderInvoice,
  // );

  const invoice = {
    id: 1,
    clientName: "John Doe",
    clientTitle: "Mr.",
    clientId: 1,
    clientStatus: "active",
    clientStatusLabel: "Active",
    propertyLine: "123 Main St, Anytown, USA",
    invoiceNumberDisplay: "#123456",
    createdAt: "2021-01-01",
    totalAmount: 100,
    dueDate: "2021-01-01",
    viewedClientHubAt: "2021-01-01",
    paymentTerms: "Net 30",
    paidAt: "2021-01-01",
    salesPerson: "John Doe",
    confirmPaymentDateLabel: "2021-01-01",
    status: "pending",
    statusKey: 1,
    statusLabel: "Pending",
    clientStatusKey: 1,
    companyName: "John Doe Inc.",
    customFields: [],
    clientMessage: "This is a test message",
    contractDisclaimerText: "This is a test disclaimer",
    lineItems: [
      {
        title: "Test Item",
        description: "This is a test description",
        quantity: 1,
        unitPrice: 100,
        lineTotal: 100,
      },
    ],
    subtotalAmount: 100,
    discountAmount: 0,
    vatAmount: 0,
    invoiceBalanceAmount: 100,
  } as InvoiceListItem;

  const handleBack = useCallback(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    setTimeout(() => navigate("/invoices"), 100);
  }, [navigate]);

  useEffect(() => {
    setHideSidebar(true);
    return () => setHideSidebar(false);
  }, [setHideSidebar]);

  // const detailVisible =
  //   Number.isFinite(numericId) &&
  //   numericId > 0 &&
  //   !isLoading &&
  //   !isError &&
  //   invoice != null;
  // const detailScrollRef = useBoundedScrollRootRef(detailVisible);

  if (!invoiceId || !Number.isFinite(numericId) || numericId <= 0) {
    return (
      <div className="flex min-h-0 flex-col gap-4 p-6">
        <span className="text-sm text-[#6B7280]">
          {intl.formatMessage({ id: "invoices.detail.invalidId" })}
        </span>
      </div>
    );
  }

  // if (isLoading && invoice == null) {
  //   return <InvoiceDetailsSkeleton />;
  // }

  // if (isError) {
  //   return (
  //     <div className="-m-6 flex flex-1 items-center justify-center bg-[#EEEEEE] px-4">
  //       <span className="text-sm text-[#6B7280]">
  //         {intl.formatMessage({ id: "invoices.detail.loadError" })}
  //       </span>
  //     </div>
  //   );
  // }

  // if (invoice == null) {
  //   return (
  //     <div className="-m-6 flex flex-1 items-center justify-center bg-[#EEEEEE] px-4">
  //       <span className="text-sm text-[#6B7280]">
  //         {intl.formatMessage({ id: "invoices.detail.notFound" })}
  //       </span>
  //     </div>
  //   );
  // }

  return (
    <div
      className={`flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-[#EEEEEE] ${isMobile ? "px-4" : "px-0"}`}
    >
      <div
        // ref={detailScrollRef}
        tabIndex={-1}
        className={boundedScrollRootClassName}
      >
        <div className="sticky top-0 z-10 flex w-full shrink-0 min-h-[64px] border-b-[0.5px] border-[#E5E7EB] bg-[#EEEEEE]">
          <div
            className={`mx-auto flex flex-col items-start justify-between gap-4 py-[15px] md:flex-row md:items-center md:gap-0 ${containerWidth}`}
          >
            <div className="flex min-w-0 items-center gap-2 border-none bg-transparent p-0 text-foreground">
              {isRTL ? (
                <HiMiniArrowRight
                  onClick={handleBack}
                  className="h-5 w-5 shrink-0 cursor-pointer"
                />
              ) : (
                <HiMiniArrowLeft
                  onClick={handleBack}
                  className="h-5 w-5 shrink-0 cursor-pointer"
                />
              )}
              <span className="truncate text-lg font-semibold">
                {intl.formatMessage(
                  { id: "invoices.detail.pageTitle" },
                  { number: invoice?.invoiceNumberDisplay || `#${invoice?.id}` },
                )}
              </span>
              {/* {isFetching ? (
                <span
                  className="ms-2 h-4 w-4 shrink-0 animate-pulse rounded-full bg-gray-300"
                  aria-hidden
                />
              ) : null} */}
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <SyncfusionButton
                variant="secondary"
                onClick={() =>
                  toast.info(
                    intl.formatMessage({ id: "invoices.detail.shareComingSoon" }),
                  )
                }
              >
                {intl.formatMessage({ id: "invoices.detail.share" })}
              </SyncfusionButton>
              <SyncfusionButton
                variant="secondary"
                onClick={() =>
                  toast.info(
                    intl.formatMessage({
                      id: "invoices.detail.downloadPdfComingSoon",
                    }),
                  )
                }
              >
                {intl.formatMessage({ id: "invoices.detail.downloadPdf" })}
              </SyncfusionButton>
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
                  clientName: invoice?.clientName,
                  clientTitle: invoice?.clientTitle,
                  clientId: invoice?.clientId,
                  clientStatus: invoice?.clientStatus,
                  clientStatusLabel: invoice?.clientStatusLabel,
                  location: invoice?.propertyLine || undefined,
                }}
              />
              <InvoiceContractDisclaimerCard invoice={invoice!} />
              <InvoiceProductServiceCard invoice={invoice!} />
            </div>

            <div
              className={`${isMobile ? "w-full" : "w-[314px]"} shrink-0 space-y-4`}
            >
              <InvoiceOverviewCard invoice={invoice!} />
              <InvoiceCustomFieldsCard invoice={invoice!} />
              <SidePanel
                title={intl.formatMessage({ id: "client.details.notes" })}
                addLabel={intl.formatMessage({ id: "client.details.add" })}
                onAdd={() =>
                  toast.info(
                    intl.formatMessage({ id: "invoices.detail.notesComingSoon" }),
                  )
                }
                showPlusIcon
              >
                <p className="py-2 text-center text-sm text-[#6B7280]">
                  {intl.formatMessage({ id: "client.details.noNotes" })}
                </p>
              </SidePanel>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
