import { useState } from "react";
import { useIntl } from "react-intl";
import { HiPlus } from "react-icons/hi2";

const TABS = [
    "Schedule",
    "Requests",
    "Quotes",
    "Jobs",
    "Invoices",
    "Properties",
];

export function ClientTabs() {
    const intl = useIntl();
    const [activeTab, setActiveTab] = useState(0);

    return (
        <div className="w-full bg-white rounded-lg border-[0.5px] border-[#3C3C434A] overflow-hidden">
            {/* Tab bar */}
            <div className="flex border-b-[0.5px] border-[#3C3C434A] px-4 bg-[#F9FAFB]">
                {TABS.map((tab, i) => (
                    <button
                        key={tab}
                        type="button"
                        onClick={() => setActiveTab(i)}
                        className={`shrink-0 px-0 py-4 me-6 text-sm font-medium border-b-2 -mb-px transition-colors bg-transparent cursor-pointer border-x-0 border-t-0 ${
                            activeTab === i
                                ? "border-b-[#4F46E5] text-[#4F46E5]"
                                : "border-b-transparent text-[#6B7280] hover:text-[#4F46E5]"
                        }`}
                    >
                        {tab}
                    </button>
                ))}
            </div>

            {/* Tab content */}
            <div className="p-4">
                <button
                    type="button"
                    className="flex items-center gap-2 px-4 py-2 bg-[#111827] text-white text-sm font-medium rounded-lg hover:opacity-90 transition-opacity cursor-pointer border-none"
                >
                    <HiPlus className="w-4 h-4" />
                    {intl.formatMessage({ id: "client.details.addNew" })}
                </button>
            </div>
        </div>
    );
}
