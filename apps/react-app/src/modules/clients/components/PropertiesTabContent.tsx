import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useIntl } from "react-intl";
import { FiPlus, FiMoreHorizontal } from "react-icons/fi";
import {
    SyncfusionButton,
    SyncfusionInput,
    DropdownMenu,
    Modal,
} from "@jadwalh-field/ui";
import type { PropertyDetail } from "../types";
import { AddPropertyModal } from "./addProperty/AddProperty";

// ─── Mock properties ──────────────────────────────────────────────────────────

const mockProperties: PropertyDetail[] = [
    {
        id: "1",
        title: "Main Office Building",
        short_address: "MOB-001",
        street_1: "123 King Fahd Road",
        city: "Riyadh",
        province: "Riyadh Province",
        tags: [],
        createdAt: "2024-11-15T09:30:00Z",
    },
    {
        id: "2",
        title: "Warehouse A",
        short_address: "WHA-002",
        street_1: "45 Industrial Ave",
        city: "Jeddah",
        province: "Makkah Province",
        tags: [],
        createdAt: "2024-10-01T08:00:00Z",
    },
];

// ─── PropertiesTabContent ─────────────────────────────────────────────────────

export function PropertiesTabContent() {
    const navigate = useNavigate();
    const { clientId } = useParams<{ clientId: string }>();
    const { formatMessage, locale } = useIntl();
    const isRTL = locale === "ar";

    const [searchQuery, setSearchQuery] = useState("");
    const [properties, setProperties] =
        useState<PropertyDetail[]>(mockProperties);
    const [editProperty, setEditProperty] = useState<PropertyDetail | null>(
        null,
    );
    const [deleteProperty, setDeleteProperty] = useState<PropertyDetail | null>(
        null,
    );
    const [isAddOpen, setIsAddOpen] = useState(false);

    const filtered = properties.filter((p) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
            p.title.toLowerCase().includes(q) ||
            p.street_1.toLowerCase().includes(q) ||
            p.city.toLowerCase().includes(q)
        );
    });

    const handleDeleteConfirm = () => {
        if (!deleteProperty) return;
        setProperties((prev) => prev.filter((p) => p.id !== deleteProperty.id));
        setDeleteProperty(null);
    };

    return (
        <div className="flex flex-col gap-3">
            {/* Toolbar */}
            <div className="flex items-center gap-3 pb-3">
                <SyncfusionButton
                    onClick={() => setIsAddOpen(true)}
                    variant="primary"
                    className="syncfusion-btn-compact"
                    style={{ display: "flex", alignItems: "center", gap: "6px" }}
                >
                    <FiPlus size={16} />
                    {formatMessage({ id: "client.details.addNew" })}
                </SyncfusionButton>

                <div className="flex-1">
                    <SyncfusionInput
                        className="input-compact"
                        placeholder={formatMessage({ id: "clients.search" })}
                        value={searchQuery}
                        input={(e: any) => setSearchQuery(e.value || "")}
                    />
                </div>
            </div>

            {/* Property cards */}
            {filtered.length === 0 ? (
                <p className="text-sm text-[#6B7280] text-center py-4">
                    {formatMessage({ id: "property.details.noProperties" })}
                </p>
            ) : (
                filtered.map((property) => (
                    <div
                        key={property.id}
                        className="flex items-start gap-3 px-4 py-3 bg-white rounded-lg border border-[#E5E7EB] w-full h-[70px]"
                    >
                        <div className="flex-1 min-w-0 flex flex-col gap-2">
                            <p className="text-sm text-[#4F46E5] truncate h-5">
                                {property.title}
                            </p>
                            <p className="text-xs text-[#374151] truncate h-4.5">
                                {[property.street_1, property.city]
                                    .filter(Boolean)
                                    .join(", ")}
                            </p>
                        </div>
                        <DropdownMenu
                            width={150}
                            isRTL={isRTL}
                            trigger={
                                <button
                                    type="button"
                                    className="p-1 hover:bg-gray-100 rounded cursor-pointer"
                                    aria-label="More actions"
                                >
                                    <FiMoreHorizontal
                                        size={18}
                                        className="text-[#6B7280]"
                                    />
                                </button>
                            }
                        >
                            {(close) => (
                                <div className="py-1">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            navigate(
                                                `/clients/${clientId}/properties/${property.id}`,
                                            );
                                            close();
                                        }}
                                        className="w-full text-start px-4 py-2 text-sm text-[#374151] hover:bg-gray-50 cursor-pointer"
                                    >
                                        {formatMessage({
                                            id: "property.details.view",
                                        })}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setEditProperty(property);
                                            close();
                                        }}
                                        className="w-full text-start px-4 py-2 text-sm text-[#374151] hover:bg-gray-50 cursor-pointer"
                                    >
                                        {formatMessage({
                                            id: "addClient.edit",
                                        })}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setDeleteProperty(property);
                                            close();
                                        }}
                                        className="w-full text-start px-4 py-2 text-sm text-red-600 hover:bg-gray-50 cursor-pointer"
                                    >
                                        {formatMessage({
                                            id: "addClient.delete",
                                        })}
                                    </button>
                                </div>
                            )}
                        </DropdownMenu>
                    </div>
                ))
            )}

            {/* Add property modal */}
            <AddPropertyModal
                isOpen={isAddOpen}
                onClose={() => setIsAddOpen(false)}
                onSave={() => setIsAddOpen(false)}
                isSaveInFront={false}
            />

            {/* Edit property modal */}
            {editProperty && (
                <AddPropertyModal
                    isOpen={!!editProperty}
                    onClose={() => setEditProperty(null)}
                    onSave={() => setEditProperty(null)}
                    isEditMode={true}
                    initialValues={{
                        id: Number(editProperty.id),
                        title: editProperty.title,
                        short_address: editProperty.short_address,
                        street: editProperty.street_1,
                        city: editProperty.city,
                        province: editProperty.province,
                    }}
                    isSaveInFront={false}
                />
            )}

            {/* Delete confirmation modal */}
            <Modal
                isOpen={!!deleteProperty}
                onClose={() => setDeleteProperty(null)}
                title={formatMessage({
                    id: "property.details.deleteAddress.confirm",
                })}
                maxWidth="400px"
                buttons={[
                    {
                        click: () => setDeleteProperty(null),
                        buttonModel: {
                            content: formatMessage({
                                id: "property.details.deleteAddress.cancel",
                            }),
                        },
                    },
                    {
                        click: handleDeleteConfirm,
                        buttonModel: {
                            isPrimary: true,
                            content: formatMessage({
                                id: "property.details.deleteAddress.yes",
                            }),
                        },
                    },
                ]}
            >
                <></>
            </Modal>
        </div>
    );
}
