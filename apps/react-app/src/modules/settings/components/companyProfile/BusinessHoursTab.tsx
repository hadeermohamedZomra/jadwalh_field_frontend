import { useEffect, useState } from 'react'
import { useIntl } from 'react-intl'
import { ButtonComponent, SwitchComponent } from '@syncfusion/ej2-react-buttons'
import { TimePickerComponent } from '@syncfusion/ej2-react-calendars'
import { Modal } from '@jadwalh-field/ui'
import { toast } from 'react-toastify'
import type { BusinessHours } from '../../types'
import { useQuery } from '@tanstack/react-query'
import { settingsService } from '@/services/settings-service'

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
  const { data: businessHoursData } = useQuery({
    queryKey: ['business-hours'],
    queryFn: () => settingsService.getBusinessHours(),
  })

  useEffect(() => {
    if (businessHoursData) {
      setModalBusinessHours(businessHoursData)
    }
  }, [businessHoursData])

  const formatBusinessHours = (day: BusinessHours): string => {
    if (!day.day.is_open) {
      return intl.formatMessage({ id: 'settings.closed' })
    }
    if (day.day.start && day.day.end) {
      const start = new Date(day.day.start).toLocaleTimeString(isRTL ? 'ar-EG' : 'en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      })
      const end = new Date(day.day.end).toLocaleTimeString(isRTL ? 'ar-EG' : 'en-US', {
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
      if (day.day.is_open && day.day.start && day.day.end) {
        if (day.day.end <= day.day.start) {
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
      is_open: sourceDay.day.is_open,
      start: sourceDay.day.start ? new Date(sourceDay.day.start) : undefined,
      end: sourceDay.day.end ? new Date(sourceDay.day.end) : undefined,
    }))
    setModalBusinessHours(updated)
  }  

  return (
    <>
      <style>{`
        .custom-modal-dialog .e-input-group {
          background: #F9FAFB !important;
          border: 1px solid #E5E7EB !important;
          border-radius: 8px !important;
          height: 40px !important;
          min-height: 40px !important;
          max-height: 40px !important;
          width: 100% !important;
          min-width: 0 !important;
          max-width: 100% !important;
          padding: 0 !important;
          margin: 0 !important;
          box-sizing: border-box !important;
          box-shadow: none !important;
        }
        .custom-modal-dialog .e-input-group.e-input-focus,
        .custom-modal-dialog .e-input-group:focus,
        .custom-modal-dialog .e-input-group.e-input-focus:focus,
        .custom-modal-dialog .e-input-group.e-input-focus:hover {
          border: 1px solid #E5E7EB !important;
          border-width: 1px !important;
          box-sizing: border-box !important;
          width: 100% !important;
          min-width: 0 !important;
          max-width: 100% !important;
          box-shadow: none !important;
          outline: none !important;
          padding: 0 !important;
          margin: 0 !important;
        }
        .custom-modal-dialog .e-input-group .e-input {
          background: transparent !important;
          border: none !important;
          border-radius: 8px !important;
          height: 40px !important;
          min-height: 40px !important;
          max-height: 40px !important;
          padding-left: 12px !important;
          padding-right: 12px !important;
          color: #111827 !important;
          font-size: 14px !important;
          line-height: 40px !important;
          box-sizing: border-box !important;
          width: 100% !important;
          min-width: 0 !important;
          max-width: 100% !important;
          margin: 0 !important;
        }
        .custom-modal-dialog .e-input-group .e-input:focus,
        .custom-modal-dialog .e-input-group.e-input-focus .e-input,
        .custom-modal-dialog .e-input-group.e-input-focus .e-input:focus {
          outline: none !important;
          border: none !important;
          border-width: 0 !important;
          box-sizing: border-box !important;
          width: 100% !important;
          min-width: 0 !important;
          max-width: 100% !important;
          box-shadow: none !important;
          padding-left: 12px !important;
          padding-right: 12px !important;
          margin: 0 !important;
        }
        .custom-modal-dialog .e-input-group .e-input::placeholder {
          color: #9CA3AF !important;
          opacity: 1 !important;
        }
        .custom-modal-dialog .e-disabled .e-input-group {
          background: #F3F4F6 !important;
          opacity: 0.6 !important;
        }
        .time-picker-modal.e-disabled.e-input-group .e-input {
          background: transparent !important;
          color: #9CA3AF !important;
          cursor: not-allowed !important;
        }
        .time-picker-modal.e-disabled.e-input-group .e-input::placeholder {
          color: #D1D5DB !important;
        }
        .custom-modal-dialog .e-input-group .e-input-in-wrap {
          width: 100% !important;
          min-width: 0 !important;
          max-width: 100% !important;
          box-sizing: border-box !important;
          flex: 1 1 0% !important;
        }
        .custom-modal-dialog .e-input-group.e-input-focus .e-input-in-wrap {
          width: 100% !important;
          min-width: 0 !important;
          max-width: 100% !important;
          box-sizing: border-box !important;
          flex: 1 1 0% !important;
        }
        .custom-modal-dialog .relative {
          width: 100% !important;
          min-width: 0 !important;
          max-width: 100% !important;
          box-sizing: border-box !important;
        }
        .save-button {
          background-color: #000 !important;
          color: #fff !important;
          border-radius: 6px !important;
          padding: 0 12px !important;
          font-size: 14px !important;
          height: 30px !important;
          text-transform: capitalize !important;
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
                key={item.day.toString()}
                className={`flex items-center h-[44px] justify-between px-3 py-[10px] ${index < businessHours.length - 1 ? 'border-b border-[#E5E7EB]' : ''
                  }`}
              >
                <span className={`text-sm text-[#374151] w-1/2`}>
                  {intl.formatMessage({ id: item.day.toString() })}
                </span>
                <span className={`text-sm text-[#374151] justify-center !text-center w-1/2`}>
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
        {
          isModalOpen && (
            <Modal
              isOpen={isModalOpen}
              onClose={() => handleCloseModal()}
              title={intl.formatMessage({ id: 'settings.editSchedule' })}
              maxWidth="600px"
              buttons={[

                {
                  click: () => {
                    handleCloseModal();
                  },
                  buttonModel: {
                    content: intl.formatMessage({ id: 'settings.cancel' }),
                  },
                },
                {
                  click: () => {
                    handleSaveBusinessHours();
                  },
                  buttonModel: {
                    isPrimary: true,
                    content: intl.formatMessage({ id: 'settings.save' }),
                    cssClass: "save-button"
                  },
                },
              ]}
            >
              <div className="flex flex-col gap-4">
                {modalBusinessHours.map((day, index) => (
                  <div key={day.day.toString()} className="flex items-center gap-4">
                    {/* Day Row with Toggle */}
                    <div className="flex items-center gap-4">
                      <SwitchComponent id="checked" onChange={(e: any) => {
                        const updated = [...modalBusinessHours]
                        updated[index] = {
                          ...updated[index],
                          day: {
                            ...updated[index].day,
                            is_open: e.target.checked ? 1 : 0,
                          }
                        }
                        setModalBusinessHours(updated)
                      }} checked={day.day.is_open === 1}></SwitchComponent>
                      <label htmlFor="checked" className="text-sm text-[#374151] w-[50px]"> {intl.formatMessage({ id: day.day.toString() })} </label>
                    </div>
                    <div className="relative flex-1 min-w-0">
                      <TimePickerComponent
                        value={new Date(day.day.start)}
                        format="HH:mm"
                        step={30}
                        enabled={day.day.is_open === 1}
                        placeholder={intl.formatMessage({ id: 'settings.startTime' })}
                        change={(e: any) => {
                          const updated = [...modalBusinessHours]
                          updated[index] = {
                            ...updated[index],
                            day: {
                              ...updated[index].day,
                              start: e.value,
                            }
                          }
                          setModalBusinessHours(updated)
                        }}
                        cssClass={`time-picker-modal ${day.day.is_open === 1 ? '' : 'e-disabled'}`}
                      />
                      {/* <FiClock
                        className={`absolute ${isRTL ? 'left-3' : 'right-3'} top-1/2 -translate-y-1/2 pointer-events-none z-20 ${day.isOpen ? 'text-gray-400' : 'text-gray-300'
                          }`}
                        size={16}
                      /> */}
                    </div>
                    <div className="relative flex-1 min-w-0">
                      <TimePickerComponent
                        value={new Date(day.day.end)}
                        format="HH:mm"
                        step={30}
                        enabled={day.day.is_open === 1}
                        placeholder={intl.formatMessage({ id: 'settings.endTime' })}
                        change={(e: any) => {
                          const updated = [...modalBusinessHours]
                          updated[index] = {
                            ...updated[index],
                            day: {
                              ...updated[index].day,
                              end: e.value,
                            }
                          }
                          setModalBusinessHours(updated)
                        }}
                        cssClass={`time-picker-modal ${day.day.is_open === 1 ? '' : 'e-disabled'}`}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </Modal>
          )}
      </div>
    </>
  )
}
