import type { InvoiceListItem } from "./types";

export function hasInvoiceContractDisclaimerContent(
  invoice: Pick<InvoiceListItem, "clientMessage" | "contractDisclaimerText">,
): boolean {
  return (
    (invoice.clientMessage?.trim() ?? "") !== "" ||
    (invoice.contractDisclaimerText?.trim() ?? "") !== ""
  );
}
