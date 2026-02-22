import { useParams, useNavigate } from 'react-router-dom'
import { useIntl } from 'react-intl'
import { HiOutlineArrowLeft, HiOutlineArrowRight, HiOutlinePencilSquare } from 'react-icons/hi2'
import { ClientInfoCard } from './components/ClientInfoCard'
import { ClientTabs } from './components/ClientTabs'
import { ContactsPanel } from './components/ContactsPanel'
import { NotesPanel } from './components/NotesPanel'
import type { ClientDetail, Contact, Note } from './types'

// ─── Mock data ────────────────────────────────────────────────────────────────

const mockClient: ClientDetail = {
  id: '1',
  name: 'Ahmad Mansour',
  company: 'Smart company',
  tags: [{ id: '1', label: 'New client', color: 'bg-teal-700' }],
}

const mockContacts: Contact[] = [
  { id: '1', name: 'Mohamed Ali', phone: '+966 212312322' },
  { id: '2', name: 'Mohamed Ali', phone: '+966 212312322' },
]

const mockNotes: Note[] = [
  {
    id: '1',
    author: 'Emily Brown',
    preview: 'Organize a meeting to discuss milestones an...',
  },
  {
    id: '2',
    author: 'Emily Brown',
    preview: 'Organize a meeting to discuss milestones an...',
    avatarColors: ['bg-gray-300', 'bg-gray-400'],
  },
]

// ─── Page ─────────────────────────────────────────────────────────────────────

export function ClientDetailsPage() {
  const { clientId: _clientId } = useParams<{ clientId: string }>()
  const navigate = useNavigate()
  const intl = useIntl()
  const isRTL = intl.locale === 'ar'

  return (
    <div>
      {/* Page header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/clients')}
            className="text-[#0D2B46] hover:opacity-70 transition-opacity bg-transparent border-none cursor-pointer p-0 flex items-center"
            aria-label={intl.formatMessage({ id: 'client.details.back' })}
          >
            {isRTL ? (
              <HiOutlineArrowRight className="w-6 h-6" />
            ) : (
              <HiOutlineArrowLeft className="w-6 h-6" />
            )}
          </button>
          <h1 className="text-xl font-bold text-[#0D2B46]">
            {intl.formatMessage({ id: 'client.details.title' })}
          </h1>
        </div>

        <button
          type="button"
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#0D2B46] bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors cursor-pointer"
        >
          <HiOutlinePencilSquare className="w-4 h-4" />
          {intl.formatMessage({ id: 'client.details.edit' })}
        </button>
      </div>

      {/* Two-column layout */}
      <div className="flex gap-4 items-start">
        {/* Left column */}
        <div className="flex-1 min-w-0 space-y-4">
          <ClientInfoCard client={mockClient} />
          <ClientTabs />
        </div>

        {/* Right column */}
        <div className="w-[340px] flex-shrink-0 space-y-4">
          <ContactsPanel contacts={mockContacts} />
          <NotesPanel notes={mockNotes} />
        </div>
      </div>
    </div>
  )
}
