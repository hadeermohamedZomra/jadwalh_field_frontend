import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useIntl } from 'react-intl'
import { useMediaQuery } from 'usehooks-ts'
import { useLayout } from '@/contexts/LayoutContext'
import { HiMiniArrowLeft, HiMiniArrowRight, HiOutlinePencilSquare, HiOutlineMapPin } from 'react-icons/hi2'
import { ContactsPanel } from './components/ContactsPanel'
import { LocationPanel } from './components/LocationPanel'
import { AddContactModal } from './components/addContact/AddContact'
import type { Contact, PropertyDetail } from './types'

// ─── Mock data ────────────────────────────────────────────────────────────────

const mockProperty: PropertyDetail = {
  id: '1',
  title: 'Main Office Building',
  short_address: 'MOB-001',
  street_1: '123 King Fahd Road',
  city: 'Riyadh',
  province: 'Riyadh Province',
  tags: [{ id: '1', label: 'Commercial', color: 'bg-blue-700' }],
  createdAt: '2024-11-15T09:30:00Z',
}

const mockContacts: Contact[] = [
  { id: '1', name: 'Mohamed Ali', phone: '+966 212312322' },
  { id: '2', name: 'Sara Ahmed', phone: '+966 212312323' },
]

// ─── Page ─────────────────────────────────────────────────────────────────────

export function PropertyDetailsPage() {
  const navigate = useNavigate()
  const { clientId } = useParams<{ clientId: string; propertyId: string }>()
  const intl = useIntl()
  const isRTL = intl.locale === 'ar'
  const [isAddContactOpen, setIsAddContactOpen] = useState(false)
  const { setHideSidebar } = useLayout()
  const isMobile = useMediaQuery('(max-width: 1000px)')
  const containerWidth = isMobile ? 'w-full' : 'w-[960px] max-w-[960px]'
  const handleBack = () => navigate(-1)

  useEffect(() => {
    setHideSidebar(true)
    return () => setHideSidebar(false)
  }, [setHideSidebar])

  return (
    <div className={`-m-6 min-h-[calc(100vh-4rem)] bg-[#f5f5f5] ${isMobile ? 'px-4' : 'px-0'}`}>
      <div className="w-full flex flex-col items-center">
        {/* Page header */}
        <div className="w-full border-b-[0.5px] border-[#3C3C434A]/29 mb-[15px]">
          <div className={`flex items-center justify-between py-[15px] ${containerWidth} mx-auto`}>
            <button
              type="button"
              onClick={handleBack}
              className="flex items-center gap-2 text-[#111827] hover:opacity-70 transition-opacity bg-transparent border-none cursor-pointer p-0"
            >
              {isRTL ? (
                <HiMiniArrowRight className="w-4 h-4" />
              ) : (
                <HiMiniArrowLeft className="w-4 h-4" />
              )}
              <span className="text-lg font-semibold">
                {mockProperty.title}
              </span>
            </button>

            <div className="flex items-center gap-3">
              <button
                type="button"
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#111827] rounded-lg hover:bg-[#1f2937] transition-colors cursor-pointer border-none"
              >
                <HiOutlineMapPin className="w-4 h-4" />
                {intl.formatMessage({ id: 'property.details.showOnMap' })}
              </button>
              <button
                type="button"
                onClick={() => navigate(`/clients/${clientId}/properties/${mockProperty.id}/edit`)}
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#111827] bg-white border-[0.5px] border-[#3C3C434A] rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
              >
                <HiOutlinePencilSquare className="w-4 h-4" />
                {intl.formatMessage({ id: 'client.details.edit' })}
              </button>
            </div>
          </div>
        </div>

        {/* Two-column layout */}
        <div className={`flex gap-4 items-start pb-10 ${containerWidth}`}>
          {/* Left column — empty, reserved for future content */}
          <div className="flex-1 min-w-0" />

          {/* Right column */}
          <div className="w-[340px] shrink-0 space-y-4">
            <ContactsPanel contacts={mockContacts} onAdd={() => setIsAddContactOpen(true)} />
            <LocationPanel property={mockProperty} />
          </div>
        </div>
      </div>

      <AddContactModal
        isOpen={isAddContactOpen}
        onClose={() => setIsAddContactOpen(false)}
      />
    </div>
  )
}
