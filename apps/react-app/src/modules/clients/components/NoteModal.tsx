import { useState, useRef, useEffect } from "react";
import { useIntl } from "react-intl";
import { Modal } from "@jadwalh-field/ui";
import type { Note, NoteImage } from "../types";

// ─── Constants ────────────────────────────────────────────────────────────────

export const MAX_FILES = 5;
export const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2 MB

// ─── Types ────────────────────────────────────────────────────────────────────

export interface NoteFormData {
    content: string;
    newImageItems: Array<{ file: File; url: string }>;
    existingImages: NoteImage[];
}

// ─── NoteModal ────────────────────────────────────────────────────────────────

export interface NoteModalProps {
    isOpen: boolean;
    editNote: Note | null;
    onClose: () => void;
    onSave: (data: NoteFormData, noteId?: string) => void;
}

export function NoteModal({ isOpen, editNote, onClose, onSave }: NoteModalProps) {
    const intl = useIntl();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const objectUrlsRef = useRef<string[]>([]);

    const [content, setContent] = useState("");
    const [contentError, setContentError] = useState("");
    const [existingImages, setExistingImages] = useState<NoteImage[]>([]);
    const [newImageItems, setNewImageItems] = useState<Array<{ file: File; url: string }>>([]);
    const [fileError, setFileError] = useState("");
    const [isDragOver, setIsDragOver] = useState(false);

    // Reset form when modal opens / edit note changes
    useEffect(() => {
        if (isOpen) {
            setContent(editNote?.content ?? "");
            setExistingImages(editNote?.images ?? []);
            setContentError("");
            setFileError("");
            setIsDragOver(false);
        } else {
            // Revoke object URLs that weren't saved
            objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
            objectUrlsRef.current = [];
            setNewImageItems([]);
        }
    }, [isOpen, editNote]);

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
        };
    }, []);

    const addFiles = (files: File[]) => {
        const imageFiles = files.filter((f) => f.type.startsWith("image/"));
        const totalCount = existingImages.length + newImageItems.length + imageFiles.length;

        if (totalCount > MAX_FILES) {
            setFileError(intl.formatMessage({ id: "client.details.notes.filesCountLimit" }));
            return;
        }
        for (const file of imageFiles) {
            if (file.size > MAX_FILE_SIZE) {
                setFileError(intl.formatMessage({ id: "client.details.notes.fileSizeLimit" }));
                return;
            }
        }

        setFileError("");
        const items = imageFiles.map((file) => {
            const url = URL.createObjectURL(file);
            objectUrlsRef.current.push(url);
            return { file, url };
        });
        setNewImageItems((prev) => [...prev, ...items]);
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            addFiles(Array.from(e.target.files));
            e.target.value = "";
        }
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragOver(false);
        addFiles(Array.from(e.dataTransfer.files));
    };

    const removeExistingImage = (id: string) => {
        setExistingImages((prev) => prev.filter((img) => img.id !== id));
        setFileError("");
    };

    const removeNewImage = (index: number) => {
        setNewImageItems((prev) => {
            const url = prev[index].url;
            URL.revokeObjectURL(url);
            objectUrlsRef.current = objectUrlsRef.current.filter((u) => u !== url);
            return prev.filter((_, i) => i !== index);
        });
        setFileError("");
    };

    const handleSave = () => {
        if (!content.trim()) {
            setContentError(intl.formatMessage({ id: "client.details.notes.required" }));
            return;
        }
        // Transfer URL ownership to parent – clear ref without revoking
        objectUrlsRef.current = [];
        onSave({ content: content.trim(), newImageItems, existingImages }, editNote?.id);
    };

    const hasImages = existingImages.length > 0 || newImageItems.length > 0;

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={intl.formatMessage({ id: "client.details.notes.noteDetails" })}
            maxWidth="520px"
            buttons={[
                {
                    click: onClose,
                    buttonModel: {
                        content: intl.formatMessage({ id: "client.details.notes.cancel" }),
                    },
                },
                {
                    click: handleSave,
                    buttonModel: {
                        isPrimary: true,
                        content: intl.formatMessage({ id: "client.details.notes.save" }),
                    },
                },
            ]}
        >
            <div className="flex flex-col gap-4">
                {/* Textarea */}
                <div className="flex flex-col gap-1.5">
                    <textarea
                        value={content}
                        onChange={(e) => {
                            setContent(e.target.value);
                            if (contentError && e.target.value.trim()) {
                                setContentError("");
                            }
                        }}
                        maxLength={500}
                        placeholder={intl.formatMessage({ id: "client.details.notes.placeholder" })}
                        rows={5}
                        className={`w-full px-3 py-2 text-sm border rounded-md outline-none resize-y text-[#111827] placeholder:text-[#9CA3AF] transition-colors ${
                            contentError
                                ? "border-red-400 focus:border-red-500"
                                : "border-[#D1D5DB] focus:border-[#6B7280]"
                        }`}
                    />
                    {contentError && (
                        <p className="text-xs text-red-500">{contentError}</p>
                    )}
                </div>

                {/* File upload */}
                <div>
                    <div
                        onDrop={handleDrop}
                        onDragOver={(e) => {
                            e.preventDefault();
                            setIsDragOver(true);
                        }}
                        onDragLeave={() => setIsDragOver(false)}
                        className={`border border-dashed rounded-lg px-4 py-5 text-center transition-colors ${
                            isDragOver
                                ? "border-[#059669] bg-green-50"
                                : "border-[#D1D5DB] bg-[#F9FAFB]"
                        }`}
                    >
                        <span className="text-sm text-[#374151]">
                            {intl.formatMessage({ id: "client.details.notes.dragFiles" })}{" "}
                        </span>
                        <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="text-sm font-medium text-[#059669] border border-[#059669] rounded-full px-3 py-0.5 hover:bg-green-50 transition-colors bg-transparent cursor-pointer"
                        >
                            {intl.formatMessage({ id: "client.details.notes.selectFile" })}
                        </button>
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            multiple
                            className="hidden"
                            onChange={handleFileChange}
                        />
                    </div>

                    {fileError && (
                        <p className="text-xs text-red-500 mt-1">{fileError}</p>
                    )}

                    {/* Image thumbnails */}
                    {hasImages && (
                        <div className="flex gap-2 mt-2 flex-wrap">
                            {existingImages.map((img) => (
                                <div key={img.id} className="relative">
                                    <img
                                        src={img.url}
                                        alt={img.name}
                                        className="w-16 h-16 object-cover rounded-md border border-[#E5E7EB]"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => removeExistingImage(img.id)}
                                        className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-red-500 text-white rounded-full text-xs flex items-center justify-center cursor-pointer border-none leading-none"
                                    >
                                        ×
                                    </button>
                                </div>
                            ))}
                            {newImageItems.map((item, i) => (
                                <div key={i} className="relative">
                                    <img
                                        src={item.url}
                                        alt={item.file.name}
                                        className="w-16 h-16 object-cover rounded-md border border-[#E5E7EB]"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => removeNewImage(i)}
                                        className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-red-500 text-white rounded-full text-xs flex items-center justify-center cursor-pointer border-none leading-none"
                                    >
                                        ×
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </Modal>
    );
}
