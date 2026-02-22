import { useIntl } from 'react-intl'
import { HiPlus } from 'react-icons/hi2'
import type { ClientDetail } from '../types'

interface ClientInfoCardProps {
  client: ClientDetail
}

export function ClientInfoCard({ client }: ClientInfoCardProps) {
  const intl = useIntl()

  return (
    <div className="bg-white rounded-2xl px-6 py-5 border border-gray-100">
      <h2 className="text-2xl font-bold text-[#0D2B46] leading-tight">{client.name}</h2>
      <p className="text-sm text-gray-500 mt-1 mb-4">{client.company}</p>
      <div className="flex items-center gap-2 flex-wrap">
        {client.tags.map((tag) => (
          <span
            key={tag.id}
            className={`px-3 py-1 rounded-full text-xs font-medium text-white ${tag.color}`}
          >
            {tag.label}
          </span>
        ))}
        <button
          type="button"
          className="flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium text-gray-400 border border-gray-200 hover:border-gray-400 hover:text-gray-600 transition-colors bg-transparent cursor-pointer"
        >
          <HiPlus className="w-3 h-3" />
          {intl.formatMessage({ id: 'client.details.addTag' })}
        </button>
      </div>
    </div>
  )
}
