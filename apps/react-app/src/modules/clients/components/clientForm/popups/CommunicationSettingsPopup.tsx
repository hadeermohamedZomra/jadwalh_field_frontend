import { useEffect, useState } from 'react'
import { useIntl } from 'react-intl'
import { toast } from 'react-toastify'
import { SwitchComponent } from '@syncfusion/ej2-react-buttons'
import { Modal, SyncfusionButton } from '@jadwalh-field/ui'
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
  const { formatMessage, locale } = useIntl()
  const [localSettings, setLocalSettings] = useState<CommunicationSettings>(value)

  useEffect(() => {
    if (isOpen) setLocalSettings(value)
  }, [isOpen, value])

  const updateSetting = (key: keyof CommunicationSettings, checked: boolean) => {
    setLocalSettings((prev) => ({
      ...prev,
      [key]: checked,
    }))
  }

  if (!isOpen) return null

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={formatMessage({ id: 'addClient.communicationSettingsTitle' })}
      maxWidth="560px"
      closeButtonLabel={formatMessage({ id: 'addClient.modalClose' })}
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

          <label className="flex items-center justify-between gap-3">
            <span className="text-sm text-[#374151]">
              {formatMessage({ id: 'addClient.outstandingQuoteFollowups' })}
            </span>
            <SwitchComponent
              checked={localSettings.outstanding_quote_followups}
              change={(e: any) =>
                updateSetting(
                  'outstanding_quote_followups',
                  !!(e?.target?.checked ?? e?.checked),
                )
              }
            />
          </label>

          <label className="flex items-center justify-between gap-3">
            <span className="text-sm text-[#374151]">
              {formatMessage({ id: 'addClient.overdueInvoiceFollowups' })}
            </span>
            <SwitchComponent
              checked={localSettings.overdue_invoice_followups}
              change={(e: any) =>
                updateSetting(
                  'overdue_invoice_followups',
                  !!(e?.target?.checked ?? e?.checked),
                )
              }
            />
          </label>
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

          <label className="flex items-center justify-between gap-3">
            <span className="text-sm text-[#374151]">
              {formatMessage({ id: 'addClient.upcomingAssessmentOrVisitReminders' })}
            </span>
            <SwitchComponent
              checked={localSettings.upcoming_visit_reminders}
              change={(e: any) =>
                updateSetting(
                  'upcoming_visit_reminders',
                  !!(e?.target?.checked ?? e?.checked),
                )
              }
            />
          </label>

          <label className="flex items-center justify-between gap-3">
            <span className="text-sm text-[#374151]">
              {formatMessage({ id: 'addClient.jobClosureFollowups' })}
            </span>
            <SwitchComponent
              checked={localSettings.job_closure_followups}
              change={(e: any) =>
                updateSetting(
                  'job_closure_followups',
                  !!(e?.target?.checked ?? e?.checked),
                )
              }
            />
          </label>
        </div>
      </div>

      <div
        className="flex justify-end gap-3 mt-6 pt-4 border-t border-[#E5E7EB]"
        dir={locale === 'ar' ? 'rtl' : 'ltr'}
      >
        <SyncfusionButton variant="outline" type="button" onClick={onClose}>
          {formatMessage({ id: 'settings.cancel' })}
        </SyncfusionButton>
        <SyncfusionButton
          variant="primary"
          type="button"
          onClick={() => {
            if (!navigator.onLine) {
              toast.error(formatMessage({ id: 'addClient.communicationSettingsOffline' }))
              return
            }
            onSave(localSettings)
            toast.success(formatMessage({ id: 'addClient.communicationSettingsSaved' }))
            onClose()
          }}
        >
          {formatMessage({ id: 'settings.save' })}
        </SyncfusionButton>
      </div>
    </Modal>
  )
}
