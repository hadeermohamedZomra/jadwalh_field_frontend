'use client'

import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'
import { Modal } from '@jadwalh-field/ui'
import { useRequestQuoteChanges } from '@/app/services'
import { buildRequestChangesFormData } from './build-request-changes-form-data'

const MAX_LENGTH = 1000

const cancelBtnClass =
  'cursor-pointer rounded-[8px] border border-[#D1D5DB] bg-white px-3 py-[6px] text-[13px] font-semibold text-[#111827] hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60'
const submitBtnClass =
  'cursor-pointer rounded-[8px] border-none bg-black px-3 py-[6px] text-[13px] font-semibold text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50'
const textareaClass =
  'min-h-[120px] w-full resize-y rounded-[8px] border border-[#D1D5DB] px-3 py-2 text-[13px] text-[#111827] outline-none focus:border-black'
const textareaErrorClass =
  'min-h-[120px] w-full resize-y rounded-[8px] border border-red-500 px-3 py-2 text-[13px] text-[#111827] outline-none focus:border-red-500'
const errorTextClass = 'mt-1 text-[12px] text-red-600'
const counterClass = 'mt-1 text-end text-[11px] text-[#9CA3AF]'

export interface RequestChangesModalProps {
  isOpen: boolean
  onClose: () => void
  quoteUuid: string
  onSuccess: () => void
}

export function RequestChangesModal({
  isOpen,
  onClose,
  quoteUuid,
  onSuccess,
}: RequestChangesModalProps) {
  const { t } = useTranslation()
  const requestMutation = useRequestQuoteChanges()
  const [requestDetails, setRequestDetails] = useState('')
  const [error, setError] = useState<string | null>(null)

  const resetState = useCallback(() => {
    setRequestDetails('')
    setError(null)
  }, [])

  useEffect(() => {
    if (!isOpen) resetState()
  }, [isOpen, resetState])

  const handleClose = useCallback(() => {
    if (requestMutation.isPending) return
    onClose()
  }, [onClose, requestMutation.isPending])

  const handleSubmit = useCallback(() => {
    const trimmed = requestDetails.trim()
    if (!trimmed) {
      setError(t('quotes.requestChanges.required'))
      return
    }

    const formData = buildRequestChangesFormData(trimmed)
    requestMutation.mutate(
      { uuid: quoteUuid, formData },
      {
        onSuccess: () => {
          onSuccess()
          onClose()
        },
        onError: () => {
          toast.error(t('quotes.requestChanges.error'))
        },
      },
    )
  }, [onClose, onSuccess, quoteUuid, requestDetails, requestMutation, t])

  const footer = (
    <div className="flex w-full items-center justify-end gap-2">
      <button
        type="button"
        onClick={handleClose}
        disabled={requestMutation.isPending}
        className={cancelBtnClass}
      >
        {t('quotes.requestChanges.cancel')}
      </button>
      <button
        type="button"
        onClick={handleSubmit}
        disabled={requestMutation.isPending}
        className={submitBtnClass}
      >
        {requestMutation.isPending
          ? t('quotes.requestChanges.sending')
          : t('quotes.requestChanges.sendRequest')}
      </button>
    </div>
  )

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={t('quotes.requestChanges.modalTitle')}
      maxWidth="400px"
      closeButtonLabel={t('quotes.requestChanges.cancel')}
      footer={footer}
      className="request-changes-modal modal-no-focus-scroll"
      contentClassName="request-changes-modal-content"
    >
      <style>{`
        .e-dialog.custom-modal-dialog.request-changes-modal {
          border: 1px solid #E5E7EB !important;
          box-shadow: 0 1px 2px #1018280d !important;
        }
        .e-dialog.custom-modal-dialog.request-changes-modal .e-dlg-header-content {
          background-color: #F9FAFB !important;
          padding: 10px 12px !important;
          font-size: 14px !important;
          font-weight: 700 !important;
          line-height: 1.25 !important;
          color: #111827 !important;
          border-bottom: 1px solid #E5E7EB !important;
        }
        .e-dialog.custom-modal-dialog.request-changes-modal .e-dlg-content {
          padding: 12px !important;
        }
        .e-dialog.custom-modal-dialog.request-changes-modal .modal-scroll-footer {
          padding: 10px 12px !important;
          border-top: 1px solid #E5E7EB !important;
        }
      `}</style>
      <div>
        <textarea
          value={requestDetails}
          onChange={(e) => {
            setRequestDetails(e.target.value)
            if (error) setError(null)
          }}
          placeholder={t('quotes.requestChanges.placeholder')}
          maxLength={MAX_LENGTH}
          disabled={requestMutation.isPending}
          className={error ? textareaErrorClass : textareaClass}
          aria-invalid={!!error}
          aria-describedby={error ? 'request-changes-error' : undefined}
        />
        {error ? (
          <p id="request-changes-error" className={errorTextClass}>
            {error}
          </p>
        ) : null}
        <p className={counterClass}>
          {requestDetails.length}/{MAX_LENGTH}
        </p>
      </div>
    </Modal>
  )
}
