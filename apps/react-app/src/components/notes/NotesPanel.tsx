import { useState, useEffect } from "react";
import { useIntl } from "react-intl";
import { SidePanel, Modal } from "@jadwalh-field/ui";
import type { Note } from "./types";
import { NoteCard } from "./NoteCard";
import { NoteModal, type NoteFormData } from "./NoteModal";

// ─── NotesPanel ───────────────────────────────────────────────────────────────

interface NotesPanelProps {
    notes: Note[];
    onSave: (data: NoteFormData, noteId?: string) => void;
    onDelete: (noteId: string) => void;
    canAdd?: boolean;
    canEdit?: boolean;
    canDelete?: boolean;
    isSubmitting?: boolean;
}

export function NotesPanel({
    notes: initialNotes,
    onSave,
    onDelete,
    canAdd = true,
    canEdit = true,
    canDelete = true,
    isSubmitting,
}: NotesPanelProps) {
    const intl = useIntl();
    const [notes, setNotes] = useState(initialNotes);
    const [showNoteModal, setShowNoteModal] = useState(false);
    const [editingNote, setEditingNote] = useState<Note | null>(null);
    const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

    // Sync local state when parent re-fetches after mutation
    useEffect(() => {
        setNotes(initialNotes);
    }, [initialNotes]);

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
        const deleteImageIds = noteId
            ? (editingNote?.images ?? [])
                .filter((img) => !data.existingImages.some((e) => e.id === img.id))
                .map((img) => img.id)
            : undefined;

        onSave({ ...data, deleteImageIds }, noteId);
        handleModalClose();
    };

    const handleDeleteConfirm = () => {
        if (!pendingDeleteId) return;
        onDelete(pendingDeleteId);
        setPendingDeleteId(null);
    };

    return (
        <>
            <SidePanel
                title={intl.formatMessage({ id: "client.details.notes" })}
                addLabel={intl.formatMessage({ id: "client.details.add" })}
                onAdd={canAdd ? handleAdd : undefined}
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
                            onEdit={canEdit ? handleEdit : undefined}
                            onDelete={canDelete ? (id) => setPendingDeleteId(id) : undefined}
                        />
                    ))
                )}
            </SidePanel>

            <NoteModal
                isOpen={showNoteModal}
                editNote={editingNote}
                onClose={handleModalClose}
                onSave={handleNoteSave}
                isSubmitting={isSubmitting}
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
                    <p className="text-sm text-label">
                        {intl.formatMessage({ id: "client.details.notes.deleteConfirm" })}
                    </p>
                </Modal>
            )}
        </>
    );
}
