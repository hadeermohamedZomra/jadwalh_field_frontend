import { useIntl } from 'react-intl'
import { Modal } from '@jadwalh-field/ui'

interface DeleteConfirmationPopupProps {
  isOpen: boolean
  titleKey: string
  messageKey: string
  onConfirm: () => void
  onClose: () => void
}

export function DeleteConfirmationPopup({
  isOpen,
  titleKey,
  messageKey,
  onConfirm,
  onClose,
}: DeleteConfirmationPopupProps) {
  const { formatMessage } = useIntl()

  if (!isOpen) return null

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={formatMessage({ id: titleKey })}
      maxWidth="400px"
      buttons={[
        {
          click: onClose,
          buttonModel: {
            content: formatMessage({ id: 'settings.cancel' }),
          },
        },
        {
          click: onConfirm,
          buttonModel: {
            isPrimary: true,
            content: formatMessage({ id: 'addClient.yes' }),
            cssClass: 'delete-confirm-button',
          },
        },
      ]}
    >
      <p className="text-sm text-[#374151]">
        {formatMessage({ id: messageKey })}
      </p>
    </Modal>
  )
}
