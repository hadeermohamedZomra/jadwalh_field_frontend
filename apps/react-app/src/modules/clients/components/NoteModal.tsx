import { useState, useRef, useEffect } from "react";
import { useIntl } from "react-intl";
import { Modal, FieldErrorMessage } from "@jadwalh-field/ui";
import { Controller, useForm } from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";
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

interface NoteFormValues {
    content: string;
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
    const objectUrlsRef = useRef<string[]>([]);

    const {
        control,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm<NoteFormValues>({
        defaultValues: { content: "" },
    });

    const [existingImages, setExistingImages] = useState<NoteImage[]>([]);
    const [newImageItems, setNewImageItems] = useState<Array<{ file: File; url: string }>>([]);
    const [fileError, setFileError] = useState("");

    // Reset form when modal opens / edit note changes
    useEffect(() => {
        if (isOpen) {
            reset({ content: editNote?.content ?? "" });
            setExistingImages(editNote?.images ?? []);
            setFileError("");
        } else {
            // Revoke object URLs that weren't saved
            objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
            objectUrlsRef.current = [];
            setNewImageItems([]);
        }
    }, [isOpen, editNote, reset]);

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

    const handleSave = handleSubmit((data) => {
        // Transfer URL ownership to parent – clear ref without revoking
        objectUrlsRef.current = [];
        onSave({ content: data.content.trim(), newImageItems, existingImages }, editNote?.id);
    });

    const hasImages = existingImages.length > 0 || newImageItems.length > 0;

    return (
        <>
            <style>{`
                .note-save-button {
                    background-color: #000 !important;
                    color: #fff !important;
                    border-radius: 8px !important;
                    padding: 0 16px !important;
                    height: 36px !important;
                    font-size: 14px !important;
                    text-transform: capitalize !important;
                }
            `}</style>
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
                            cssClass: "note-save-button",
                        },
                    },
                ]}
            >
                <form className="flex flex-col gap-4" onSubmit={handleSave}>
                    {/* Textarea */}
                    <Controller
                        name="content"
                        control={control}
                        rules={{
                            required: intl.formatMessage({ id: "client.details.notes.required" }),
                        }}
                        render={({ field }) => (
                            <div className="flex flex-col gap-1">
                                <textarea
                                    {...field}
                                    maxLength={500}
                                    rows={5}
                                    placeholder={intl.formatMessage({ id: "client.details.notes.placeholder" })}
                                    className={`w-full px-3 py-2 text-sm border rounded-md outline-none resize-y text-[#111827] placeholder:text-[#9CA3AF] transition-colors ${
                                        errors.content
                                            ? "border-red-400 focus:border-red-500"
                                            : "border-[#D1D5DB] focus:border-[#6B7280]"
                                    }`}
                                />
                                <ErrorMessage
                                    errors={errors}
                                    name="content"
                                    render={({ message }) => (
                                        <FieldErrorMessage message={message} className="mt-1" />
                                    )}
                                />
                            </div>
                        )}
                    />

                    {/* File upload */}
                    <div>
                        <div className="border border-dashed rounded-lg px-4 py-5 text-center border-[#D1D5DB] bg-[#F9FAFB]">
                            <label className="text-sm font-medium text-[#4F46E5] border border-[#4F46E5] rounded-sm px-3 py-0.5 hover:bg-indigo-50 transition-colors cursor-pointer">
                                {intl.formatMessage({ id: "client.details.notes.selectFile" })}
                                <input
                                    type="file"
                                    accept="image/*"
                                    multiple
                                    className="hidden"
                                    onChange={handleFileChange}
                                />
                            </label>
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
                </form>
            </Modal>
        </>
    );
}
