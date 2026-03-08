import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { useIntl } from "react-intl";
import { HiXMark, HiOutlineTrash, HiOutlineUser } from "react-icons/hi2";
import { useSelector } from "react-redux";
import { getProfileData } from "@/store/profile.slice";
import { FieldErrorMessage } from "@jadwalh-field/ui";
import { useForm, Controller } from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";
import type { Note, NoteImage } from "./types";
import { ImageLightbox } from "./ImageLightbox";

// ─── Constants ────────────────────────────────────────────────────────────────

export const MAX_FILES = 5;
export const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2 MB

// ─── Types ────────────────────────────────────────────────────────────────────

export interface NoteFormData {
    content: string;
    newImageItems: Array<{ file: File; url: string }>;
    existingImages: NoteImage[];
    /** IDs of images to delete (computed by NotesPanel before calling onSave). */
    deleteImageIds?: string[];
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
    /** True while add/edit mutation is pending (disables submit, shows loading). */
    isSubmitting?: boolean;
}

export function NoteModal({
    isOpen,
    editNote,
    onClose,
    onSave,
    isSubmitting = false,
}: NoteModalProps) {
    const intl = useIntl();
    const profile = useSelector(getProfileData);
    const avatarUrl = profile?.image_url || undefined;
    const objectUrlsRef = useRef<string[]>([]);

    const {
        handleSubmit,
        reset,
        control,
        formState: { errors },
    } = useForm<NoteFormValues>({
        defaultValues: { content: "" },
    });

    const [existingImages, setExistingImages] = useState<NoteImage[]>([]);
    const [newImageItems, setNewImageItems] = useState<
        Array<{ file: File; url: string }>
    >([]);
    const [fileError, setFileError] = useState("");
    const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
    const [isDragging, setIsDragging] = useState(false);

    const formatFileSize = (bytes: number) => {
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    };

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(true);
    };
    const handleDragLeave = () => setIsDragging(false);
    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
        addFiles(Array.from(e.dataTransfer.files));
    };

    // Unified list for lightbox: existing first, then new
    const allLightboxImages = [
        ...existingImages.map((img) => ({ url: img.url })),
        ...newImageItems.map((item) => ({ url: item.url })),
    ];

    // Track the previous isOpen so we only reset on genuine open/close transitions,
    // not on unrelated re-renders (e.g. when the mutation fires and reset's ref changes).
    const prevIsOpenRef = useRef(false);

    useEffect(() => {
        const wasOpen = prevIsOpenRef.current;
        prevIsOpenRef.current = isOpen;

        if (isOpen && !wasOpen) {
            // Modal just opened
            reset({ content: editNote?.content ?? "" });
            setExistingImages(editNote?.images ?? []);
            setFileError("");
        } else if (!isOpen && wasOpen) {
            // Modal just closed – revoke blob URLs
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
        // accept="image/*" restricts the picker, but MIME type may be empty on some systems
        const imageFiles = files.filter(
            (f) =>
                f.type.startsWith("image/") ||
                /\.(jpe?g|png|gif|webp|bmp|svg)$/i.test(f.name),
        );
        const totalCount =
            existingImages.length + newImageItems.length + imageFiles.length;

        if (totalCount > MAX_FILES) {
            setFileError(
                intl.formatMessage({
                    id: "client.details.notes.filesCountLimit",
                }),
            );
            return;
        }
        for (const file of imageFiles) {
            if (file.size > MAX_FILE_SIZE) {
                setFileError(
                    intl.formatMessage({
                        id: "client.details.notes.fileSizeLimit",
                    }),
                );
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
            objectUrlsRef.current = objectUrlsRef.current.filter(
                (u) => u !== url,
            );
            return prev.filter((_, i) => i !== index);
        });
        setFileError("");
    };

    const handleFormSubmit = handleSubmit((data) => {
        onSave(
            { content: data.content.trim(), newImageItems, existingImages },
            editNote?.id,
        );
    });

    const cancelLabel = intl.formatMessage({
        id: "client.details.notes.cancel",
    });
    const saveLabel = intl.formatMessage({
        id: editNote ? "client.details.notes.save" : "client.details.notes.add",
    });
    const addTitle = intl.formatMessage({
        id: "client.details.notes.addTitle",
    });

    const authorName = editNote
        ? `${editNote.authorFirstName} ${editNote.authorLastName}`
        : "";
    const formattedDate = editNote
        ? intl.formatDate(editNote.createdAt, {
              year: "numeric",
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
          })
        : "";
    const createdLabel = intl.formatMessage({
        id: "client.details.notes.created",
    });

    const hasImages = existingImages.length > 0 || newImageItems.length > 0;

    useEffect(() => {
        if (!isOpen) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        document.addEventListener("keydown", onKeyDown);
        return () => document.removeEventListener("keydown", onKeyDown);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    const dialog = (
        <div
            className="fixed inset-0 z-999999 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="note-modal-title"
        >
            <div
                className="absolute inset-0 bg-black/50"
                onClick={onClose}
                aria-hidden
            />
            <div
                className="relative w-full max-w-[520px] rounded-lg bg-white shadow-xl"
                style={{ maxHeight: "90vh" }}
                onClick={(e) => e.stopPropagation()}
            >
                {editNote ? (
                    <div className="flex items-start justify-between px-4 py-4 border-b border-[#E5E7EB]">
                        <div className="flex items-center gap-3">
                            {avatarUrl ? (
                                <img
                                    src={avatarUrl}
                                    alt={authorName}
                                    className="w-9 h-9 rounded-full object-cover shrink-0"
                                />
                            ) : (
                                <div className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center shrink-0">
                                    <HiOutlineUser className="w-5 h-5 text-[#6B7280]" />
                                </div>
                            )}
                            <div>
                                <p id="note-modal-title" className="text-sm font-semibold text-[#111827]">
                                    {authorName}
                                </p>
                                <p className="text-xs text-[#6B7280] mt-0.5">
                                    {createdLabel} {formattedDate}
                                </p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded text-[#9CA3AF] transition-colors hover:text-[#6B7280] focus:outline-none cursor-pointer"
                            aria-label={cancelLabel}
                        >
                            <HiXMark className="h-[18px] w-[18px]" aria-hidden />
                        </button>
                    </div>
                ) : (
                    <div className="flex items-center justify-between px-4 py-4 border-b border-[#E5E7EB]">
                        <h2
                            id="note-modal-title"
                            className="text-base font-semibold leading-6 text-[#111827]"
                        >
                            {addTitle}
                        </h2>
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded text-[#9CA3AF] transition-colors hover:text-[#6B7280] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6B7280]/30 cursor-pointer"
                            aria-label={cancelLabel}
                        >
                            <HiXMark className="h-[18px] w-[18px]" aria-hidden />
                        </button>
                    </div>
                )}
                <div
                    className="overflow-y-auto px-4 pb-4 pt-2"
                    style={{ maxHeight: "70vh" }}
                >
                    <form
                        className="flex flex-col gap-4"
                        onSubmit={(e) => {
                            e.preventDefault();
                            handleFormSubmit(e);
                        }}
                    >
                        {/* Textarea */}
                        <div className="flex flex-col gap-1">
                            <Controller
                                name="content"
                                control={control}
                                rules={{
                                    required: intl.formatMessage({
                                        id: "client.details.notes.required",
                                    }),
                                }}
                                render={({ field }) => (
                                    <textarea
                                        {...field}
                                        maxLength={500}
                                        rows={5}
                                        placeholder={intl.formatMessage({
                                            id: "client.details.notes.placeholder",
                                        })}
                                        className={`w-full px-3 py-2 text-sm border rounded-md outline-none resize-y text-[#111827] placeholder:text-[#9CA3AF] transition-colors ${
                                            errors.content
                                                ? "border-red-400 focus:border-red-500"
                                                : "border-[#D1D5DB] focus:border-[#6B7280]"
                                        }`}
                                    />
                                )}
                            />
                            <ErrorMessage
                                errors={errors}
                                name="content"
                                render={({ message }) => (
                                    <FieldErrorMessage
                                        message={message}
                                        className="mt-1"
                                    />
                                )}
                            />
                        </div>

                        {/* File upload */}
                        <div>
                            {/* Image file rows */}
                            {hasImages && (
                                <div className="flex flex-col gap-1 mb-3">
                                    {existingImages.map((img, i) => (
                                        <div key={img.id} className="flex items-center gap-3 px-3 py-2 rounded-md bg-[#F9FAFB] border border-[#E5E7EB]">
                                            <button
                                                type="button"
                                                onClick={() => removeExistingImage(img.id)}
                                                className="text-red-500 hover:text-red-600 p-0.5 border-none bg-transparent cursor-pointer shrink-0"
                                            >
                                                <HiOutlineTrash className="w-4 h-4" />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setLightboxIndex(i)}
                                                className="p-0 border-none bg-transparent cursor-zoom-in rounded overflow-hidden shrink-0"
                                            >
                                                <img
                                                    src={img.url}
                                                    alt=""
                                                    className="w-10 h-10 object-cover rounded border border-[#E5E7EB]"
                                                />
                                            </button>
                                            <div className="flex-1 min-w-0">
                                                <p className="text-sm text-label truncate">{img.name}</p>
                                                {img.size != null && (
                                                    <p className="text-xs text-[#9CA3AF]">{formatFileSize(img.size)}</p>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                    {newImageItems.map((item, i) => (
                                        <div key={i} className="flex items-center gap-3 px-3 py-2 rounded-md bg-[#F9FAFB] border border-[#E5E7EB]">
                                            <button
                                                type="button"
                                                onClick={() => removeNewImage(i)}
                                                className="text-red-500 hover:text-red-600 p-0.5 border-none bg-transparent cursor-pointer shrink-0"
                                            >
                                                <HiOutlineTrash className="w-4 h-4" />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setLightboxIndex(existingImages.length + i)}
                                                className="p-0 border-none bg-transparent cursor-zoom-in rounded overflow-hidden shrink-0"
                                            >
                                                <img
                                                    src={item.url}
                                                    alt=""
                                                    className="w-10 h-10 object-cover rounded border border-[#E5E7EB]"
                                                />
                                            </button>
                                            <div className="flex-1 min-w-0">
                                                <p className="text-sm text-label truncate">{item.file.name}</p>
                                                <p className="text-xs text-[#9CA3AF]">{formatFileSize(item.file.size)}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}

                            <div
                                className={`border border-dashed rounded-lg px-4 py-5 flex justify-center transition-colors ${isDragging ? "border-[#4F46E5] bg-indigo-50" : "border-[#D1D5DB] bg-[#F9FAFB]"}`}
                                onDragOver={handleDragOver}
                                onDragLeave={handleDragLeave}
                                onDrop={handleDrop}
                            >
                                <label className="text-sm font-medium text-[#4F46E5] border border-[#4F46E5] rounded-sm px-3 py-0.5 hover:bg-indigo-50 transition-colors cursor-pointer">
                                    {intl.formatMessage({
                                        id: "client.details.notes.selectFile",
                                    })}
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
                                <p className="text-xs text-red-500 mt-1">
                                    {fileError}
                                </p>
                            )}
                        </div>

                        <div className="flex justify-end gap-3 pt-4 mt-2">
                            <button
                                type="button"
                                onClick={onClose}
                                disabled={isSubmitting}
                                className="px-4 py-2 text-sm font-medium text-label bg-white border border-[#D1D5DB] rounded-md hover:bg-[#F9FAFB] disabled:opacity-50 disabled:pointer-events-none"
                            >
                                {cancelLabel}
                            </button>
                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="h-9 px-4 text-sm font-medium text-white bg-[#060606] border border-[#060606] rounded-lg hover:bg-black hover:border-black disabled:opacity-70 disabled:pointer-events-none"
                            >
                                {isSubmitting
                                    ? intl.formatMessage({
                                          id: "client.details.notes.saving",
                                      })
                                    : saveLabel}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );

    return (
        <>
            {createPortal(dialog, document.body)}
            {lightboxIndex !== null && (
                <ImageLightbox
                    images={allLightboxImages}
                    index={lightboxIndex}
                    onClose={() => setLightboxIndex(null)}
                    onChange={setLightboxIndex}
                />
            )}
        </>
    );
}
