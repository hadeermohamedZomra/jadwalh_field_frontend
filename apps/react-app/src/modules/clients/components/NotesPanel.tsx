import { useIntl } from 'react-intl'
import { HiOutlineUser, HiOutlineEllipsisHorizontal, HiPlus } from 'react-icons/hi2'
import type { Note } from '../types'

interface NoteCardProps {
  note: Note
}

function NoteCard({ note }: NoteCardProps) {
  return (
    <div className="px-4 py-3 bg-white rounded-lg border-[0.5px] border-[#3C3C434A]/29">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full bg-[#F3F4F6] flex items-center justify-center shrink-0">
            <HiOutlineUser className="w-4 h-4 text-[#6B7280]" />
          </div>
          <p className="text-sm font-medium text-[#111827]">{note.author}</p>
        </div>
        <button
          type="button"
          className="p-1 rounded-md text-[#6B7280] hover:text-[#111827] hover:bg-gray-100 transition-colors bg-transparent border-none cursor-pointer"
          aria-label="More options"
        >
          <HiOutlineEllipsisHorizontal className="w-5 h-5" />
        </button>
      </div>
      <p className="text-sm text-[#6B7280] leading-relaxed">{note.preview}</p>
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
  )
}

interface NotesPanelProps {
  notes: Note[]
}

export function NotesPanel({ notes }: NotesPanelProps) {
  const intl = useIntl()

  return (
    <div className="w-full bg-white rounded-lg border-[0.5px] border-[#3C3C434A]/29">
      <div className="flex items-center justify-between px-4 py-3 rounded-t-lg bg-[#F9FAFB] border-b-[0.5px] border-[#3C3C434A]/29">
        <h3 className="text-lg text-[#111827]">
          {intl.formatMessage({ id: 'client.details.notes' })}
        </h3>
        <button
          type="button"
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#111827] border-[0.5px] border-[#3C3C434A]/29 rounded-lg hover:bg-gray-100 transition-colors bg-white cursor-pointer"
        >
          <HiPlus className="w-3.5 h-3.5" />
          {intl.formatMessage({ id: 'client.details.add' })}
        </button>
      </div>
      <div className="flex flex-col gap-2 p-3">
        {notes.map((note) => (
          <NoteCard key={note.id} note={note} />
        ))}
      </div>
    </div>
  )
}
