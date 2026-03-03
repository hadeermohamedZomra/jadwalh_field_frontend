import { useState } from "react";
import { useIntl } from "react-intl";
import { HiPlus } from "react-icons/hi2";
import { TagBadge, Modal } from "@jadwalh-field/ui";
import { AddTagModal } from "./addTag/AddTag";
import type { PropertyDetail } from "../types";

interface PropertyInfoCardProps {
    property: PropertyDetail;
}

export function PropertyInfoCard({ property }: PropertyInfoCardProps) {
    const intl = useIntl();
    const [tags, setTags] = useState(property.tags);
    const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
    const [showAddTagModal, setShowAddTagModal] = useState(false);

    const handleDeleteConfirm = () => {
        setTags((prev) => prev.filter((t) => t.id !== pendingDeleteId));
        setPendingDeleteId(null);
    };

    const handleAddTagSave = (tagTitle: string) => {
        setTags((prev) => [
            ...prev,
            { id: `tag-${Date.now()}`, label: tagTitle },
        ]);
        setShowAddTagModal(false);
    };

    const addressLine = [property.street_1, property.city, property.province]
        .filter(Boolean)
        .join(", ");

    return (
        <div className="w-full bg-[#F9FAFB] rounded-lg border-[0.5px] border-[#3C3C434A]">
            <div className="flex flex-col px-6 py-3 rounded-t-lg bg-[#F9FAFB]">
                <h2 className="text-lg text-[#111827] font-semibold">
                    {property.title}
                </h2>
                {addressLine && (
                    <p className="text-sm text-[#6B7280]">{addressLine}</p>
                )}
                {property.short_address && (
                    <p className="text-xs text-[#9CA3AF] mt-0.5">{property.short_address}</p>
                )}
            </div>
            <div className="px-6 pb-4 flex items-center gap-2 flex-wrap">
                {tags.map((tag) => (
                    <TagBadge
                        key={tag.id}
                        label={tag.label}
                        onRemove={() => setPendingDeleteId(tag.id)}
                    />
                ))}
                <button
                    type="button"
                    onClick={() => setShowAddTagModal(true)}
                    className="inline-flex items-center gap-1 h-5 px-2 text-[10px] font-medium border border-dashed border-gray-300 text-gray-400 hover:border-gray-400 hover:text-gray-500 transition-colors cursor-pointer bg-transparent"
                >
                    <HiPlus className="w-2.5 h-2.5" />
                    {intl.formatMessage({ id: "client.details.addTag" })}
                </button>
            </div>

            {pendingDeleteId && (
                <Modal
                    isOpen={!!pendingDeleteId}
                    onClose={() => setPendingDeleteId(null)}
                    maxWidth="400px"
                    buttons={[
                        {
                            click: () => setPendingDeleteId(null),
                            buttonModel: {
                                content: intl.formatMessage({
                                    id: "client.details.deleteTag.no",
                                }),
                            },
                        },
                        {
                            click: handleDeleteConfirm,
                            buttonModel: {
                                isPrimary: true,
                                content: intl.formatMessage({
                                    id: "client.details.deleteTag.yes",
                                }),
                            },
                        },
                    ]}
                >
                    <p className="text-sm text-[#374151]">
                        {intl.formatMessage({
                            id: "client.details.deleteTag.confirm",
                        })}
                    </p>
                </Modal>
            )}

            <AddTagModal
                isOpen={showAddTagModal}
                onClose={() => setShowAddTagModal(false)}
                onSave={handleAddTagSave}
            />
        </div>
    );
}
