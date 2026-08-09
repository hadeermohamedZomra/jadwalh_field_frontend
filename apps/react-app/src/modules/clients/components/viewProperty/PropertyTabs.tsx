import { useMemo } from "react";
import { useIntl } from "react-intl";
import { useParams, useSearchParams } from "react-router-dom";
import { Tabs, type TabItem } from "@jadwalh-field/ui";
import { ViewRequestsList } from "../../../CommonTabs/requestsTab/ViewRequestsList";
import { ViewJobsList } from "../../../CommonTabs/jobsTab/ViewJobsList";
import { ViewInvoicesList } from "../../../CommonTabs/invoicesTab/ViewInvoicesList";
import { ViewQuotesList } from "../../../CommonTabs/quotesTab/ViewQuotesList";
import { PropertyVisitsTab } from "./PropertyVisitsTab";

import type { ViewRequestsListPrefill } from "@/modules/requests/types";

type PropertyTabId = "schedule" | "requests" | "quotes" | "jobs" | "invoices";

const TAB_IDS: PropertyTabId[] = [
  "schedule",
  "requests",
  "quotes",
  "jobs",
  "invoices",
];

export function PropertyTabs({
  requestPrefill,
}: {
  requestPrefill?: ViewRequestsListPrefill;
} = {}) {
  const intl = useIntl();
  const [searchParams, setSearchParams] = useSearchParams();
  const { propertyId, clientId } = useParams<{
    propertyId: string;
    clientId: string;
  }>();

  const tabParam = searchParams.get("tab");
  const activeIndex = useMemo(() => {
    if (tabParam && TAB_IDS.includes(tabParam as PropertyTabId)) {
      return TAB_IDS.indexOf(tabParam as PropertyTabId);
    }
    return 0;
  }, [tabParam]);

  const tabs: TabItem[] = useMemo(() => {
    const label = (id: PropertyTabId) =>
      intl.formatMessage({ id: `client.details.tabs.${id}` });

    function tabItemFor(id: PropertyTabId): TabItem {
      switch (id) {
        case "schedule":
          return {
            label: label("schedule"),
            content: (
              <PropertyVisitsTab
                id={clientId?.toString() ?? ""}
                addressId={propertyId?.toString() ?? ""}
              />
            ),
          };
        case "requests":
          return {
            label: label("requests"),
            content: <ViewRequestsList prefill={requestPrefill} />,
          };
        case "quotes":
          return {
            label: label("quotes"),
            content: <ViewQuotesList prefill={requestPrefill} />,
          };
        case "jobs":
          return {
            label: label("jobs"),
            content: <ViewJobsList prefill={requestPrefill} />,
          };
        case "invoices":
          return {
            label: label("invoices"),
            content: (
              <ViewInvoicesList prefill={requestPrefill} scope="property" />
            ),
          };
      }
    }

    return TAB_IDS.map(tabItemFor);
  }, [intl, clientId, propertyId, requestPrefill]);

  const onTabChange = (index: number) => {
    const id = TAB_IDS[index];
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
