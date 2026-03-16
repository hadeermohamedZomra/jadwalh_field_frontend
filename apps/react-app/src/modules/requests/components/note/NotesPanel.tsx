import { useEffect, useState } from "react";
import { useIntl } from "react-intl";
import { useSelector } from "react-redux";
import { SidePanel, Modal } from "@jadwalh-field/ui";
import { getProfileData } from "@/store/profile.slice";
import type { Note, NoteImage } from "./types";
import { NoteCard } from "./NoteCard";
import { NoteModal, type NoteFormData } from "./NoteModal";
import {
  useDeleteNote as useClientDeleteNote,
  useEditNote as useClientEditNote,
  useGetNoteData,
  useAddNote as useClientAddNote,
} from "@/services/client-service";
import {
  useDeleteNote as useRequestDeleteNote,
  useEditNote as useRequestEditNote,
  useAddNote as useRequestAddNote,
  useShowNote,
} from "@/services/request-service";

interface NotesPanelProps {
  notes: Note[];
  onChange?: (notes: Note[]) => void;
  isInAddView?: boolean;
  moduleInfo: { moduleId: number, module: number };
}

let _nextNoteId = 1;

export function NotesPanel({
  notes,
  onChange,
  isInAddView = true,
  moduleInfo,
}: NotesPanelProps) {
  const intl = useIntl();
  const profile = useSelector(getProfileData);
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const isRequestModule = moduleInfo.module === 2;
  const [backendError, setBackendError] = useState<unknown>(null);

  const clientNoteQuery = useGetNoteData(
    !isRequestModule && editingNoteId ? Number(editingNoteId) : 0,
  );
  const requestNoteQuery = useShowNote(
    isRequestModule ? moduleInfo.moduleId : undefined,
    isRequestModule && editingNoteId ? editingNoteId : undefined,
  );

  const noteData = isRequestModule ? requestNoteQuery.data : clientNoteQuery.data;
  const isNoteDataLoading = isRequestModule
    ? requestNoteQuery.isLoading
    : clientNoteQuery.isLoading;

  const clientEditMutation = useClientEditNote(
    (err) => setBackendError(err),
    () => {
      setShowNoteModal(false);
      setEditingNote(null);
      setEditingNoteId(null);
    },
  );
  const requestEditMutation = useRequestEditNote(
    (err) => setBackendError(err),
    () => {
      setShowNoteModal(false);
      setEditingNote(null);
      setEditingNoteId(null);
    },
  );
  const clientDeleteMutation = useClientDeleteNote(undefined, () => {
    setPendingDeleteId(null);
  });
  const requestDeleteMutation = useRequestDeleteNote(
    isRequestModule ? moduleInfo.moduleId : undefined,
    undefined,
    () => setPendingDeleteId(null),
  );
  const clientAddMutation = useClientAddNote(
    (err) => setBackendError(err),
    () => {
      setShowNoteModal(false);
      setEditingNote(null);
    },
  );
  const requestAddMutation = useRequestAddNote(
    (err) => setBackendError(err),
    () => {
      setShowNoteModal(false);
      setEditingNote(null);
    },
  );

  const editNoteMutation = isRequestModule ? requestEditMutation : clientEditMutation;
  const addNoteMutation = isRequestModule ? requestAddMutation : clientAddMutation;

  const handleAdd = () => {
    setEditingNoteId(null);
    setEditingNote(null);
    setShowNoteModal(true);
  };

  const handleEdit = (note: Note) => {
    setEditingNoteId(note.id);
    setEditingNote(note);
    setShowNoteModal(true);
  };

  useEffect(() => {
    if (editingNoteId && noteData && !isNoteDataLoading) {
      setEditingNote(noteData);
    }
  }, [editingNoteId, noteData, isNoteDataLoading]);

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

    if (noteId) {
      const originalImages = editingNote?.attachments ?? [];
      const keptIds = new Set(data.existingImages.map((img: NoteImage) => img.id));
      const deleteImageIds = originalImages
        .filter((img: NoteImage) => !keptIds.has(img.id))
        .map((img: NoteImage) => img.id);

      if (isRequestModule) {
        requestEditMutation.mutate({
          id: moduleInfo.moduleId,
          noteId: Number(noteId),
          details: data.content,
          newImages: images,
          deleteImageIds,
          onUploadProgress,
          linkTo: data.linkTo ?? [],
        });
      } else {
        clientEditMutation.mutate({
          moduleId: moduleInfo.moduleId,
          module: Number(moduleInfo.module),
          noteId: Number(noteId),
          details: data.content,
          newImages: images,
          deleteImageIds,
          onUploadProgress,
          linkTo: data.linkTo ?? [],
        });
      }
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
        attachments: data.newImageItems.map((item: { file: File; url: string }) => ({
          id: `img-${Date.now()}-${item.file.name}`,
          url: item.url,
          name: item.file.name,
          size: item.file.size,
        })),
        linkTo: data.linkTo ?? [],
      };
      if (isInAddView) {
        onChange?.([newNote, ...notes]);
        handleModalClose();
      } else {
        if (isRequestModule) {
          requestAddMutation.mutate({
            id: moduleInfo.moduleId,
            details: data.content,
            images,
            onUploadProgress,
          });
        } else {
          clientAddMutation.mutate({
            moduleId: moduleInfo.moduleId,
            module: Number(moduleInfo.module),
            details: data.content,
            attachments: images,
            onUploadProgress,
          });
        }
      }
    }
  };

  const handleDeleteConfirm = () => {
    if (!pendingDeleteId) return;
    if (isRequestModule) {
      requestDeleteMutation.mutate(Number(pendingDeleteId));
    } else {
      clientDeleteMutation.mutate({
        module: moduleInfo.module,
        moduleId: moduleInfo.moduleId,
        noteId: Number(pendingDeleteId),
      });
    }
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
