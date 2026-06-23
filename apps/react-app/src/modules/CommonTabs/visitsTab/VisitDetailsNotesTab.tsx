import { useEffect, useMemo, useRef, useState } from "react";
import { useIntl } from "react-intl";
import { useQueryClient } from "@tanstack/react-query";
import { Modal } from "@jadwalh-field/ui";
import { FiX } from "react-icons/fi";
import type { Note, NoteImage } from "@/modules/requests/components/note/types";
import { NoteCard } from "@/modules/requests/components/note/NoteCard";
import { FileUpload, type UploadedFile } from "@/components/shared";
import { ImageLightbox } from "@/modules/requests/components/note/ImageLightbox";
import {
  MAX_FILE_SIZE,
  MAX_FILES,
} from "@/modules/requests/components/note/NoteModal";
import {
  NOTE_RELATED_LINK_KEYS,
  NOTE_RELATED_LINK_TYPE_IDS,
  normalizeNoteRelatedLinks,
  type NoteRelatedLinkKey,
  type NoteRelatedLinks,
} from "@/modules/requests/components/note/noteRelatedLinks";
import {
  useAddNote,
  useDeleteNote,
  useEditNote,
  useGetNoteData,
} from "@/services/client-service";
import { getBackendErrorMessage } from "@/utils/form-errors";

export interface VisitDetailsNotesTabProps {
  isOpen: boolean;
  module: "visit" | "service_request";
  moduleId: number;
  /** Required when `module` is `visit`. */
  jobId?: string;
  notes: Note[];
}

const RELATED_LINK_LABEL_ID: Record<NoteRelatedLinkKey, string> = {
  quotes: "client.details.notes.quotes",
  jobs: "client.details.notes.jobs",
  invoices: "client.details.notes.invoices",
};

/**
 * Notes list + add/edit/delete inside the visit details modal (no SidePanel).
 * Uses the shared member notes API for visits and service requests.
 */
export function VisitDetailsNotesTab({
  isOpen,
  module,
  moduleId,
  jobId,
  notes,
}: VisitDetailsNotesTabProps) {
  const intl = useIntl();
  const queryClient = useQueryClient();
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [backendError, setBackendError] = useState<unknown>(null);
  const [content, setContent] = useState("");
  const [images, setImages] = useState<UploadedFile[]>([]);
  const [relatedLinks, setRelatedLinks] = useState<NoteRelatedLinks>({});
  const [isComposerExpanded, setIsComposerExpanded] = useState(false);
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const initialImageIdsRef = useRef<Set<string>>(new Set());
  const imagesRef = useRef<UploadedFile[]>([]);
  const contentFieldRef = useRef<HTMLDivElement>(null);
  const contentInputRef = useRef<HTMLTextAreaElement>(null);

  const noteQuery = useGetNoteData(editingNoteId ? Number(editingNoteId) : 0);
  const noteData = noteQuery.data;
  const isNoteDataLoading = noteQuery.isLoading;

  const invalidateRequestView = () => {
    if (module !== "service_request" || !Number.isFinite(moduleId)) return;
    queryClient.invalidateQueries({
      queryKey: ["service-requests", "view", String(moduleId)],
    });
  };

  const editMutation = useEditNote(
    (err) => setBackendError(err),
    () => {
      resetInlineForm();
      setEditingNote(null);
      setEditingNoteId(null);
      invalidateRequestView();
    },
  );

  const deleteMutation = useDeleteNote(undefined, () => {
    setPendingDeleteId(null);
    invalidateRequestView();
  });

  const addMutation = useAddNote(
    (err) => setBackendError(err),
    () => {
      resetInlineForm();
      setEditingNote(null);
      invalidateRequestView();
    },
  );

  function noteImagesToUploaded(noteImages: NoteImage[] | undefined): UploadedFile[] {
    return (noteImages ?? []).map((img) => ({
      id: String(img.id),
      url: img.url,
      name: img.name,
      size: img.size ?? 0,
      ...(img.file instanceof File ? { file: img.file } : {}),
    }));
  }

  const resetInlineForm = () => {
    images.forEach((img) => {
      if (img.file != null && img.url.startsWith("blob:")) {
        URL.revokeObjectURL(img.url);
      }
    });
    setEditingNote(null);
    setEditingNoteId(null);
    setContent("");
    setImages([]);
    setRelatedLinks({});
    setSubmitAttempted(false);
    setBackendError(null);
    initialImageIdsRef.current = new Set();
  };

  const handleEdit = (note: Note) => {
    setIsComposerExpanded(true);
    setEditingNoteId(note.id);
    setEditingNote(note);
    setContent(note.content ?? "");
    setRelatedLinks(normalizeNoteRelatedLinks(note.related_links));
    const uploaded = noteImagesToUploaded(note.attachments ?? note.images);
    setImages(uploaded);
    initialImageIdsRef.current = new Set(uploaded.map((img) => String(img.id)));
    setSubmitAttempted(false);
  };

  useEffect(() => {
    if (editingNoteId && noteData && !isNoteDataLoading) {
      const note = noteData as unknown as Note;
      setIsComposerExpanded(true);
      setEditingNote(note);
      setContent(note.content ?? "");
      setRelatedLinks(normalizeNoteRelatedLinks(note.related_links));
      const uploaded = noteImagesToUploaded(note.attachments ?? note.images);
      setImages(uploaded);
      initialImageIdsRef.current = new Set(
        uploaded.map((img) => String(img.id)),
      );
    }
  }, [editingNoteId, noteData, isNoteDataLoading]);

  useEffect(() => {
    if (!isOpen) {
      setIsComposerExpanded(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!backendError) return;
    const message = getBackendErrorMessage(backendError);
    if (message) {
      setSubmitAttempted(true);
    }
  }, [backendError]);

  useEffect(() => {
    imagesRef.current = images;
  }, [images]);

  useEffect(
    () => () => {
      imagesRef.current.forEach((img) => {
        if (img.file != null && img.url.startsWith("blob:")) {
          URL.revokeObjectURL(img.url);
        }
      });
    },
    [],
  );

  const isSubmitting = editingNote ? editMutation.isPending : addMutation.isPending;
  const contentError =
    submitAttempted && content.trim() === ""
      ? intl.formatMessage({ id: "client.details.notes.required" })
      : "";
  const backendMessage = useMemo(
    () => (backendError ? getBackendErrorMessage(backendError) : ""),
    [backendError],
  );

  const handleImagesChange = (next: UploadedFile[]) => {
    const removed = images.filter(
      (img) => img.file != null && !next.some((n) => n.id === img.id),
    );
    removed.forEach((img) => {
      if (img.url.startsWith("blob:")) URL.revokeObjectURL(img.url);
    });
    setImages(next);
  };

  const scrollToContentError = () => {
    contentFieldRef.current?.scrollIntoView({
      block: "center",
      behavior: "smooth",
    });
    contentInputRef.current?.focus();
  };

  const handleSubmit = () => {
    setSubmitAttempted(true);
    setBackendError(null);
    const noteContent = content.trim();
    if (!noteContent) {
      scrollToContentError();
      return;
    }

    const initialIds = initialImageIdsRef.current;
    const newImages = images
      .filter((img) => img.file != null && !initialIds.has(String(img.id)))
      .map((img) => img.file!)
      .filter((file): file is File => file instanceof File);
    const deleteImageIds = [...initialIds].filter(
      (id) => !images.some((img) => String(img.id) === id),
    );

    if (editingNote) {
      editMutation.mutate({
        moduleId,
        module,
        ...(jobId ? { jobId } : {}),
        noteId: Number(editingNote.id),
        details: noteContent,
        newImages,
        deleteImageIds,
        related_links: relatedLinks,
      });
    } else {
      addMutation.mutate({
        moduleId,
        module,
        ...(jobId ? { jobId } : {}),
        details: noteContent,
        attachments: newImages,
        related_links: relatedLinks,
      });
    }
  };

  const handleDeleteConfirm = () => {
    if (!pendingDeleteId) return;
    deleteMutation.mutate({
      module,
      moduleId,
      ...(jobId ? { jobId } : {}),
      noteId: Number(pendingDeleteId),
    });
  };

  const toggleRelatedLink = (key: NoteRelatedLinkKey, checked: boolean) => {
    setRelatedLinks((current) => {
      const next: NoteRelatedLinks = { ...current };
      if (checked) {
        next[key] = current[key] ?? NOTE_RELATED_LINK_TYPE_IDS[key];
      } else {
        delete next[key];
      }
      return next;
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-lg border-[0.5px] border-[#3C3C434A] bg-white">
        <div className="flex items-center justify-between gap-3 rounded-t-lg border-b-[0.5px] border-[var(--color-border-subtle)] bg-[var(--color-bg-input)] px-4 py-3">
          <h4 className="text-sm font-medium text-[var(--color-text-primary)]">
            {intl.formatMessage({
              id: editingNote
                ? "client.details.notes.editTitle"
                : "client.details.notes.addTitle",
            })}
          </h4>
          {editingNote ? (
            <button
              type="button"
              onClick={resetInlineForm}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#6B7280] hover:bg-gray-100 hover:text-[#111827]"
              aria-label={intl.formatMessage({ id: "client.details.notes.cancel" })}
            >
              <FiX className="h-4 w-4" aria-hidden />
            </button>
          ) : null}
        </div>
        <div className="flex flex-col gap-4 p-4">
          <div className="flex flex-col gap-1" ref={contentFieldRef}>
            <label className="text-sm font-medium text-label">
              {intl.formatMessage({ id: "client.details.notes.leaveNote" })}
            </label>
            <textarea
              ref={contentInputRef}
              value={content}
              maxLength={500}
              rows={3}
              onFocus={() => setIsComposerExpanded(true)}
              onClick={() => setIsComposerExpanded(true)}
              onChange={(event) => setContent(event.target.value)}
              className={`h-[80px] min-h-[80px] resize-none rounded-lg border px-3 py-2 text-sm text-label outline-none focus:ring-0 ${
                contentError
                  ? "border-red-400 focus:border-red-500"
                  : "border-[#D1D5DB] focus:border-[#6B7280]"
              }`}
            />
            {contentError ? (
              <p className="text-xs text-red-600">{contentError}</p>
            ) : null}
            {backendMessage ? (
              <p className="text-xs text-red-600">{backendMessage}</p>
            ) : null}
          </div>

          <FileUpload
            title={intl.formatMessage({
              id: "client.details.notes.imagesTitle",
            })}
            maxFiles={MAX_FILES}
            maxFileSize={MAX_FILE_SIZE}
            allowedTypes={["image", "pdf", "excel"]}
            value={images}
            onChange={handleImagesChange}
            onPreviewImage={setLightboxIndex}
            dropZoneClassName="border-dashed-lg"
            imageExtensionOnly={false}
          />

          {isComposerExpanded ? (
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-label">
                {intl.formatMessage({ id: "client.details.notes.linkToRelated" })}
              </label>
              <div className="border-dashed-lg rounded-lg p-4">
                <div className="grid grid-cols-1 gap-1.5 rounded-md px-4 py-2 sm:grid-cols-3 sm:gap-x-6 sm:gap-y-0 sm:py-3">
                  {NOTE_RELATED_LINK_KEYS.map((key) => {
                    const checked = relatedLinks[key] != null;
                    return (
                      <label
                        key={key}
                        className="flex min-h-10 cursor-pointer select-none items-center gap-2 text-sm text-foreground sm:min-h-0"
                      >
                        <input
                          type="checkbox"
                          className="h-4 w-4 shrink-0 cursor-pointer rounded border-[#D1D5DB] accent-foreground"
                          checked={checked}
                          onChange={(event) =>
                            toggleRelatedLink(key, event.target.checked)
                          }
                        />
                        {intl.formatMessage({ id: RELATED_LINK_LABEL_ID[key] })}
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : null}

          {isComposerExpanded ? (
          <div className="flex flex-wrap justify-end gap-3">
            {editingNote ? (
              <button
                type="button"
                onClick={resetInlineForm}
                disabled={isSubmitting}
                className="rounded-lg border border-border bg-background px-4 py-2 text-sm font-medium text-label hover:bg-input disabled:pointer-events-none disabled:opacity-50"
              >
                {intl.formatMessage({ id: "client.details.notes.cancel" })}
              </button>
            ) : null}
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="app-btn-focus-ring-primary h-[38px] rounded-lg border border-black bg-black px-4 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:pointer-events-none disabled:opacity-70"
            >
              {isSubmitting
                ? intl.formatMessage({ id: "client.details.notes.saving" })
                : intl.formatMessage({
                    id: editingNote
                      ? "client.details.notes.save"
                      : "client.details.notes.add",
                  })}
            </button>
          </div>
          ) : null}
        </div>
      </div>

      <section className="rounded-lg border-[0.5px] border-[#3C3C434A] bg-white">
        <div className="rounded-t-lg border-b-[0.5px] border-[var(--color-border-subtle)] bg-[var(--color-bg-input)] px-4 py-3">
          <h4 className="text-sm font-medium text-[var(--color-text-primary)]">
            {intl.formatMessage({ id: "visits.details.tab.notes" })}
          </h4>
        </div>
        <div className="p-4">
          {notes.length === 0 ? (
            <div className="flex min-h-[120px] items-center justify-center">
              <p className="text-center text-sm text-[#6B7280]">
                {intl.formatMessage({ id: "visits.details.notes.empty" })}
              </p>
            </div>
          ) : (
            <ul className="m-0 flex list-none flex-col gap-3 p-0">
              {notes.map((note) => (
                <li key={note.id}>
                  <NoteCard
                    note={note}
                    onEdit={handleEdit}
                    onDelete={(id) => setPendingDeleteId(id)}
                  />
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {pendingDeleteId != null ? (
        <Modal
          isOpen
          onClose={() => setPendingDeleteId(null)}
          maxWidth="400px"
          title={intl.formatMessage({
            id: "client.details.notes.deleteNoteTitle",
          })}
          buttons={[
            {
              click: () => setPendingDeleteId(null),
              buttonModel: {
                content: intl.formatMessage({
                  id: "client.details.notes.deleteNo",
                }),
              },
            },
            {
              click: handleDeleteConfirm,
              buttonModel: {
                isPrimary: true,
                content: intl.formatMessage({
                  id: "client.details.notes.deleteYes",
                }),
              },
            },
          ]}
        >
          <p className="text-sm text-label">
            {intl.formatMessage({ id: "client.details.notes.deleteConfirm" })}
          </p>
        </Modal>
      ) : null}

      {lightboxIndex !== null ? (
        <ImageLightbox
          images={images.map((img) => ({ url: img.url }))}
          index={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onChange={setLightboxIndex}
        />
      ) : null}
    </div>
  );
}
