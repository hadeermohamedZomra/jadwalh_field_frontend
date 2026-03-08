import { useIntl } from "react-intl";
import { NoteList, type NoteListItem } from "@/components/shared/NoteList";
import type { RequestNote } from "../types";

export interface NotesSectionProps {
  containerWidth: string;
  notes: RequestNote[];
  onAddNote: () => void;
  onEditNote: (note: RequestNote) => void;
  onDeleteNote: (noteId: string) => void;
}

function mapRequestNotesToNoteListItems(notes: RequestNote[]): NoteListItem[] {
  return notes.map((note) => ({
    id: note.id,
    content: note.content,
    images: note.images?.map((img) => ({
      id: img.id,
      url: img.url,
      name: img.name,
    })),
  }));
}

export function NotesSection({
  containerWidth,
  notes,
  onAddNote,
  onEditNote,
  onDeleteNote,
}: NotesSectionProps) {
  const { formatMessage } = useIntl();
  const noteListItems = mapRequestNotesToNoteListItems(notes);

  return (
    <NoteList
      containerClassName={containerWidth}
      title={formatMessage({ id: "addRequest.notes" })}
      notes={noteListItems}
      emptyMessage={formatMessage({ id: "addRequest.notesHint" })}
      addButtonLabel={formatMessage({ id: "addRequest.addNewNote" })}
      addButtonLabelEmpty={formatMessage({ id: "addRequest.addNote" })}
      onAddNote={onAddNote}
      onEditNote={(item) => {
        const note = notes.find((n) => n.id === item.id);
        if (note) onEditNote(note);
      }}
      onDeleteNote={onDeleteNote}
      editLabel={formatMessage({ id: "client.details.notes.edit" })}
      deleteLabel={formatMessage({ id: "client.details.notes.delete" })}
    />
  );
}
