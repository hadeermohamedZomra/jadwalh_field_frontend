import { useState, useRef, useEffect } from "react";
import { useIntl } from "react-intl";
import { FieldErrorMessage, Modal } from "@jadwalh-field/ui";
import { FileUpload, type UploadedFile } from "@/components/shared";
import { useForm, Controller } from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";
import type { Note, NoteImage } from "./types";
import type { NoteRelatedLinks } from "@/modules/requests/components/note/types";
import {
  NOTE_RELATED_LINK_KEYS,
  NOTE_RELATED_LINK_TYPE_IDS,
  normalizeNoteRelatedLinks,
  type NoteRelatedLinkKey,
} from "@/modules/requests/components/note/noteRelatedLinks";
import { ImageLightbox } from "./ImageLightbox";

const RELATED_LINK_LABEL_ID: Record<NoteRelatedLinkKey, string> = {
  quotes: "client.details.notes.quotes",
  jobs: "client.details.notes.jobs",
  invoices: "client.details.notes.invoices",
};

// ─── Constants ────────────────────────────────────────────────────────────────

export const MAX_FILES = 3;
export const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2 MB

// ─── Types ────────────────────────────────────────────────────────────────────

export interface NoteFormData {
  content: string;
  newImageItems: Array<{ file: File; url: string }>;
  existingImages: NoteImage[];
  deleteImageIds?: string[];
  related_links?: NoteRelatedLinks;
}

interface NoteFormValues {
  content: string;
  related_links: NoteRelatedLinks;
}

// ─── NoteModal ────────────────────────────────────────────────────────────────

export interface NoteModalProps {
  isOpen: boolean;
  editNote: Note | null;
  availableRelatedIds?: NoteRelatedLinks;
  onClose: () => void;
  onSave: (data: NoteFormData, noteId: string | undefined, onUploadProgress: (percent: number) => void) => void;
  isSubmitting?: boolean;
}

function toUploadedFile(img: NoteImage): UploadedFile {
  return {
    id: String(img.id),
    url: img.url,
    name: img.name,
    size: img.size ?? 0,
  };
}

export function NoteModal({
  isOpen,
  editNote,
  availableRelatedIds,
  onClose,
  onSave,
  isSubmitting = false,
}: NoteModalProps) {
  const intl = useIntl();

  const {
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm<NoteFormValues>({ defaultValues: { content: "", related_links: {} } });

  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const initialServerIdsRef = useRef<Set<string>>(new Set());
  const initialRelatedLinksRef = useRef<NoteRelatedLinks>({});
  const filesRef = useRef<UploadedFile[]>([]);
  const prevIsOpenRef = useRef(false);

  useEffect(() => {
    const wasOpen = prevIsOpenRef.current;
    prevIsOpenRef.current = isOpen;

    if (isOpen && !wasOpen) {
      const normalizedLinks = normalizeNoteRelatedLinks(
        editNote?.related_links,
      );
      initialRelatedLinksRef.current = editNote ? { ...normalizedLinks } : {};
      reset({
        content: editNote?.content ?? "",
        related_links: normalizedLinks,
      });
      const serverFiles = (editNote?.images ?? []).map(toUploadedFile);
      setFiles(serverFiles);
      filesRef.current = serverFiles;
      initialServerIdsRef.current = new Set(serverFiles.map((f) => f.id));
    } else if (!isOpen && wasOpen) {
      filesRef.current.forEach((f) => { if (f.file != null) URL.revokeObjectURL(f.url); });
      filesRef.current = [];
      setFiles([]);
    }
  }, [isOpen, editNote, reset]);

  useEffect(() => {
    return () => {
      filesRef.current.forEach((f) => { if (f.file != null) URL.revokeObjectURL(f.url); });
    };
  }, []);

  const handleFilesChange = (next: UploadedFile[]) => {
    const removed = files.filter((f) => f.file != null && !next.some((n) => n.id === f.id));
    removed.forEach((f) => URL.revokeObjectURL(f.url));
    filesRef.current = next;
    setFiles(next);
  };

  const handleFormSubmit = handleSubmit((data) => {
    const newImageItems = files
      .filter((f) => f.file != null)
      .map((f) => ({ file: f.file!, url: f.url }));

    const existingImages: NoteImage[] = files
      .filter((f) => f.file == null)
      .map((f) => ({ id: f.id, url: f.url, name: f.name, size: f.size }));

    const deleteImageIds = [...initialServerIdsRef.current].filter(
      (id) => !files.some((f) => f.id === id)
    );

    if (newImageItems.length > 0) {
      setFiles((prev) =>
        prev.map((f) => f.file != null ? { ...f, uploadStatus: "uploading" as const, uploadProgress: 0 } : f)
      );
    }

    onSave(
      {
        content: data.content.trim(),
        newImageItems,
        existingImages,
        deleteImageIds,
        related_links:
          data.related_links && Object.keys(data.related_links).length > 0
            ? data.related_links
            : undefined,
      },
      editNote?.id,
      (percent) => {
        const localFiles = filesRef.current.filter((f) => f.file != null);
        const totalSize = localFiles.reduce((sum, f) => sum + f.file!.size, 0);
        const uploadedBytes = (percent / 100) * totalSize;

        let cumulative = 0;
        const progressMap = new Map<string, number>();
        for (const f of localFiles) {
          const size = f.file!.size;
          progressMap.set(f.id, totalSize === 0 ? percent
            : Math.min(100, Math.max(0, Math.round(((uploadedBytes - cumulative) / size) * 100))));
          cumulative += size;
        }

        setFiles((prev) =>
          prev.map((f) => f.uploadStatus === "uploading"
            ? { ...f, uploadProgress: progressMap.get(f.id) ?? 0 }
            : f)
        );
      }
    );
  });

  const cancelLabel = intl.formatMessage({ id: "client.details.notes.cancel" });
  const saveLabel = intl.formatMessage({ id: editNote ? "client.details.notes.save" : "client.details.notes.add" });
  const modalTitle = intl.formatMessage({ id: editNote ? "client.details.notes.editTitle" : "client.details.notes.addTitle" });
  const leaveNoteLabel = intl.formatMessage({ id: "client.details.notes.leaveNote" });
  const linkToRelatedLabel = intl.formatMessage({ id: "client.details.notes.linkToRelated" });

  if (!isOpen) return null;

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={modalTitle}
        maxWidth="564px"
        closeButtonLabel={cancelLabel}
        buttons={[
          {
            click: onClose,
            buttonModel: {
              content: cancelLabel,
            },
          },
          {
            click: () => {
              void handleFormSubmit();
            },
            buttonModel: {
              content: isSubmitting
                ? intl.formatMessage({ id: "client.details.notes.saving" })
                : saveLabel,
              isPrimary: true,
            },
          },
        ]}
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            void handleFormSubmit(e);
          }}
        >
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-label">{leaveNoteLabel}</label>
            <Controller
              name="content"
              control={control}
              rules={{ required: intl.formatMessage({ id: "client.details.notes.required" }) }}
              render={({ field }) => (
                <textarea
                  {...field}
                  maxLength={500}
                  className={`w-full h-[80px] px-3 py-2 text-sm border rounded-lg outline-none resize-none text-label placeholder:text-[#9CA3AF] transition-colors ${errors.content ? "border-red-400 focus:border-red-500" : "border-[#D1D5DB] focus:border-[#6B7280]"}`}
                />
              )}
            />
            <ErrorMessage errors={errors} name="content" render={({ message }) => <FieldErrorMessage message={message} className="mt-1" />} />
          </div>

          <FileUpload
            title={intl.formatMessage({ id: "client.details.notes.imagesTitle" })}
            maxFiles={MAX_FILES}
            maxFileSize={MAX_FILE_SIZE}
            allowedTypes={["image", "pdf", "excel"]}
            value={files}
            onChange={handleFilesChange}
            onPreviewImage={setLightboxIndex}
            dropZoneClassName="border-dashed-lg"
          />

          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-label">{linkToRelatedLabel}</label>
            <Controller
              name="related_links"
              control={control}
              render={({ field }) => {
                const value = field.value ?? {};
                return (
                  <div className="border-dashed-lg rounded-lg p-4">
                    <div className="grid grid-cols-1 gap-1.5 rounded-md px-4 py-2 sm:grid-cols-3 sm:gap-x-6 sm:gap-y-0 sm:py-3">
                      {NOTE_RELATED_LINK_KEYS.map((key) => {
                        const checked = value[key] != null;
                        const label = intl.formatMessage({
                          id: RELATED_LINK_LABEL_ID[key],
                        });
                        return (
                          <label
                            key={key}
                            className="flex min-h-10 cursor-pointer select-none items-center gap-2 text-sm text-foreground sm:min-h-0"
                          >
                            <input
                              type="checkbox"
                              className="h-4 w-4 shrink-0 cursor-pointer rounded border-[#D1D5DB] accent-foreground"
                              checked={checked}
                              onChange={(e) => {
                                const next: NoteRelatedLinks = { ...value };
                                if (e.target.checked) {
                                  next[key] =
                                    availableRelatedIds?.[key] ??
                                    value[key] ??
                                    initialRelatedLinksRef.current[key] ??
                                    NOTE_RELATED_LINK_TYPE_IDS[key];
                                } else {
                                  delete next[key];
                                }
                                field.onChange(next);
                              }}
                            />
                            {label}
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              }}
            />
          </div>
        </form>
      </Modal>
      {lightboxIndex !== null && (
        <ImageLightbox
          images={files.map((f) => ({ url: f.url }))}
          index={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onChange={setLightboxIndex}
        />
      )}
    </>
  );
}
