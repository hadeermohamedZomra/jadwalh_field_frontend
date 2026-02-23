import { Tabs, type TabItem } from "@jadwalh-field/ui";

export function PropertyTabs() {
    const tabs: TabItem[] = [
        { label: "Schedule", content: <>schedule</> },
        { label: "Requests", content: <>requests</> },
        { label: "Quotes", content: <>quotes</> },
        { label: "Jobs", content: <>jobs</> },
        { label: "Invoices", content: <>invoices</> },
    ];

    return <Tabs tabs={tabs} />;
}
