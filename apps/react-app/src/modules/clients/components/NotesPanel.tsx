import { useState, useEffect } from "react";
import { useIntl } from "react-intl";
import { SidePanel, Modal } from "@jadwalh-field/ui";
import { useAddNote, useEditNote, useDeleteNote } from "@/services/client-service";
import type { Note } from "../types";
import { NoteCard } from "./NoteCard";
import { NoteModal, type NoteFormData } from "./NoteModal";
import { useHasPermission } from "@/hooks/usePermission";

// ─── NotesPanel ───────────────────────────────────────────────────────────────

interface NotesPanelProps {
    notes: Note[];
    clientId: number;
}

export function NotesPanel({ notes: initialNotes, clientId }: NotesPanelProps) {
    const intl = useIntl();
    const [notes, setNotes] = useState(initialNotes);
    const [showNoteModal, setShowNoteModal] = useState(false);
    const [editingNote, setEditingNote] = useState<Note | null>(null);
    const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

    const hasNotesStore = useHasPermission("clients.notes.store");
    const hasNotesUpdate = useHasPermission("clients.notes.update");
    const hasNotesDestroy = useHasPermission("clients.notes.destroy");

    // Sync local state when parent re-fetches after mutation
    useEffect(() => {
        setNotes(initialNotes);
    }, [initialNotes]);

    const addNoteMutation = useAddNote(undefined, () => {
        setShowNoteModal(false);
        setEditingNote(null);
    });

    const editNoteMutation = useEditNote(undefined, () => {
        setShowNoteModal(false);
        setEditingNote(null);
    });

    const deleteNoteMutation = useDeleteNote(undefined, () => {
        setPendingDeleteId(null);
    });

    const handleAdd = () => {
        setEditingNote(null);
        setShowNoteModal(true);
    };

    const handleEdit = (note: Note) => {
        setEditingNote(note);
        setShowNoteModal(true);
    };

    const handleModalClose = () => {
        setShowNoteModal(false);
        setEditingNote(null);
    };

    const handleNoteSave = (data: NoteFormData, noteId?: string) => {
        const images = data.newImageItems.map((item) => item.file);

        if (noteId) {
            const originalImages = editingNote?.images ?? [];
            const keptIds = new Set(data.existingImages.map((img) => img.id));
            const deleteImageIds = originalImages
                .filter((img) => !keptIds.has(img.id))
                .map((img) => img.id);

            editNoteMutation.mutate({
                clientId,
                noteId: Number(noteId),
                details: data.content,
                newImages: images,
                deleteImageIds,
            });
        } else {
            addNoteMutation.mutate({ clientId, details: data.content, images });
        }
    };

    const handleDeleteConfirm = () => {
        if (!pendingDeleteId) return;
        deleteNoteMutation.mutate({ clientId, noteId: Number(pendingDeleteId) });
    };

    return (
        <>
            <SidePanel
                title={intl.formatMessage({ id: "client.details.notes" })}
                addLabel={intl.formatMessage({ id: "client.details.add" })}
                onAdd={hasNotesStore ? handleAdd : undefined}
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
                            onEdit={hasNotesUpdate ? handleEdit : undefined}
                            onDelete={hasNotesDestroy ? (id) => setPendingDeleteId(id) : undefined}
                        />
                    ))
                )}
            </SidePanel>

            <NoteModal
                isOpen={showNoteModal}
                editNote={editingNote}
                onClose={handleModalClose}
                onSave={handleNoteSave}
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
                                content: intl.formatMessage({ id: "client.details.notes.deleteNo" }),
                            },
                        },
                        {
                            click: handleDeleteConfirm,
                            buttonModel: {
                                isPrimary: true,
                                content: intl.formatMessage({ id: "client.details.notes.deleteYes" }),
                            },
                        },
                    ]}
                >
                    <p className="text-sm text-[#374151]">
                        {intl.formatMessage({ id: "client.details.notes.deleteConfirm" })}
                    </p>
                </Modal>
            )}
        </>
    );
}
