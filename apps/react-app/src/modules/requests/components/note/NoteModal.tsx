import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { useIntl } from "react-intl";
import { HiXMark, HiOutlineUser } from "react-icons/hi2";
import { useSelector } from "react-redux";
import { getProfileData } from "@/store/profile.slice";
import { FieldErrorMessage } from "@jadwalh-field/ui";
import { FileUpload, type UploadedFile } from "@/components/shared";
import { useForm, Controller } from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";
import type { Note, NoteImage, RequestNote, RequestNoteImage } from "./types";

export type { RequestNote, RequestNoteImage };
import { ImageLightbox } from "./ImageLightbox";

export const MAX_FILES = 3;
export const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2 MB

export interface NoteFormData {
  content: string;
  newImageItems: Array<{ file: File; url: string }>;
  existingImages: NoteImage[];
  deleteImageIds?: string[];
}

interface NoteFormValues {
  content: string;
}

export interface NoteModalProps {
  isOpen: boolean;
  editNote: Note | RequestNote | null;
  onClose: () => void;
  onSave: (data: NoteFormData, noteId: string | undefined, onUploadProgress: (percent: number) => void) => void;
  isSubmitting?: boolean;
}

/** Convert a NoteImage to the UploadedFile shape expected by ImageUpload */
function toUploadedFile(img: NoteImage): UploadedFile {
  return { id: img.id, url: img.url, name: img.name, size: img.size ?? 0 };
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

  const {
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm<NoteFormValues>({ defaultValues: { content: "" } });

  /**
   * All images (existing + newly picked) live here as UploadedFile[].
   * Items that came from the server have no `file` field.
   * Items picked by the user have a `file` field and an object URL.
   */
  const [images, setImages] = useState<UploadedFile[]>([]);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const initialServerIdsRef = useRef<Set<string>>(new Set());
  const imagesRef = useRef<UploadedFile[]>([]);
  const prevIsOpenRef = useRef(false);

  useEffect(() => {
    const wasOpen = prevIsOpenRef.current;
    prevIsOpenRef.current = isOpen;

    if (isOpen && !wasOpen) {
      reset({ content: editNote?.content ?? "" });
      const serverImages = (editNote?.images ?? []).map(toUploadedFile);
      setImages(serverImages);
      imagesRef.current = serverImages;
      initialServerIdsRef.current = new Set(serverImages.map((i) => i.id));
    } else if (!isOpen && wasOpen) {
      imagesRef.current.forEach((img) => { if (img.file != null) URL.revokeObjectURL(img.url); });
      imagesRef.current = [];
      setImages([]);
    }
  }, [isOpen, editNote, reset]);

  useEffect(() => {
    return () => {
      imagesRef.current.forEach((img) => { if (img.file != null) URL.revokeObjectURL(img.url); });
    };
  }, []);

  const handleImagesChange = (next: UploadedFile[]) => {
    const removed = images.filter((img) => img.file != null && !next.some((n) => n.id === img.id));
    removed.forEach((img) => URL.revokeObjectURL(img.url));
    imagesRef.current = next;
    setImages(next);
  };

  const handleFormSubmit = handleSubmit((data) => {
    const newImageItems = images
      .filter((img) => img.file != null)
      .map((img) => ({ file: img.file!, url: img.url }));

    const existingImages: NoteImage[] = images
      .filter((img) => img.file == null)
      .map((img) => ({ id: img.id, url: img.url, name: img.name, size: img.size }));

    const deleteImageIds = [...initialServerIdsRef.current].filter(
      (id) => !images.some((img) => img.id === id)
    );

    if (newImageItems.length > 0) {
      setImages((prev) =>
        prev.map((img) => img.file != null ? { ...img, uploadStatus: "uploading" as const, uploadProgress: 0 } : img)
      );
    }

    onSave(
      { content: data.content.trim(), newImageItems, existingImages, deleteImageIds },
      editNote?.id,
      (percent) => {
        const localImages = imagesRef.current.filter((img) => img.file != null);
        const totalSize = localImages.reduce((sum, img) => sum + img.file!.size, 0);
        const uploadedBytes = (percent / 100) * totalSize;

        let cumulative = 0;
        const progressMap = new Map<string, number>();
        for (const img of localImages) {
          const size = img.file!.size;
          progressMap.set(img.id, totalSize === 0 ? percent
            : Math.min(100, Math.max(0, Math.round(((uploadedBytes - cumulative) / size) * 100))));
          cumulative += size;
        }

        setImages((prev) =>
          prev.map((img) => img.uploadStatus === "uploading"
            ? { ...img, uploadProgress: progressMap.get(img.id) ?? 0 }
            : img)
        );
      }
    );
  });

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  const cancelLabel = intl.formatMessage({ id: "client.details.notes.cancel" });
  const saveLabel = intl.formatMessage({ id: editNote ? "client.details.notes.save" : "client.details.notes.add" });
  const addTitle = intl.formatMessage({ id: "client.details.notes.addTitle" });
  const authorName = editNote && "authorFirstName" in editNote
    ? `${editNote.authorFirstName} ${editNote.authorLastName}`
    : "";
  const formattedDate = editNote && "createdAt" in editNote
    ? intl.formatDate(editNote.createdAt, { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })
    : "";
  const createdLabel = intl.formatMessage({ id: "client.details.notes.created" });

  if (!isOpen) return null;

  const dialog = (
    <div className="fixed inset-0 z-999999 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="note-modal-title">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} aria-hidden />
      <div className="relative w-full max-w-[520px] rounded-lg bg-white shadow-xl" style={{ maxHeight: "90vh" }} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        {editNote ? (
          <div className="flex items-start justify-between px-4 py-4 border-b border-[#E5E7EB]">
            <div className="flex items-center gap-3">
              {avatarUrl ? (
                <img src={avatarUrl} alt={authorName} className="w-9 h-9 rounded-full object-cover shrink-0" />
              ) : (
                <div className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center shrink-0">
                  <HiOutlineUser className="w-5 h-5 text-[#6B7280]" />
                </div>
              )}
              <div>
                <p id="note-modal-title" className="text-sm font-semibold text-[#111827]">{authorName}</p>
                <p className="text-xs text-[#6B7280] mt-0.5">{createdLabel} {formattedDate}</p>
              </div>
            </div>
            <button type="button" onClick={onClose} className="flex h-8 w-8 shrink-0 items-center justify-center rounded text-[#9CA3AF] transition-colors hover:text-[#6B7280] focus:outline-none cursor-pointer" aria-label={cancelLabel}>
              <HiXMark className="h-[18px] w-[18px]" aria-hidden />
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between px-4 py-4 border-b border-[#E5E7EB]">
            <h2 id="note-modal-title" className="text-base font-semibold leading-6 text-[#111827]">{addTitle}</h2>
            <button type="button" onClick={onClose} className="flex h-8 w-8 shrink-0 items-center justify-center rounded text-[#9CA3AF] transition-colors hover:text-[#6B7280] focus:outline-none cursor-pointer" aria-label={cancelLabel}>
              <HiXMark className="h-[18px] w-[18px]" aria-hidden />
            </button>
          </div>
        )}

        {/* Body */}
        <div className="overflow-y-auto px-4 pb-4 pt-2" style={{ maxHeight: "70vh" }}>
          <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); handleFormSubmit(e); }}>
            {/* Note text */}
            <div className="flex flex-col gap-1">
              <Controller
                name="content"
                control={control}
                rules={{ required: intl.formatMessage({ id: "client.details.notes.required" }) }}
                render={({ field }) => (
                  <textarea
                    {...field}
                    maxLength={500}
                    rows={5}
                    placeholder={intl.formatMessage({ id: "client.details.notes.placeholder" })}
                    className={`w-full px-3 py-2 text-sm border rounded-md outline-none resize-y text-[#111827] placeholder:text-[#9CA3AF] transition-colors ${errors.content ? "border-red-400 focus:border-red-500" : "border-[#D1D5DB] focus:border-[#6B7280]"}`}
                  />
                )}
              />
              <ErrorMessage errors={errors} name="content" render={({ message }) => <FieldErrorMessage message={message} className="mt-1" />} />
            </div>

            {/* Image upload */}
            <FileUpload
              title={intl.formatMessage({ id: "client.details.notes.imagesTitle" })}
              maxFiles={MAX_FILES}
              maxFileSize={MAX_FILE_SIZE}
              allowedTypes={["image", "pdf", "excel"]}
              value={images}
              onChange={handleImagesChange}
              onPreviewImage={setLightboxIndex}
            />

            {/* Footer */}
            <div className="flex justify-end gap-3 pt-4 mt-2">
              <button type="button" onClick={onClose} disabled={isSubmitting} className="px-4 py-2 text-sm font-medium text-label bg-white border border-[#D1D5DB] rounded-md hover:bg-[#F9FAFB] disabled:opacity-50 disabled:pointer-events-none">
                {cancelLabel}
              </button>
              <button type="submit" disabled={isSubmitting} className="h-9 px-4 text-sm font-medium text-white bg-[#060606] border border-[#060606] rounded-lg hover:bg-black hover:border-black disabled:opacity-70 disabled:pointer-events-none">
                {isSubmitting ? intl.formatMessage({ id: "client.details.notes.saving" }) : saveLabel}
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
          images={images.map((img) => ({ url: img.url }))}
          index={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onChange={setLightboxIndex}
        />
      )}
    </>
  );
}

export default NoteModal;
