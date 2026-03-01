import { useIntl } from "react-intl";
import { Tabs, type TabItem } from "@jadwalh-field/ui";
import { PropertiesTabContent } from './PropertiesTabContent'

export function ClientTabs() {
    const intl = useIntl();
    const tabs: TabItem[] = [
        { label: intl.formatMessage({ id: "client.details.tabs.schedule" }), content: <>schedule</> },
        { label: intl.formatMessage({ id: "client.details.tabs.requests" }), content: <>requests</> },
        { label: intl.formatMessage({ id: "client.details.tabs.quotes" }), content: <>quotes</> },
        { label: intl.formatMessage({ id: "client.details.tabs.jobs" }), content: <>jobs</> },
        { label: intl.formatMessage({ id: "client.details.tabs.invoices" }), content: <>invoices</> },
        { label: intl.formatMessage({ id: "client.details.tabs.properties" }), content: <PropertiesTabContent /> },
    ];

    return <Tabs tabs={tabs} />;
}
