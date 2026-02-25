import { useState } from "react";
import { useIntl } from "react-intl";
import { SidePanel, Modal } from "@jadwalh-field/ui";
import type { Note, NoteImage } from "../types";
import { NoteCard } from "./NoteCard";
import { NoteModal, type NoteFormData } from "./NoteModal";

// ─── NotesPanel ───────────────────────────────────────────────────────────────

interface NotesPanelProps {
    notes: Note[];
}

export function NotesPanel({ notes: initialNotes }: NotesPanelProps) {
    const intl = useIntl();
    const [notes, setNotes] = useState(initialNotes);
    const [showNoteModal, setShowNoteModal] = useState(false);
    const [editingNote, setEditingNote] = useState<Note | null>(null);
    const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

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
        const newImages: NoteImage[] = data.newImageItems.map((item, i) => ({
            id: `img-${Date.now()}-${i}`,
            url: item.url,
            name: item.file.name,
        }));

        if (noteId) {
            setNotes((prev) =>
                prev.map((n) =>
                    n.id === noteId
                        ? {
                              ...n,
                              content: data.content,
                              images: [...data.existingImages, ...newImages],
                          }
                        : n
                )
            );
        } else {
            const newNote: Note = {
                id: `note-${Date.now()}`,
                authorFirstName: "Current",
                authorLastName: "User",
                createdAt: new Date().toISOString(),
                content: data.content,
                images: newImages,
            };
            setNotes((prev) => [newNote, ...prev]);
        }

        handleModalClose();
    };

    const handleDeleteConfirm = () => {
        setNotes((prev) => prev.filter((n) => n.id !== pendingDeleteId));
        setPendingDeleteId(null);
    };

    return (
        <>
            <SidePanel
                title={intl.formatMessage({ id: "client.details.notes" })}
                addLabel={intl.formatMessage({ id: "client.details.add" })}
                onAdd={handleAdd}
            >
                {notes.map((note) => (
                    <NoteCard
                        key={note.id}
                        note={note}
                        onEdit={handleEdit}
                        onDelete={(id) => setPendingDeleteId(id)}
                    />
                ))}
            </SidePanel>

            <NoteModal
                isOpen={showNoteModal}
                editNote={editingNote}
                onClose={handleModalClose}
                onSave={handleNoteSave}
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
