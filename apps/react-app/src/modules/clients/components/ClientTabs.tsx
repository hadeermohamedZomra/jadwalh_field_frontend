import { useNavigate, useParams } from 'react-router-dom'
import { useIntl } from 'react-intl'
import { HiOutlineMapPin, HiOutlineChevronRight } from 'react-icons/hi2'
import { Tabs, type TabItem } from "@jadwalh-field/ui";
import type { PropertyDetail } from '../types'

// ─── Mock properties ──────────────────────────────────────────────────────────

const mockProperties: PropertyDetail[] = [
    {
        id: '1',
        title: 'Main Office Building',
        short_address: 'MOB-001',
        street_1: '123 King Fahd Road',
        city: 'Riyadh',
        province: 'Riyadh Province',
        tags: [],
        createdAt: '2024-11-15T09:30:00Z',
    },
    {
        id: '2',
        title: 'Warehouse A',
        short_address: 'WHA-002',
        street_1: '45 Industrial Ave',
        city: 'Jeddah',
        province: 'Makkah Province',
        tags: [],
        createdAt: '2024-10-01T08:00:00Z',
    },
]

// ─── Properties tab content ───────────────────────────────────────────────────

function PropertiesTabContent() {
    const navigate = useNavigate()
    const { clientId } = useParams<{ clientId: string }>()
    const intl = useIntl()

    return (
        <div className="flex flex-col gap-2 py-2">
            {mockProperties.map((property) => (
                <button
                    key={property.id}
                    type="button"
                    onClick={() => navigate(`/clients/${clientId}/properties/${property.id}`)}
                    className="flex items-center gap-3 px-4 py-3 bg-[#F9FAFB] rounded-lg border-[0.5px] border-[#3C3C434A] hover:bg-gray-100 transition-colors cursor-pointer text-start w-full"
                >
                    <HiOutlineMapPin className="w-5 h-5 text-[#6B7280] shrink-0" />
                    <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-[#111827] truncate">{property.title}</p>
                        <p className="text-xs text-[#6B7280] truncate">
                            {[property.street_1, property.city].filter(Boolean).join(', ')}
                        </p>
                    </div>
                    <HiOutlineChevronRight className="w-4 h-4 text-[#9CA3AF] shrink-0" />
                </button>
            ))}
            {mockProperties.length === 0 && (
                <p className="text-sm text-[#6B7280] text-center py-4">
                    {intl.formatMessage({ id: 'property.details.noProperties' })}
                </p>
            )}
        </div>
    )
}

// ─── ClientTabs ───────────────────────────────────────────────────────────────

export function ClientTabs() {
    const tabs: TabItem[] = [
        { label: "Schedule", content: <>schedule</> },
        { label: "Requests", content: <>requests</> },
        { label: "Quotes", content: <>quotes</> },
        { label: "Jobs", content: <>jobs</> },
        { label: "Invoices", content: <>invoices</> },
        { label: "Properties", content: <PropertiesTabContent /> },
    ];

    return <Tabs tabs={tabs} />;
}
