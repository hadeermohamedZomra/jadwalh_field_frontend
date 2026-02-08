import { useState } from 'react'
import { useIntl } from 'react-intl'
import { ButtonComponent } from '@syncfusion/ej2-react-buttons'
import { TimePickerComponent } from '@syncfusion/ej2-react-calendars'
import { FiClock } from 'react-icons/fi'
import { Modal } from '../../../components/shared'
import { toast } from 'react-toastify'
import type { BusinessHours } from '../types'

interface BusinessHoursTabProps {
  businessHours: BusinessHours[]
  showBusinessHours: boolean
  onBusinessHoursChange: (hours: BusinessHours[]) => void
  onShowBusinessHoursChange: (show: boolean) => void
  onUnsavedChanges: () => void
}

export function BusinessHoursTab({
  businessHours,
  showBusinessHours,
  onBusinessHoursChange,
  onShowBusinessHoursChange,
  onUnsavedChanges,
}: BusinessHoursTabProps) {
  const intl = useIntl()
  const isRTL = intl.locale === 'ar'
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [modalBusinessHours, setModalBusinessHours] = useState<BusinessHours[]>([])

  const formatBusinessHours = (day: BusinessHours): string => {
    if (!day.isOpen) {
      return intl.formatMessage({ id: 'settings.closed' })
    }
    if (day.startTime && day.endTime) {
      const start = day.startTime.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      })
      const end = day.endTime.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      })
      return `${start} - ${end}`
    }
    return intl.formatMessage({ id: 'settings.closed' })
  }

  const handleOpenModal = () => {
    setModalBusinessHours(JSON.parse(JSON.stringify(businessHours)))
    setIsModalOpen(true)
  }

  const handleCloseModal = () => {
    setIsModalOpen(false)
  }

  const handleSaveBusinessHours = () => {
    // Validate business hours
    for (const day of modalBusinessHours) {
      if (day.isOpen && day.startTime && day.endTime) {
        if (day.endTime <= day.startTime) {
          toast.error(intl.formatMessage({ id: 'validation.endTimeBeforeStart' }))
          return
        }
      }
    }

    onBusinessHoursChange(modalBusinessHours)
    onUnsavedChanges()
    setIsModalOpen(false)
  }

  const handleCopyToAllDays = (sourceDay: BusinessHours) => {
    const updated = modalBusinessHours.map((day) => ({
      ...day,
      isOpen: sourceDay.isOpen,
      startTime: sourceDay.startTime ? new Date(sourceDay.startTime) : undefined,
      endTime: sourceDay.endTime ? new Date(sourceDay.endTime) : undefined,
    }))
    setModalBusinessHours(updated)
  }

  return (
    <>
      <style>{`
        .time-picker-modal .e-input-group {
          background: #F9FAFB !important;
          border: 1px solid #E5E7EB !important;
          border-radius: 8px !important;
          height: 40px !important;
          min-height: 40px !important;
          width: 100% !important;
          padding: 0 !important;
        }
        .time-picker-modal .e-input-group .e-input {
          background: transparent !important;
          border: none !important;
          border-radius: 8px !important;
          height: 40px !important;
          min-height: 40px !important;
          padding-left: 12px !important;
          padding-right: 40px !important;
          color: #111827 !important;
          font-size: 14px !important;
          line-height: 40px !important;
        }
        .time-picker-modal .e-input-group .e-input::placeholder {
          color: #9CA3AF !important;
          opacity: 1 !important;
        }
        .time-picker-modal.e-disabled .e-input-group {
          background: #F3F4F6 !important;
          opacity: 0.6 !important;
        }
        .time-picker-modal.e-disabled .e-input-group .e-input {
          background: transparent !important;
          color: #9CA3AF !important;
          cursor: not-allowed !important;
        }
        .time-picker-modal.e-disabled .e-input-group .e-input::placeholder {
          color: #D1D5DB !important;
        }
        .time-picker-modal .e-time-wrapper {
          display: none !important;
        }
        .time-picker-modal .e-time-icon {
          display: none !important;
        }
        .time-picker-modal .e-input-group:focus-within {
          border-color: #D1D5DB !important;
          box-shadow: none !important;
        }
        .time-picker-modal .e-input-group:hover:not(.e-disabled) {
          border-color: #D1D5DB !important;
        }
        .time-picker-modal .e-input-group .e-input:focus {
          outline: none !important;
          border: none !important;
        }
      `}</style>
      <div className="w-[630px] bg-white max-w-[630px] rounded-lg border-[0.5px] border-[#3C3C434A]">

        <div className="flex items-center px-4 gap-4 relative rounded-t-lg bg-[#F9FAFB] border-b-[0.5px] border-[#3C3C434A]">
          <h2 className={`text-lg font-medium text-[#111827] py-[12px]`}>
            {intl.formatMessage({ id: 'settings.businessHours' })}
          </h2>
        </div>
        <div className="p-4 flex flex-col gap-5">

          <p className={`text-sm text-[#374151]`}>
            {intl.formatMessage({ id: 'settings.businessHoursDescription' })}
          </p>

          {/* Hours List */}
          <div className="bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
            {businessHours.map((item, index) => (
              <div
                key={item.day}
                className={`flex items-center h-[44px] justify-between px-3 py-[10px] ${index < businessHours.length - 1 ? 'border-b border-[#E5E7EB]' : ''
                  }`}
              >
                <span className={`text-sm text-[#374151]`}>
                  {intl.formatMessage({ id: item.dayKey })}
                </span>
                <span className={`text-sm text-[#374151]`}>
                  {formatBusinessHours(item)}
                </span>
              </div>
            ))}
          </div>

          {/* Edit Hours Button */}
          <ButtonComponent
            onClick={handleOpenModal}
            style={{
              backgroundColor: 'white',
              borderRadius: '6px',
              padding: '10px 20px',
              fontSize: '14px',
              width: '100%',
              color: '#374151',
              border: '1px solid #E5E7EB',
              textTransform: 'capitalize',
              boxShadow: '0px 0px 0px 2px #FFFFFF',
            }}
          >
            {intl.formatMessage({ id: 'settings.editHours' })}
          </ButtonComponent>
        </div>

        {/* Business Hours Modal */}
        <Modal
          isOpen={isModalOpen}
          onClose={handleCloseModal}
          title={intl.formatMessage({ id: 'settings.editSchedule' })}
          maxWidth="600px"
          footer={
            <>
              <button
                onClick={handleCloseModal}
                className="px-4 py-2 text-sm font-medium text-gray-600 bg-white border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
              >
                {intl.formatMessage({ id: 'settings.cancel' })}
              </button>
              <button
                onClick={handleSaveBusinessHours}
                className="px-4 py-2 text-sm font-medium text-white bg-black rounded-md hover:bg-gray-900 transition-colors"
              >
                {intl.formatMessage({ id: 'settings.save' })}
              </button>
            </>
          }
        >
          <div className="space-y-6">
            {modalBusinessHours.map((day, index) => (
              <div key={day.day} className="space-y-3">
                {/* Day Row with Toggle */}
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => {
                      const updated = [...modalBusinessHours]
                      updated[index] = {
                        ...updated[index],
                        isOpen: !updated[index].isOpen,
                      }
                      setModalBusinessHours(updated)
                    }}
                    className={`relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors focus:outline-none ${day.isOpen
                      ? 'bg-purple-600'
                      : 'bg-gray-300'
                      }`}
                    role="switch"
                    aria-checked={day.isOpen}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform duration-200 ease-in-out ${day.isOpen ? 'translate-x-6' : 'translate-x-1'
                        }`}
                    />
                  </button>
                  <h4 className="text-sm font-medium text-gray-900">
                    {intl.formatMessage({ id: day.dayKey })}
                  </h4>
                </div>

                {/* Time Inputs - Always visible but disabled when toggle is off */}
                <div className="grid grid-cols-2 gap-3 ml-14">
                  <div className="relative">
                    <TimePickerComponent
                      value={day.startTime}
                      format="HH:mm"
                      step={30}
                      enabled={day.isOpen}
                      placeholder={intl.formatMessage({ id: 'settings.startTime' })}
                      change={(e: any) => {
                        const updated = [...modalBusinessHours]
                        updated[index] = {
                          ...updated[index],
                          startTime: e.value,
                        }
                        setModalBusinessHours(updated)
                      }}
                      cssClass={`time-picker-modal ${day.isOpen ? '' : 'e-disabled'}`}
                    />
                    <FiClock
                      className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none z-20 ${day.isOpen ? 'text-gray-400' : 'text-gray-300'
                        }`}
                      size={16}
                    />
                  </div>
                  <div className="relative">
                    <TimePickerComponent
                      value={day.endTime}
                      format="HH:mm"
                      step={30}
                      enabled={day.isOpen}
                      placeholder={intl.formatMessage({ id: 'settings.endTime' })}
                      change={(e: any) => {
                        const updated = [...modalBusinessHours]
                        updated[index] = {
                          ...updated[index],
                          endTime: e.value,
                        }
                        setModalBusinessHours(updated)
                      }}
                      cssClass={`time-picker-modal ${day.isOpen ? '' : 'e-disabled'}`}
                    />
                    <FiClock
                      className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none z-20 ${day.isOpen ? 'text-gray-400' : 'text-gray-300'
                        }`}
                      size={16}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Modal>
      </div>
    </>
  )
}
