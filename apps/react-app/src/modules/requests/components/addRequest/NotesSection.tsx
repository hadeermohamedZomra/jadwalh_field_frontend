import { useIntl } from "react-intl";
import { FiFileText } from "react-icons/fi";
import { HiOutlineEllipsisVertical } from "react-icons/hi2";
import { SyncfusionButton } from "@jadwalh-field/ui";
import type { RequestNote } from "../types";

export interface NotesSectionProps {
  containerWidth: string;
  notes: RequestNote[];
  openNoteMenuId: string | null;
  setOpenNoteMenuId: (v: string | null) => void;
  onAddNote: () => void;
  onEditNote: (note: RequestNote) => void;
  onDeleteNote: (noteId: string) => void;
}

export function NotesSection({
  containerWidth,
  notes,
  openNoteMenuId,
  setOpenNoteMenuId,
  onAddNote,
  onEditNote,
  onDeleteNote,
}: NotesSectionProps) {
  const { formatMessage } = useIntl();

  return (
    <div
      className={`${containerWidth} bg-white rounded-lg border-[0.5px] border-[#3C3C434A]/29`}
    >
      <div className="flex items-center px-4 py-3 rounded-t-lg bg-[#F9FAFB] border-b-[0.5px] border-[#3C3C434A]/29">
        <h2 className="text-lg font-medium leading-7 text-[var(--color-text-primary)]">
          {formatMessage({ id: "addRequest.notes" })}
        </h2>
      </div>
      {notes.length === 0 ? (
        <div className="p-8 flex flex-col items-center justify-center gap-3 min-h-[140px]">
          <FiFileText className="w-10 h-10 text-[var(--color-text-muted)]" />
          <p className="text-sm text-[var(--color-text-secondary)] text-center max-w-sm">
            {formatMessage({ id: "addRequest.notesHint" })}
          </p>
          <SyncfusionButton type="button" variant="primary" onClick={onAddNote}>
            <span className="flex items-center gap-2">
              <span>+</span>
              {formatMessage({ id: "addRequest.addNote" })}
            </span>
          </SyncfusionButton>
        </div>
      ) : (
        <div className="p-4 flex flex-col gap-4">
          <ul className="flex flex-col gap-3 list-none m-0 p-0">
            {notes.map((note) => (
              <li
                key={note.id}
                className="flex items-start justify-between gap-3 p-4 rounded-lg bg-[#F9FAFB] border border-[#E5E7EB] shadow-sm"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-[var(--color-text-primary)] leading-relaxed">
                    {note.content}
                  </p>
                  {note.images && note.images.length > 0 && (
                    <div className="flex gap-2 mt-3 flex-wrap">
                      {note.images.map((img) => (
                        <div
                          key={img.id}
                          className="w-14 h-14 rounded-lg border border-[#E5E7EB] bg-[#F3F4F6] overflow-hidden flex-shrink-0"
                        >
                          {img.url.startsWith("blob:") || img.url.startsWith("http") ? (
                            <img
                              src={img.url}
                              alt={img.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <FiFileText className="w-6 h-6 text-[var(--color-text-muted)]" />
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div className="relative flex-shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenNoteMenuId((prev) => (prev === note.id ? null : note.id))
                    }
                    className="p-1.5 rounded hover:bg-[#E5E7EB] text-[var(--color-text-secondary)]"
                    aria-label={formatMessage({ id: "addRequest.addNote" })}
                  >
                    <HiOutlineEllipsisVertical className="w-4 h-4" />
                  </button>
                  {openNoteMenuId === note.id && (
                    <>
                      <div
                        className="fixed inset-0 z-10"
                        onClick={() => setOpenNoteMenuId(null)}
                        aria-hidden="true"
                      />
                      <div
                        className="absolute end-0 top-full mt-1 z-20 min-w-[120px] py-1 rounded-md border border-[#E5E7EB] bg-white shadow-lg"
                        role="menu"
                      >
                        <button
                          type="button"
                          className="w-full px-3 py-2 text-left text-sm text-[var(--color-text-primary)] hover:bg-[#F9FAFB]"
                          onClick={() => {
                            onEditNote(note);
                            setOpenNoteMenuId(null);
                          }}
                        >
                          {formatMessage({ id: "client.details.notes.edit" })}
                        </button>
                        <button
                          type="button"
                          className="w-full px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                          onClick={() => {
                            onDeleteNote(note.id);
                            setOpenNoteMenuId(null);
                          }}
                        >
                          {formatMessage({ id: "client.details.notes.delete" })}
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={onAddNote}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#F3F4F6] border border-[#E5E7EB] text-sm font-medium text-[var(--color-text-primary)] hover:bg-[#E5E7EB] transition-colors"
          >
            <span className="text-base leading-none">+</span>
            {formatMessage({ id: "addRequest.addNewNote" })}
          </button>
        </div>
      )}
    </div>
  );
}
