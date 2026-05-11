import { useIntl } from "react-intl";
import { Link, useParams } from "react-router-dom";

/**
 * Placeholder for invoice detail; list navigates here when the user can view invoices.
 */
export function InvoiceDetailsPage() {
  const intl = useIntl();
  const { invoiceId } = useParams();

  return (
    <div className="flex min-h-0 flex-col gap-4 p-6">
      <Link
        to="/invoices"
        className="w-fit text-sm font-medium text-primary hover:underline"
      >
        {intl.formatMessage({ id: "invoices.backToList" })}
      </Link>
      <h1 className="text-[18px] font-semibold text-foreground">
        {intl.formatMessage({ id: "invoices.detailTitle" }, { id: invoiceId })}
      </h1>
    </div>
  );
}
