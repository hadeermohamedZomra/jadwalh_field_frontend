import { useState } from "react";
import { useIntl } from "react-intl";
import { useSelector } from "react-redux";
import { SidePanel, Modal } from "@jadwalh-field/ui";
import { getProfileData } from "@/store/profile.slice";
import type { Note } from "./types";
import { NoteCard } from "./NoteCard";
import { NoteModal, type NoteFormData } from "./NoteModal";
import {
  useDeleteNote,
  useEditNote,
  useShowNote,
  useAddNote,
} from "@/services/request-service";
import { useParams } from "react-router-dom";

interface NotesPanelProps {
  notes: Note[];
  onChange?: (notes: Note[]) => void;
  isInAddView?: boolean;
}

let _nextNoteId = 1;

export function NotesPanel({
  notes,
  onChange,
  isInAddView = true,
}: NotesPanelProps) {
  const intl = useIntl();
  const profile = useSelector(getProfileData);
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const { requestId } = useParams<{ requestId: string }>();
  const { data: noteData, isLoading: isNoteDataLoading } = useShowNote(
    requestId,
    editingNoteId ?? undefined,
  );

  const [backendError, setBackendError] = useState<unknown>(null);

  const editNoteMutation = useEditNote(
    (err) => setBackendError(err),
    () => {
      setShowNoteModal(false);
      setEditingNote(null);
    }
  );

  const deleteNoteMutation = useDeleteNote(requestId ?? "", () => {
    setPendingDeleteId(null);
  });

  const addNoteMutation = useAddNote(
    (err) => setBackendError(err),
    () => {
      setShowNoteModal(false);
      setEditingNote(null);
    }
  );

  const handleAdd = () => {
    setEditingNote(null);
    setEditingNoteId(null);
    setShowNoteModal(true);
  };

  const handleEdit = (note: Note) => {
    setEditingNoteId(note.id);
    if (isNoteDataLoading) return;
    if (noteData) {
      setEditingNote(noteData.data);
      setShowNoteModal(true);
    }
  };

  const handleModalClose = () => {
    setShowNoteModal(false);
    setEditingNote(null);
    setEditingNoteId(null);
  };

  // const handleNoteSave = (data: NoteFormData, noteId?: string) => {
  //   if (noteId) {
  //     if (isNoteDataLoading) return;
  //     editNoteMutation.mutate({
  //       id: noteId,
  //       content: data.content,
  //       images: data.newImageItems.map((item) => ({
  //         id: `img-${Date.now()}-${Math.random().toString(36).substring(2, 15)}`,
  //         url: item.url,
  //         name: item.file.name,
  //       })),
  //       linkTo: data.linkTo,
  //     });
  //     if (updateNoteMutation.isSuccess) {
  //       toast.success(intl.formatMessage({ id: "notes.updateSuccess" }));
  //       handleModalClose();
  //       onChange(
  //         notes.map((n) =>
  //           n.id === noteId
  //             ? { ...n, content: data.content, images: data.existingImages }
  //             : n,
  //         ),
  //       );
  //     }
  //     if (updateNoteMutation.isError) {
  //       toast.error(intl.formatMessage({ id: "notes.updateError" }));
  //     }
  //   } else {
  //     const authorFirstName = profile?.full_name?.split(" ")[0] ?? "";
  //     const authorLastName =
  //       profile?.full_name?.split(" ").slice(1).join(" ") ?? "";
  //     const newNote: Note = {
  //       id: String(_nextNoteId++),
  //       authorFirstName,
  //       authorLastName,
  //       createdAt: new Date().toISOString(),
  //       content: data.content,
  //       images: data.newImageItems.map((item, i) => ({
  //         id: `img-${Date.now()}-${i}`,
  //         url: item.url,
  //         name: item.file.name,
  //       })),
  //       // linkTo: data.linkTo,
  //     };
  //     onChange([newNote, ...notes]);
  //   }
  //   handleModalClose();
  // };

  const handleNoteSave = (
    data: NoteFormData,
    noteId: string | undefined,
    onUploadProgress: (percent: number) => void,
  ) => {
    const images = data.newImageItems.map((item) => item.file);
    debugger;

    if (noteId) {
      const originalImages = editingNote?.images ?? [];
      const keptIds = new Set(data.existingImages.map((img) => img.id));
      const deleteImageIds = originalImages
        .filter((img) => !keptIds.has(img.id))
        .map((img) => img.id);

      editNoteMutation.mutate({
        id: requestId ?? "",
        noteId: Number(noteId),
        details: data.content,
        newImages: images,
        deleteImageIds,
        onUploadProgress,
        linkTo: data.linkTo ?? [],
      });
    } else {
      const authorFirstName = profile?.full_name?.split(" ")[0] ?? "";
      const authorLastName =
        profile?.full_name?.split(" ").slice(1).join(" ") ?? "";
      const newNote: Note = {
        id: String(_nextNoteId++),
        authorFirstName,
        authorLastName,
        createdAt: new Date().toISOString(),
        content: data.content,
        images: data.newImageItems.map((item, i) => ({
          id: `img-${Date.now()}-${i}`,
          url: item.url,
          name: item.file.name,
        })),
        linkTo: data.linkTo ?? [],
      };
      if (isInAddView) {
        onChange?.([newNote, ...notes]);
        handleModalClose();
      } else {
        addNoteMutation.mutate({
          id: requestId ?? "",
          details: data.content,
          images: data.newImageItems.map((item: { file: File }) => item.file),
          onUploadProgress,
        });
      }
    }
  };

  const handleDeleteConfirm = () => {
    if (!pendingDeleteId) return;
    deleteNoteMutation.mutate(Number(pendingDeleteId));
  };

  return (
    <>
      <SidePanel
        title={intl.formatMessage({ id: "client.details.notes" })}
        addLabel={intl.formatMessage({ id: "client.details.add" })}
        onAdd={handleAdd}
      >
        {notes.length === 0 ? (
          <p className="text-sm text-[#6B7280] text-center py-2">
            {intl.formatMessage({ id: "client.details.noNotes" })}
          </p>
        ) : (
          notes.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              onEdit={handleEdit}
              onDelete={(id) => setPendingDeleteId(id)}
            />
          ))
        )}
      </SidePanel>

      <NoteModal
        isOpen={showNoteModal}
        editNote={editingNote}
        onClose={handleModalClose}
        onSave={handleNoteSave}
        backendError={backendError}
        onClearBackendError={() => setBackendError(null)}
        isSubmitting={editingNote ? editNoteMutation.isPending : addNoteMutation.isPending}
      />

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
      )}
    </>
  );
}
