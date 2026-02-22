import { useState } from 'react'
import { useIntl } from 'react-intl'
import { HiPlus } from 'react-icons/hi2'

const TABS = ['Schedule', 'Requests', 'Quotes', 'Jobs', 'Invoices', 'Properties']

export function ClientTabs() {
  const intl = useIntl()
  const [activeTab, setActiveTab] = useState(0)

  return (
    <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
      {/* Tab bar */}
      <div className="flex border-b border-gray-200 px-6">
        {TABS.map((tab, i) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(i)}
            className={`flex-shrink-0 px-0 py-4 me-8 text-sm font-medium border-b-2 -mb-px transition-colors bg-transparent cursor-pointer border-x-0 border-t-0 ${
              activeTab === i
                ? 'border-b-blue-600 text-blue-600'
                : 'border-b-transparent text-gray-400 hover:text-gray-600'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="p-6">
        <button
          type="button"
          className="flex items-center gap-2 px-5 py-2.5 bg-[#0D2B46] text-white text-sm font-medium rounded-full hover:opacity-90 transition-opacity cursor-pointer border-none"
        >
          <HiPlus className="w-4 h-4" />
          {intl.formatMessage({ id: 'client.details.addNew' })}
        </button>
      </div>
    </div>
  )
}
