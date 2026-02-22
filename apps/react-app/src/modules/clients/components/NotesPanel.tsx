import { useIntl } from "react-intl";
import { HiOutlineUser, HiOutlineEllipsisHorizontal } from "react-icons/hi2";
import { SidePanel } from "@jadwalh-field/ui";
import type { Note } from "../types";

interface NoteCardProps {
    note: Note;
}

function NoteCard({ note }: NoteCardProps) {
    return (
        <div className="px-4 py-3 bg-[#F9FAFB]  rounded-lg border-[0.5px] border-[#3C3C434A]">
            <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                    <HiOutlineUser className="w-4 h-4 text-[#6B7280]" />
                    <p className="text-sm text-[#6B7280]">{note.author}</p>
                </div>
                <button
                    type="button"
                    className="p-1 rounded-md text-[#6B7280] hover:text-[#111827] hover:bg-gray-100 transition-colors bg-transparent border-none cursor-pointer"
                    aria-label="More options"
                >
                    <HiOutlineEllipsisHorizontal className="w-5 h-5" />
                </button>
            </div>
            <p className="text-sm text-[#6B7280] leading-relaxed">
                {note.preview}
            </p>
            {note.avatarColors && (
                <div className="flex mt-3">
                    {note.avatarColors.map((color, i) => (
                        <div
                            key={i}
                            className={`w-7 h-7 rounded-full ${color} border-2 border-white -ml-1 first:ml-0`}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}

interface NotesPanelProps {
    notes: Note[];
}

export function NotesPanel({ notes }: NotesPanelProps) {
    const intl = useIntl();

    return (
        <SidePanel
            title={intl.formatMessage({ id: "client.details.notes" })}
            addLabel={intl.formatMessage({ id: "client.details.add" })}
        >
            {notes.map((note) => (
                <NoteCard key={note.id} note={note} />
            ))}
        </SidePanel>
    );
}
