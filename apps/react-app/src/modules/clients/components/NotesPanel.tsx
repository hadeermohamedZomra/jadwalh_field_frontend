import { useState, useEffect, useMemo } from "react";
import { useIntl } from "react-intl";
import { SidePanel, Modal } from "@jadwalh-field/ui";
import { useAddNote, useEditNote, useDeleteNote } from "@/services/client-service";
import type { Note } from "../types";
import { NoteList, type NoteListItem } from "@/components/shared/NoteList";
import { NoteModal, type NoteFormData } from "./NoteModal";
import { useHasPermission } from "@/hooks/usePermission";

// ─── NotesPanel ───────────────────────────────────────────────────────────────

interface NotesPanelProps {
    notes: Note[];
    clientId: number;
}

function mapClientNotesToNoteListItems(
    notes: Note[],
    formatDate: (date: string, opts: Intl.DateTimeFormatOptions) => string
): NoteListItem[] {
    return notes.map((note) => {
        const authorName = `${note.authorFirstName} ${note.authorLastName}`;
        const formattedDate = formatDate(note.createdAt, {
            year: "numeric",
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
        return {
            id: note.id,
            content: note.content,
            subtitle: `${authorName} · ${formattedDate}`,
            images: note.images?.map((img) => ({
                id: img.id,
                url: img.url,
                name: img.name,
            })),
        };
    });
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

    const formatDate = intl.formatDate.bind(intl);
    const noteListItems = useMemo(
        () => mapClientNotesToNoteListItems(notes, formatDate),
        [notes, formatDate]
    );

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

    const handleEditFromItem = (item: NoteListItem) => {
        const note = notes.find((n) => n.id === item.id);
        if (note) handleEdit(note);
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
                addLabel={hasNotesStore ? intl.formatMessage({ id: "client.details.add" }) : undefined}
                onAdd={hasNotesStore ? handleAdd : undefined}
            >
                <NoteList
                    title={intl.formatMessage({ id: "client.details.notes" })}
                    notes={noteListItems}
                    emptyMessage={intl.formatMessage({ id: "client.details.noNotes" })}
                    addButtonLabel={intl.formatMessage({ id: "client.details.add" })}
                    onAddNote={handleAdd}
                    onEditNote={hasNotesUpdate ? handleEditFromItem : undefined}
                    onDeleteNote={hasNotesDestroy ? (id) => setPendingDeleteId(id) : undefined}
                    editLabel={intl.formatMessage({ id: "client.details.notes.edit" })}
                    deleteLabel={intl.formatMessage({ id: "client.details.notes.delete" })}
                />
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
