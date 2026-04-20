import { DialogComponent } from '@syncfusion/ej2-react-popups'
import type { ReactNode } from 'react'

export interface ModalProps {
  /** Whether the modal is open */
  isOpen: boolean
  /** Callback when modal should close */
  onClose: () => void
  /** Modal title */
  title?: string
  /** Modal content */
  children: ReactNode
  /** Footer content (buttons, etc.) */
  footer?: ReactNode
  /** Maximum width of the modal */
  maxWidth?: string
  /** Whether to close modal when clicking backdrop */
  closeOnBackdropClick?: boolean
  /** Custom className for the modal container */
  className?: string
  /** Custom className for the content area */
  contentClassName?: string
}

/**
 * Reusable Modal component using Syncfusion DialogComponent
 * Located in shared components folder for easy reuse across the app
 * 
 * @example
 * ```tsx
 * <Modal
 *   isOpen={isOpen}
 *   onClose={() => setIsOpen(false)}
 *   title="Edit Schedule"
 *   footer={
 *     <>
 *       <button onClick={onClose}>Cancel</button>
 *       <button onClick={onSave}>Save</button>
 *     </>
 *   }
 * >
 *   <p>Modal content here</p>
 * </Modal>
 * ```
 */
export function Modal({
  isOpen,
  onClose,
  title,
  children,
  footer,
  maxWidth = '600px',
  closeOnBackdropClick = true,
  className = '',
  contentClassName = '',
}: ModalProps) {
  // Filter out empty className values to prevent DOMTokenList errors
  const cssClass = ['custom-modal-dialog', className]
    .filter(Boolean)
    .join(' ')
    .trim()

  return (
    <>
      <style>{`
        .e-dialog.custom-modal-dialog {
          border-radius: 8px !important;
          box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04) !important;
        }
        .e-dialog.custom-modal-dialog .e-dlg-header {
          padding: 16px !important;
          border-bottom: 1px solid #E5E7EB !important;
        }
        .e-dialog.custom-modal-dialog .e-dlg-header-content {
          font-size: var(--font-size-modal-title, 18px) !important;
          font-weight: 600 !important;
          line-height: var(--line-height-modal-title, 28px) !important;
          color: var(--color-text-primary) !important;
        }
        .e-dialog.custom-modal-dialog .e-icon-dlg-close {
          color: #9CA3AF !important;
          font-size: 16px !important;
          width: 16px !important;
          height: 16px !important;
        }
        .e-dialog.custom-modal-dialog .e-icon-dlg-close:hover {
          color: var(--color-text-secondary) !important;
        }
        .e-dialog.custom-modal-dialog .e-dlg-content {
          padding: 16px !important;
          max-height: 70vh !important;
          overflow-y: auto !important;
        }
        .e-dialog.custom-modal-dialog .e-dlg-footer-content {
          padding: 16px !important;
          border-top: 1px solid #E5E7EB !important;
          display: flex !important;
          justify-content: flex-end !important;
          gap: 12px !important;
        }
        .e-dlg-container .e-overlay {
          background-color: rgba(0, 0, 0, 0.5) !important;
        }
      `}</style>
      <DialogComponent
        visible={isOpen}
        width={maxWidth}
        header={title}
        showCloseIcon={true}
        closeOnEscape={true}
        isModal={true}
        allowDragging={false}
        close={onClose}
        cssClass={cssClass}
        target="body"
        animationSettings={{ effect: 'Fade' }}
        buttons={footer ? [] : undefined}
      >
        <div className={contentClassName || undefined}>
          {children}
          {footer && (
            <div className="flex items-center justify-end gap-3 mt-6 pt-4 border-t border-gray-200">
              {footer}
            </div>
          )}
        </div>
      </DialogComponent>
    </>
  )
}
