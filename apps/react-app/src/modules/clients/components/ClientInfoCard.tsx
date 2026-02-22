import { useState } from "react";
import { useIntl } from "react-intl";
import { HiPlus } from "react-icons/hi2";
import { TagBadge, Modal } from "@jadwalh-field/ui";
import type { ClientDetail } from "../types";

interface ClientInfoCardProps {
    client: ClientDetail;
}

export function ClientInfoCard({ client }: ClientInfoCardProps) {
    const intl = useIntl();
    const [tags, setTags] = useState(client.tags);
    const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
    const [showAddTagModal, setShowAddTagModal] = useState(false);
    const [tagTitle, setTagTitle] = useState("");
    const [tagTitleError, setTagTitleError] = useState("");

    const handleDeleteConfirm = () => {
        setTags((prev) => prev.filter((t) => t.id !== pendingDeleteId));
        setPendingDeleteId(null);
    };

    const handleAddTagOpen = () => {
        setTagTitle("");
        setTagTitleError("");
        setShowAddTagModal(true);
    };

    const handleAddTagClose = () => {
        setShowAddTagModal(false);
        setTagTitle("");
        setTagTitleError("");
    };

    const validateTagTitle = (value: string): string => {
        if (!value.trim()) {
            return intl.formatMessage({ id: "client.details.addTag.required" });
        }
        if (/[^a-zA-Z0-9\u0600-\u06FF\s]/.test(value)) {
            return intl.formatMessage({ id: "client.details.addTag.specialChars" });
        }
        return "";
    };

    const handleTagTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        setTagTitle(value);
        if (tagTitleError) {
            setTagTitleError(validateTagTitle(value));
        }
    };

    const handleAddTagSave = () => {
        const error = validateTagTitle(tagTitle);
        if (error) {
            setTagTitleError(error);
            return;
        }
        setTags((prev) => [
            ...prev,
            { id: `tag-${Date.now()}`, label: tagTitle.trim(), color: "" },
        ]);
        handleAddTagClose();
    };

    return (
        <div className="w-full bg-[#F9FAFB] rounded-lg border-[0.5px] border-[#3C3C434A]">
            <div className="flex flex-col px-6 py-3 rounded-t-lg bg-[#F9FAFB]">
                <h2 className="text-lg text-[#111827] font-semibold">
                    {client.name}
                </h2>
                <p className="text-sm text-[#6B7280]">{client.company}</p>
            </div>
            <div className="px-6 pb-4 flex items-center gap-2 flex-wrap">
                {tags.map((tag) => (
                    <TagBadge
                        key={tag.id}
                        label={tag.label}
                        size="sm"
                        onRemove={() => setPendingDeleteId(tag.id)}
                    />
                ))}
                <button
                    type="button"
                    onClick={handleAddTagOpen}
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

            <Modal
                isOpen={showAddTagModal}
                onClose={handleAddTagClose}
                title={intl.formatMessage({ id: "client.details.addTag.title" })}
                maxWidth="400px"
                buttons={[
                    {
                        click: handleAddTagClose,
                        buttonModel: {
                            content: intl.formatMessage({
                                id: "client.details.addTag.cancel",
                            }),
                        },
                    },
                    {
                        click: handleAddTagSave,
                        buttonModel: {
                            isPrimary: true,
                            content: intl.formatMessage({
                                id: "client.details.addTag.save",
                            }),
                        },
                    },
                ]}
            >
                <div className="flex flex-col gap-1.5">
                    <label className="text-sm font-medium text-[#374151]">
                        {intl.formatMessage({ id: "client.details.addTag.label" })}
                    </label>
                    <input
                        type="text"
                        value={tagTitle}
                        onChange={handleTagTitleChange}
                        maxLength={20}
                        placeholder={intl.formatMessage({
                            id: "client.details.addTag.placeholder",
                        })}
                        className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-md outline-none focus:border-[#6B7280] text-[#111827] placeholder:text-[#9CA3AF]"
                    />
                    {tagTitleError && (
                        <p className="text-xs text-red-500">{tagTitleError}</p>
                    )}
                </div>
            </Modal>
        </div>
    );
}
