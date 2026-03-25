import { useEffect, useState } from 'react'
import { useIntl } from 'react-intl'
import { toast } from 'react-toastify'
import { SwitchComponent } from '@syncfusion/ej2-react-buttons'
import { Modal } from '@jadwalh-field/ui'
import type { CommunicationSettings } from '../../../types'

interface CommunicationSettingsPopupProps {
  isOpen: boolean
  value: CommunicationSettings
  onSave: (value: CommunicationSettings) => void
  onClose: () => void
}

export function CommunicationSettingsPopup({
  isOpen,
  value,
  onSave,
  onClose,
}: CommunicationSettingsPopupProps) {
  const { formatMessage } = useIntl()
  const [localSettings, setLocalSettings] = useState<CommunicationSettings>(value)

  useEffect(() => {
    if (isOpen) setLocalSettings(value)
  }, [isOpen, value])

  const toggleSetting = (key: keyof CommunicationSettings) => {
    setLocalSettings((prev) => ({
      ...prev,
      [key]: !prev[key],
    }))
  }

  if (!isOpen) return null

  const handleSave = () => {
    if (!navigator.onLine) {
      toast.error(formatMessage({ id: 'addClient.communicationSettingsOffline' }))
      return
    }
    onSave(localSettings)
    toast.success(formatMessage({ id: 'addClient.communicationSettingsSaved' }))
    onClose()
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={formatMessage({ id: 'addClient.communicationSettingsTitle' })}
      maxWidth="560px"
      closeButtonLabel={formatMessage({ id: 'addClient.modalClose' })}
      buttons={[
        {
          click: onClose,
          buttonModel: {
            content: formatMessage({ id: 'settings.cancel' }),
          },
        },
        {
          click: handleSave,
          buttonModel: {
            isPrimary: true,
            content: formatMessage({ id: 'settings.save' }),
          },
        },
      ]}
    >
      <div className="flex flex-col gap-4">
        <p className="text-sm text-[#6B7280]">
          {formatMessage({ id: 'addClient.communicationSettingsDescription' })}
        </p>

        <div className="border border-[#E5E7EB] rounded-lg p-3 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-medium text-[#111827]">
              {formatMessage({ id: 'addClient.quotesAndInvoices' })}
            </h4>
            <button
              type="button"
              className="text-xs underline text-[#111827] cursor-pointer hover:opacity-80"
              onClick={() => {}}
              aria-label={formatMessage({ id: 'addClient.configure' })}
            >
              {formatMessage({ id: 'addClient.configure' })}
            </button>
          </div>

          <div className="flex min-h-11 items-center justify-between gap-3 touch-manipulation">
            <span className="text-sm text-[#374151]">
              {formatMessage({ id: 'addClient.outstandingQuoteFollowups' })}
            </span>
            <span className="inline-flex shrink-0 items-center">
              <SwitchComponent
                checked={localSettings.outstanding_quote_follow_ups}
                change={() => toggleSetting('outstanding_quote_follow_ups')}
              />
            </span>
          </div>

          <div className="flex min-h-11 items-center justify-between gap-3 touch-manipulation">
            <span className="text-sm text-[#374151]">
              {formatMessage({ id: 'addClient.overdueInvoiceFollowups' })}
            </span>
            <span className="inline-flex shrink-0 items-center">
              <SwitchComponent
                checked={localSettings.overdue_invoice_follow_ups}
                change={() => toggleSetting('overdue_invoice_follow_ups')}
              />
            </span>
          </div>
        </div>

        <div className="border border-[#E5E7EB] rounded-lg p-3 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-medium text-[#111827]">
              {formatMessage({ id: 'addClient.jobsAndVisits' })}
            </h4>
            <button
              type="button"
              className="text-xs underline text-[#111827] cursor-pointer hover:opacity-80"
              onClick={() => {}}
              aria-label={formatMessage({ id: 'addClient.configure' })}
            >
              {formatMessage({ id: 'addClient.configure' })}
            </button>
          </div>

          <div className="flex min-h-11 items-center justify-between gap-3 touch-manipulation">
            <span className="text-sm text-[#374151]">
              {formatMessage({ id: 'addClient.upcomingAssessmentOrVisitReminders' })}
            </span>
            <span className="inline-flex shrink-0 items-center">
              <SwitchComponent
                checked={localSettings.upcoming_assessment_or_visit_reminders}
                change={() => toggleSetting('upcoming_assessment_or_visit_reminders')}
              />
            </span>
          </div>

          <div className="flex min-h-11 items-center justify-between gap-3 touch-manipulation">
            <span className="text-sm text-[#374151]">
              {formatMessage({ id: 'addClient.jobClosureFollowups' })}
            </span>
            <span className="inline-flex shrink-0 items-center">
              <SwitchComponent
                checked={localSettings.job_closure_follow_ups}
                change={() => toggleSetting('job_closure_follow_ups')}
              />
            </span>
          </div>
        </div>
      </div>
    </Modal>
  )
}
