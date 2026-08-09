import { useEffect, useMemo } from "react";
import { useIntl } from "react-intl";
import { useParams, useSearchParams } from "react-router-dom";
import { Tabs, type TabItem } from "@jadwalh-field/ui";
import { PropertiesTabContent } from "../viewProperty/PropertiesTabContent";
import { ViewRequestsList } from "../../../CommonTabs/requestsTab/ViewRequestsList";
import { ViewJobsList } from "../../../CommonTabs/jobsTab/ViewJobsList";
import { ViewInvoicesList } from "../../../CommonTabs/invoicesTab/ViewInvoicesList";
import { ViewQuotesList } from "../../../CommonTabs/quotesTab/ViewQuotesList";
import { useHasPermission } from "@/hooks/usePermission";
import { ClientVisitsTab } from "./ClientVisitsTab";
import type { ViewRequestsListPrefill } from "@/modules/requests/types";

type ClientTabId =
  | "schedule"
  | "requests"
  | "quotes"
  | "jobs"
  | "invoices"
  | "properties";

const BASE_TAB_IDS: ClientTabId[] = [
  "schedule",
  "requests",
  "quotes",
  "jobs",
  "invoices",
];

export function ClientTabs({
  jobsPrefill,
}: {
  jobsPrefill?: ViewRequestsListPrefill;
} = {}) {
  const intl = useIntl();
  const [searchParams, setSearchParams] = useSearchParams();
  const hasAddressesIndex = useHasPermission("clients.addresses.index");
  const {clientId} = useParams<{ clientId: string }>();

  const tabIds = useMemo((): ClientTabId[] => {
    return hasAddressesIndex
      ? [...BASE_TAB_IDS, "properties"]
      : [...BASE_TAB_IDS];
  }, [hasAddressesIndex]);

  const tabParam = searchParams.get("tab");
  const activeIndex = useMemo(() => {
    if (tabParam && tabIds.includes(tabParam as ClientTabId)) {
      return tabIds.indexOf(tabParam as ClientTabId);
    }
    return 0;
  }, [tabParam, tabIds]);

  const defaultTabId = tabIds[0] ?? "schedule";

  /** On first load (no/invalid `tab=`), default the first tab in the URL like a manual click would. */
  useEffect(() => {
    if (tabParam && tabIds.includes(tabParam as ClientTabId)) return;
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set("tab", defaultTabId);
        return next;
      },
      { replace: true },
    );
  }, [defaultTabId, setSearchParams, tabIds, tabParam]);

  const tabs: TabItem[] = useMemo(() => {
    const label = (id: ClientTabId) =>
      intl.formatMessage({ id: `client.details.tabs.${id}` });

    function tabItemFor(id: ClientTabId): TabItem {
      switch (id) {
        case "schedule":
          return {
            label: label("schedule"),
            content: <ClientVisitsTab id={clientId?.toString() ?? ""} />,
          };
        case "requests":
          return { label: label("requests"), content: <ViewRequestsList /> };
        case "quotes":
          return {
            label: label("quotes"),
            content: <ViewQuotesList prefill={jobsPrefill} />,
          };
        case "jobs":
          return {
            label: label("jobs"),
            content: <ViewJobsList prefill={jobsPrefill} />,
          };
        case "invoices":
          return {
            label: label("invoices"),
            content: <ViewInvoicesList prefill={jobsPrefill} scope="client" />,
          };
        case "properties":
          return {
            label: label("properties"),
            content: <PropertiesTabContent />,
          };
      }
    }

    return tabIds.map(tabItemFor);
  }, [clientId, intl, tabIds, jobsPrefill]);

  const onTabChange = (index: number) => {
    const id = tabIds[index];
    if (id == null) return;
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set("tab", id);
        return next;
      },
      { replace: true },
    );
  };

  return <Tabs tabs={tabs} activeTab={activeIndex} onTabChange={onTabChange} />;
}
