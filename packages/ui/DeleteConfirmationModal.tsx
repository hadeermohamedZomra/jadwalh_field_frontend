import { Modal } from './Modal'
import type { ReactNode } from 'react'

export interface DeleteConfirmationModalProps {
  /** Whether the modal is open */
  isOpen: boolean
  /** Modal title (e.g. formatted i18n string) */
  title: string
  /** Modal message body (e.g. formatted i18n string) */
  message?: string
  /** Callback when user confirms delete */
  onConfirm: () => void
  /** Callback when user cancels or closes */
  onClose: () => void
  /** Label for the cancel button */
  cancelLabel?: string
  /** Label for the confirm/delete button */
  confirmLabel?: string
  /** Optional max width (default 400px) */
  maxWidth?: string
  /** Custom className for the modal container */
  className?: string
  children?: ReactNode
  /** When true, the primary (confirm) button is disabled (e.g. while loading) */
  confirmDisabled?: boolean
}

const DEFAULT_CONFIRM_LABEL = 'Yes'
const DEFAULT_CANCEL_LABEL = 'Cancel'

/**
 * Reusable delete confirmation modal with destructive primary action.
 * Use for confirming deletion of contacts, addresses, or other entities.
 * Pass i18n-formatted strings for title, message, and button labels.
 */
export function DeleteConfirmationModal({
  isOpen,
  title,
  message,
  onConfirm,
  onClose,
  cancelLabel = DEFAULT_CANCEL_LABEL,
  confirmLabel = DEFAULT_CONFIRM_LABEL,
  maxWidth = '400px',
  className,
  children,
  confirmDisabled = false,
}: DeleteConfirmationModalProps) {
  if (!isOpen) return null

  return (
    <>
      <style>{`
        .delete-confirmation-modal-confirm-btn {
          background-color: #ef4444 !important;
          color: #fff !important;
          border-radius: 6px !important;
          font-size: 14px !important;
          height: 30px !important;
          text-transform: capitalize !important;
        }
      `}</style>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={title}
        maxWidth={maxWidth}
        className={className}
        buttons={[
          ...(cancelLabel ? [{
            click: onClose,
            buttonModel: {
              content: cancelLabel,
            },
          }] : []),
          ...(confirmLabel ? [{
            click: onConfirm,
            buttonModel: {
              isPrimary: true,
              content: confirmLabel,
              cssClass: 'delete-confirmation-modal-confirm-btn',
              disabled: confirmDisabled,
            },
          }] : []),
        ]}
      >

        {message ? <p className="text-sm text-label break-words">{message}</p> : children}
      </Modal>
    </>
  )
}
