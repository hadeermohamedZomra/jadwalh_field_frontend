import { useIntl } from "react-intl";
import { Tabs, type TabItem } from "@jadwalh-field/ui";
import { ViewRequestsList } from "../../../CommonTabs/viewRequest/ViewRequestsList";
import { ViewJobsList } from "../../../CommonTabs/viewJob/ViewJobsList";

export function PropertyTabs() {
  const intl = useIntl();
  const tabs: TabItem[] = [
    {
      label: intl.formatMessage({ id: "client.details.tabs.schedule" }),
      content: <>schedule</>,
    },
    {
      label: intl.formatMessage({ id: "client.details.tabs.requests" }),
      content: <ViewRequestsList />,
    },
    {
      label: intl.formatMessage({ id: "client.details.tabs.quotes" }),
      content: <>quotes</>,
    },
    {
      label: intl.formatMessage({ id: "client.details.tabs.jobs" }),
      content: <ViewJobsList />,
    },
    {
      label: intl.formatMessage({ id: "client.details.tabs.invoices" }),
      content: <>invoices</>,
    },
  ];

  return <Tabs tabs={tabs} />;
}
