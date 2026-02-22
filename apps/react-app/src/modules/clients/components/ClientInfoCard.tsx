import { useIntl } from 'react-intl'
import { HiPlus } from 'react-icons/hi2'
import type { ClientDetail } from '../types'

interface ClientInfoCardProps {
  client: ClientDetail
}

export function ClientInfoCard({ client }: ClientInfoCardProps) {
  const intl = useIntl()

  return (
    <div className="w-full bg-white rounded-lg border-[0.5px] border-[#3C3C434A]/29">
      <div className="flex flex-col px-6 py-4 rounded-t-lg bg-[#F9FAFB] border-b-[0.5px] border-[#3C3C434A]/29">
        <h2 className="text-lg text-[#111827]">{client.name}</h2>
        <p className="text-sm text-[#6B7280]">{client.company}</p>
      </div>
      <div className="px-6 py-4 flex items-center gap-2 flex-wrap">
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
          className="flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium text-[#6B7280] border-[0.5px] border-[#3C3C434A]/29 hover:bg-gray-50 transition-colors bg-transparent cursor-pointer"
        >
          <HiPlus className="w-3 h-3" />
          {intl.formatMessage({ id: 'client.details.addTag' })}
        </button>
      </div>
    </div>
  )
}
