import { useEffect, useState } from "react";
import { useIntl } from "react-intl";
import { useSelector } from "react-redux";
import { SidePanel, Modal } from "@jadwalh-field/ui";
import { getProfileData } from "@/store/profile.slice";
import type { Note, NoteRelatedLinks } from "./types";
import { NoteCard } from "./NoteCard";
import { NoteModal, type NoteFormData } from "./NoteModal";
import {
  useDeleteNote as useClientDeleteNote,
  useEditNote as useClientEditNote,
  useGetNoteData,
  useAddNote as useClientAddNote,
} from "@/services/client-service";

interface NotesPanelProps {
  notes: Note[];
  onChange?: (notes: Note[]) => void;
  isInAddView?: boolean;
  moduleInfo: {
    moduleId: number;
    module: "client" | "service_request" | "job" | "visit";
    /** When `module` is `visit`, pass the parent job id for cache invalidation. */
    jobId?: string;
  };
  /** Ids to associate when the user checks quotes / jobs / invoices (e.g. current quote on a request). */
  availableRelatedIds?: NoteRelatedLinks;
}

let _nextNoteId = 1;

export function NotesPanel({
  notes,
  onChange,
  isInAddView = true,
  moduleInfo,
  availableRelatedIds,
}: NotesPanelProps) {
  const intl = useIntl();
  const profile = useSelector(getProfileData);
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [backendError, setBackendError] = useState<unknown>(null);

  const clientNoteQuery = useGetNoteData(
    editingNoteId ? Number(editingNoteId) : 0,
  );

  const noteData = clientNoteQuery.data;
  const isNoteDataLoading = clientNoteQuery.isLoading;


  const clientEditMutation = useClientEditNote(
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
  const clientAddMutation = useClientAddNote(
    (err) => setBackendError(err),
    () => {
      setShowNoteModal(false);
      setEditingNote(null);
    },
  );

  const editNoteMutation = clientEditMutation;
  const addNoteMutation = clientAddMutation;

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
      // Use IDs from the modal — it compares the live file list to what was loaded.
      // Recomputing from `editingNote` breaks when API returns numeric attachment ids
      // but the form uses strings (Set.has fails and every file is sent as deleted).
      const deleteImageIds = data.deleteImageIds ?? [];
      clientEditMutation.mutate({
        moduleId: moduleInfo.moduleId,
        module: moduleInfo.module as
          | "client"
          | "service_request"
          | "job"
          | "visit",
        jobId: moduleInfo.jobId,
        noteId: Number(noteId),
        details: data.content,
        newImages: images,
        deleteImageIds,
        onUploadProgress,
        related_links: data.related_links,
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
        attachments: data.newImageItems.map(
          (item: { file: File; url: string }) => ({
            id: `img-${Date.now()}-${item.file.name}`,
            url: item.url,
            name: item.file.name,
            size: item.file.size,
          }),
        ),
        related_links: data.related_links ?? {},
      };
      if (isInAddView) {
        onChange?.([newNote, ...notes]);
        handleModalClose();
      } else {
        clientAddMutation.mutate({
          moduleId: moduleInfo.moduleId,
          module: moduleInfo.module as
            | "client"
            | "service_request"
            | "job"
            | "visit",
          jobId: moduleInfo.jobId,
          details: data.content,
          attachments: images,
          related_links: data.related_links,
          onUploadProgress,
        });
      }
    }
  };

  const handleDeleteConfirm = () => {
    if (!pendingDeleteId) return;
    clientDeleteMutation.mutate({
      module: moduleInfo.module as
        | "client"
        | "service_request"
        | "job"
        | "visit",
      moduleId: moduleInfo.moduleId,
      jobId: moduleInfo.jobId,
      noteId: Number(pendingDeleteId),
    });
  };

  return (
    <>
      <SidePanel
        title={intl.formatMessage({ id: "client.details.notes" })}
        addLabel={intl.formatMessage({ id: "client.details.add" })}
        onAdd={handleAdd}
        showPlusIcon={true}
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
        availableRelatedIds={availableRelatedIds}
        onClose={handleModalClose}
        onSave={handleNoteSave}
        backendError={backendError}
        onClearBackendError={() => setBackendError(null)}
        isSubmitting={
          editingNote ? editNoteMutation.isPending : addNoteMutation.isPending
        }
      />

      {pendingDeleteId && (
        <Modal
          isOpen={!!pendingDeleteId}
          onClose={() => setPendingDeleteId(null)}
          maxWidth="400px"
          title={intl.formatMessage({ id: "client.details.notes.deleteNoteTitle" })}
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
