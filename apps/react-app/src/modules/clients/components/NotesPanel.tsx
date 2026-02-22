import { useIntl } from 'react-intl'
import { HiOutlineUser, HiOutlineEllipsisHorizontal, HiPlus } from 'react-icons/hi2'
import type { Note } from '../types'

interface NoteCardProps {
  note: Note
}

function NoteCard({ note }: NoteCardProps) {
  return (
    <div className="px-4 py-3 rounded-2xl border border-gray-200">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
            <HiOutlineUser className="w-4 h-4 text-gray-400" />
          </div>
          <p className="text-sm font-semibold text-[#0D2B46]">{note.author}</p>
        </div>
        <button
          type="button"
          className="p-1 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors bg-transparent border-none cursor-pointer"
          aria-label="More options"
        >
          <HiOutlineEllipsisHorizontal className="w-5 h-5" />
        </button>
      </div>
      <p className="text-sm text-gray-500 leading-relaxed">{note.preview}</p>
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
    <div className="bg-white rounded-2xl px-5 py-4 border border-gray-100">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-base font-bold text-[#0D2B46]">
          {intl.formatMessage({ id: 'client.details.notes' })}
        </h3>
        <button
          type="button"
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0D2B46] border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors bg-white cursor-pointer"
        >
          <HiPlus className="w-3.5 h-3.5" />
          {intl.formatMessage({ id: 'client.details.add' })}
        </button>
      </div>
      <div className="space-y-3">
        {notes.map((note) => (
          <NoteCard key={note.id} note={note} />
        ))}
      </div>
    </div>
  )
}
