'use client'

import { useTranslation } from 'react-i18next'
import { Modal } from '@jadwalh-field/ui'

const viewQuotesBtnClass =
  'w-full cursor-pointer rounded-[8px] border-none bg-black px-3 py-2.5 text-[13px] font-semibold text-white hover:opacity-90 sm:w-auto'

export interface RequestChangesSuccessModalProps {
  isOpen: boolean
  onClose: () => void
  onViewAllQuotes: () => void
}

export function RequestChangesSuccessModal({
  isOpen,
  onClose,
  onViewAllQuotes,
}: RequestChangesSuccessModalProps) {
  const { t } = useTranslation()

  const footer = (
    <div className="flex w-full items-center justify-end">
      <button
        type="button"
        onClick={onViewAllQuotes}
        className={viewQuotesBtnClass}
      >
        {t('quotes.requestChanges.viewAllQuotes')}
      </button>
    </div>
  )

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t('quotes.requestChanges.bannerTitle')}
      maxWidth="400px"
      closeButtonLabel={t('quotes.requestChanges.cancel')}
      footer={footer}
      className="request-changes-success-modal modal-no-focus-scroll"
      contentClassName="request-changes-success-modal-content"
    >
      <style>{`
        .e-dialog.custom-modal-dialog.request-changes-success-modal {
          border: 1px solid #E5E7EB !important;
          box-shadow: 0 1px 2px #1018280d !important;
        }
        .e-dialog.custom-modal-dialog.request-changes-success-modal .e-dlg-header-content {
          background-color: #F9FAFB !important;
          padding: 10px 12px !important;
          font-size: 14px !important;
          font-weight: 700 !important;
          line-height: 1.25 !important;
          color: #111827 !important;
          border-bottom: 1px solid #E5E7EB !important;
        }
        .e-dialog.custom-modal-dialog.request-changes-success-modal .e-dlg-content {
          padding: 12px !important;
        }
        .e-dialog.custom-modal-dialog.request-changes-success-modal .modal-scroll-footer {
          border-top: none !important;
          padding: 4px 12px 12px !important;
          margin-top: 0 !important;
        }
        .e-dialog.custom-modal-dialog.request-changes-success-modal .request-changes-success-modal-content > div:first-child {
          padding: 0 !important;
        }
      `}</style>
      <p className="m-0 text-[13px] leading-relaxed text-[#374151]">
        {t('quotes.requestChanges.bannerMessage')}
      </p>
    </Modal>
  )
}
