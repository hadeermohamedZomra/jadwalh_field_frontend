import { useIntl } from 'react-intl'
import { HiOutlineUser, HiOutlineEllipsisHorizontal, HiPlus } from 'react-icons/hi2'
import type { Contact } from '../types'

interface ContactCardProps {
  contact: Contact
}

function ContactCard({ contact }: ContactCardProps) {
  return (
    <div className="flex items-center gap-3 px-4 py-3 rounded-2xl border border-gray-200">
      <div className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
        <HiOutlineUser className="w-5 h-5 text-gray-400" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-[#0D2B46]">{contact.name}</p>
        <p className="text-sm text-gray-500 mt-0.5">{contact.phone}</p>
      </div>
      <button
        type="button"
        className="p-1 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors bg-transparent border-none cursor-pointer flex-shrink-0"
        aria-label="More options"
      >
        <HiOutlineEllipsisHorizontal className="w-5 h-5" />
      </button>
    </div>
  )
}

interface ContactsPanelProps {
  contacts: Contact[]
}

export function ContactsPanel({ contacts }: ContactsPanelProps) {
  const intl = useIntl()

  return (
    <div className="bg-white rounded-2xl px-5 py-4 border border-gray-100">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-base font-bold text-[#0D2B46]">
          {intl.formatMessage({ id: 'client.details.contacts' })}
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
        {contacts.map((contact) => (
          <ContactCard key={contact.id} contact={contact} />
        ))}
      </div>
    </div>
  )
}
