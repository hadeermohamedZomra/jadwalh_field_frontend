import { useState, useEffect, useRef, useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useIntl } from "react-intl";
import { FiPlus, FiMoreHorizontal, FiX } from "react-icons/fi";
import {
    SyncfusionButton,
    SyncfusionInput,
    DropdownMenu,
    Modal,
} from "@jadwalh-field/ui";
import type { PropertyDetail } from "../types";
import { AddPropertyModal } from "./addProperty/AddProperty";
import {
    useGetPropertyAddressesInfinite,
    useAddPropertyAddress,
    useEditPropertyAddress,
    useDeletePropertyAddress,
} from "@/services/client-service";
import type { PropertyAddress } from "..";
import { mapApiPropertyToUi } from "../utils/clientListMapper";
import { useHasPermission } from "@/hooks/usePermission";

// ─── PropertiesTabContent ─────────────────────────────────────────────────────

export function PropertiesTabContent() {
    const navigate = useNavigate();
    const { clientId } = useParams<{ clientId: string }>();
    const { formatMessage, locale } = useIntl();
    const isRTL = locale === "ar";

    const hasAddressesStore = useHasPermission("clients.addresses.store");
    const hasAddressesShow = useHasPermission("clients.addresses.show");
    const hasAddressesUpdate = useHasPermission("clients.addresses.update");
    const hasAddressesDestroy = useHasPermission("clients.addresses.destroy");
    const showAddressActions =
        hasAddressesShow || hasAddressesUpdate || hasAddressesDestroy;

    const clientIdNum = Number(clientId) || null;

    const [inputValue, setInputValue] = useState("");
    const [editProperty, setEditProperty] = useState<PropertyDetail | null>(null);
    const [isAddOpen, setIsAddOpen] = useState(false);
    const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
    const loadMoreRef = useRef<HTMLDivElement>(null);

    const isSearchActive = inputValue.length > 0;

    const {
        data,
        fetchNextPage,
        hasNextPage,
        isFetchingNextPage,
        isLoading,
    } = useGetPropertyAddressesInfinite(clientIdNum, inputValue || undefined);

    const properties = useMemo(
        () => (data?.pages ?? []).flatMap((page) => page.data.map(mapApiPropertyToUi)),
        [data?.pages],
    );

    // Infinite scroll sentinel
    useEffect(() => {
        const el = loadMoreRef.current;
        if (!el || !hasNextPage || isFetchingNextPage) return;
        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0]?.isIntersecting) fetchNextPage();
            },
            { rootMargin: "100px", threshold: 0.1 },
        );
        observer.observe(el);
        return () => observer.disconnect();
    }, [fetchNextPage, hasNextPage, isFetchingNextPage]);

    const { mutate: addAddress } = useAddPropertyAddress();
    const { mutate: editAddress } = useEditPropertyAddress();
    const { mutate: deleteAddress } = useDeletePropertyAddress();

    const handleAdd = (data: PropertyAddress) => {
        if (!clientIdNum) return;
        addAddress(
            { clientId: clientIdNum, dto: data },
            { onSuccess: () => setIsAddOpen(false) },
        );
    };

    const handleEdit = (data: PropertyAddress) => {
        if (!clientIdNum || !editProperty) return;
        editAddress(
            { clientId: clientIdNum, addressId: Number(editProperty.id), dto: data },
            { onSuccess: () => setEditProperty(null) },
        );
    };

    const handleDeleteConfirm = () => {
        if (!clientIdNum || !pendingDeleteId) return;
        deleteAddress(
            { clientId: clientIdNum, addressId: Number(pendingDeleteId) },
            { onSuccess: () => setPendingDeleteId(null) },
        );
    };

    if (isLoading) {
        return (
            <div className="flex flex-col gap-3" aria-busy="true">
                {/* Toolbar skeleton */}
                <div className="flex items-center gap-3 pb-3">
                    <div className="h-8 w-24 bg-gray-200 rounded animate-pulse" aria-hidden />
                    <div className="flex-1 h-8 bg-gray-200 rounded animate-pulse" aria-hidden />
                </div>
                {/* Property card skeletons */}
                {Array.from({ length: 3 }).map((_, i) => (
                    <div
                        key={i}
                        className="flex items-start gap-3 px-4 py-3 bg-white rounded-lg border border-[#E5E7EB] w-full h-[70px]"
                        aria-hidden
                    >
                        <div className="flex-1 flex flex-col gap-2">
                            <div className="h-4 w-3/4 bg-gray-200 rounded animate-pulse" />
                            <div className="h-3 w-1/2 bg-gray-200 rounded animate-pulse" />
                        </div>
                        <div className="h-6 w-6 bg-gray-200 rounded animate-pulse shrink-0" />
                    </div>
                ))}
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-3">
            {/* Toolbar */}
            <div className="flex items-center gap-3 pb-3">
                {hasAddressesStore && (
                    <SyncfusionButton
                        onClick={() => setIsAddOpen(true)}
                        variant="primary"
                        className="syncfusion-btn-compact"
                        style={{ display: "flex", alignItems: "center", gap: "6px" }}
                    >
                        <FiPlus size={16} />
                        {formatMessage({ id: "client.details.addNew" })}
                    </SyncfusionButton>
                )}

                <div className="flex-1 relative">
                    <SyncfusionInput
                        className="input-compact"
                        placeholder={formatMessage({ id: "clients.search" })}
                        value={inputValue}
                        input={(e: any) => setInputValue(e.value || "")}
                    />
                    {inputValue.length > 0 && (
                        <button
                            type="button"
                            onClick={() => setInputValue("")}
                            className={`absolute top-1/2 -translate-y-1/2 p-0.5 text-[#6B7280] hover:text-label cursor-pointer ${isRTL ? "left-2" : "right-2"}`}
                        >
                            <FiX size={14} />
                        </button>
                    )}
                </div>
            </div>

            {/* Property cards */}
            {properties.length === 0 ? (
                <p className="text-sm text-[#6B7280] text-center py-4">
                    {isSearchActive
                        ? formatMessage({ id: "clients.noSearchResults" })
                        : formatMessage({ id: "property.details.noProperties" })}
                </p>
            ) : (
                properties.map((property) => (
                    <div
                        key={property.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => navigate(`/clients/${clientId}/properties/${property.id}`)}
                        onKeyDown={(e) => e.key === 'Enter' && navigate(`/clients/${clientId}/properties/${property.id}`)}
                        className="flex items-start gap-3 px-4 py-3 bg-white rounded-lg border border-[#E5E7EB] w-full h-[70px] cursor-pointer hover:bg-gray-50 transition-colors"
                    >
                        <div className="flex-1 min-w-0 flex flex-col gap-2">
                            <p className="text-sm text-[#4F46E5] truncate h-5">
                                {property.title}
                            </p>
                            <p className="text-xs text-[#374151] truncate h-4.5">
                                {[property.street_1, property.city, property.province]
                                    .filter(Boolean)
                                    .join(", ")}
                            </p>
                        </div>
                        {showAddressActions && (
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
                                        {hasAddressesShow && (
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
                                        )}
                                        {hasAddressesUpdate && (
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
                                        )}
                                        {hasAddressesDestroy && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setPendingDeleteId(property.id);
                                                    close();
                                                }}
                                                className="w-full text-start px-4 py-2 text-sm text-red-500 hover:bg-red-50 cursor-pointer"
                                            >
                                                {formatMessage({
                                                    id: "client.details.notes.delete",
                                                })}
                                            </button>
                                        )}
                                    </div>
                                )}
                            </DropdownMenu>
                        )}
                    </div>
                ))
            )}

            {/* Infinite scroll sentinel */}
            <div ref={loadMoreRef} className="h-4 shrink-0" aria-hidden />
            {isFetchingNextPage && (
                <div className="py-2 text-center text-sm text-[#6B7280]">
                    {formatMessage({ id: "loading" })}
                </div>
            )}

            {/* Add property modal */}
            <AddPropertyModal
                isOpen={isAddOpen}
                onClose={() => setIsAddOpen(false)}
                onSave={handleAdd}
            />

            {/* Delete confirmation modal */}
            {pendingDeleteId && (
                <Modal
                    isOpen={!!pendingDeleteId}
                    onClose={() => setPendingDeleteId(null)}
                    maxWidth="400px"
                    buttons={[
                        {
                            click: () => setPendingDeleteId(null),
                            buttonModel: {
                                content: formatMessage({ id: "property.details.deleteAddress.cancel" }),
                            },
                        },
                        {
                            click: handleDeleteConfirm,
                            buttonModel: {
                                isPrimary: true,
                                content: formatMessage({ id: "property.details.deleteAddress.yes" }),
                            },
                        },
                    ]}
                >
                    <p className="text-sm text-[#374151]">
                        {formatMessage({ id: "property.details.deleteAddress.confirm" })}
                    </p>
                </Modal>
            )}

            {/* Edit property modal */}
            {editProperty && (
                <AddPropertyModal
                    isOpen={!!editProperty}
                    onClose={() => setEditProperty(null)}
                    onSave={handleEdit}
                    isEditMode={true}
                    initialValues={{
                        id: Number(editProperty.id),
                        title: editProperty.title,
                        short_address: editProperty.short_address,
                        street: editProperty.street_1,
                        city: editProperty.city,
                        province: editProperty.province,
                    }}
                />
            )}
        </div>
    );
}
