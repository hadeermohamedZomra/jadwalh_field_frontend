import { useIntl } from 'react-intl'
import { HiOutlineUser, HiOutlineEllipsisHorizontal, HiPlus } from 'react-icons/hi2'
import type { Contact } from '../types'

interface ContactCardProps {
  contact: Contact
}

function ContactCard({ contact }: ContactCardProps) {
  return (
    <div className="flex items-center gap-3 px-4 py-3 bg-white rounded-lg border-[0.5px] border-[#3C3C434A]/29">
      <div className="w-9 h-9 rounded-full bg-[#F3F4F6] flex items-center justify-center shrink-0">
        <HiOutlineUser className="w-5 h-5 text-[#6B7280]" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-[#111827]">{contact.name}</p>
        <p className="text-sm text-[#6B7280] mt-0.5">{contact.phone}</p>
      </div>
      <button
        type="button"
        className="p-1 rounded-md text-[#6B7280] hover:text-[#111827] hover:bg-gray-100 transition-colors bg-transparent border-none cursor-pointer shrink-0"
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
    <div className="w-full bg-white rounded-lg border-[0.5px] border-[#3C3C434A]/29">
      <div className="flex items-center justify-between px-4 py-3 rounded-t-lg bg-[#F9FAFB] border-b-[0.5px] border-[#3C3C434A]/29">
        <h3 className="text-lg text-[#111827]">
          {intl.formatMessage({ id: 'client.details.contacts' })}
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
        {contacts.map((contact) => (
          <ContactCard key={contact.id} contact={contact} />
        ))}
      </div>
    </div>
  )
}
