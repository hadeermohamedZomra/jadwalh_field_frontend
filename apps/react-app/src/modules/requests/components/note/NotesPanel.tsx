import { useState, useEffect } from "react";
import { useIntl } from "react-intl";
import { useSelector } from "react-redux";
import { SidePanel, Modal } from "@jadwalh-field/ui";
import { getProfileData } from "@/store/profile.slice";
import type { Note } from "./types";
import { NoteCard } from "./NoteCard";
import { NoteModal, type NoteFormData } from "./NoteModal";

interface NotesPanelProps {
  notes: Note[];
  onChange: (notes: Note[]) => void;
}

let _nextNoteId = 1;

export function NotesPanel({ notes, onChange }: NotesPanelProps) {
  const intl = useIntl();
  const profile = useSelector(getProfileData);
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
    if (noteId) {
      onChange(
        notes.map((n) =>
          n.id === noteId
            ? { ...n, content: data.content, images: data.existingImages }
            : n,
        ),
      );
    } else {
      const authorFirstName = profile?.full_name?.split(" ")[0] ?? "";
      const authorLastName = profile?.full_name?.split(" ").slice(1).join(" ") ?? "";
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
      };
      onChange([newNote, ...notes]);
    }
    handleModalClose();
  };

  const handleDeleteConfirm = () => {
    if (!pendingDeleteId) return;
    onChange(notes.filter((n) => n.id !== pendingDeleteId));
    setPendingDeleteId(null);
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
