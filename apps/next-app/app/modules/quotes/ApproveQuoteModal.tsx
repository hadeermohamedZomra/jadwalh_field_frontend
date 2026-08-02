'use client'

import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'
import { Modal } from '@jadwalh-field/ui'
import { SignatureComponent } from '@syncfusion/ej2-react-inputs'
import { useApproveQuote } from '@/app/services'
import { buildApproveQuoteFormData } from './build-approve-quote-form-data'
import {
  base64ToPngFile,
  drawTypedNameOnSignature,
  isSignatureEmpty,
  signatureComponentToPngFile,
  typedNameToPngFile,
} from './signature-utils'
import type { ComputedFinancials, QuoteDetail } from './types'

type SignatureTab = 'draw' | 'type'

const PRIMARY = '#000000'

/** Matches react-app `SignaturePreview` layout; primary actions use black. */
const tabActiveClass =
  'cursor-pointer rounded-[4px] bg-black px-[10px] py-1 text-[12px] font-semibold text-white border-none'
const tabInactiveClass =
  'cursor-pointer rounded-[4px] bg-[#F3F4F6] px-[10px] py-1 text-[12px] font-semibold text-[#6B7280] border-none'
const cancelBtnClass =
  'cursor-pointer rounded-[8px] border border-[#D1D5DB] bg-white px-3 py-[6px] text-[13px] font-semibold text-[#111827] hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60'
const approveBtnClass =
  'cursor-pointer rounded-[8px] border-none bg-black px-3 py-[6px] text-[13px] font-semibold text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50'
const padShellClass =
  'relative h-[84px] w-full overflow-hidden rounded-[8px] border border-[#D1D5DB] bg-white'
const clearBtnClass =
  'absolute end-2 top-[6px] z-10 cursor-pointer rounded-[4px] border border-[#D1D5DB] bg-white px-[6px] py-[1px] text-[11px] text-[#6B7280] hover:bg-gray-50'
const dashedLineClass =
  'pointer-events-none absolute inset-x-3 bottom-[22px] border-t border-dashed border-[#D1D5DB]'
const padHintClass =
  'pointer-events-none absolute bottom-[6px] left-1/2 z-[1] -translate-x-1/2 whitespace-nowrap text-center text-[11px] text-[#9CA3AF]'
const disclaimerClass = 'text-[11px] italic leading-[1.5] text-[#6B7280]'
const textInputClass =
  'h-10 w-full rounded-[8px] border border-[#D1D5DB] px-3 text-[13px] text-[#111827] outline-none focus:border-black'

function refreshSignaturePad(signature: SignatureComponent | null | undefined) {
  signature?.refresh()
}

/** Syncfusion defaults canvas to 300×150; refresh once the modal pad has real layout. */
function useSignaturePadLayout(
  signatureRef: RefObject<SignatureComponent | null>,
  containerRef: RefObject<HTMLDivElement | null>,
  enabled: boolean,
) {
  useEffect(() => {
    if (!enabled) return

    const refresh = () => refreshSignaturePad(signatureRef.current)
    const timers = [0, 50, 150, 300].map((ms) => window.setTimeout(refresh, ms))

    const container = containerRef.current
    const observer =
      container && typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => refresh())
        : null
    if (container) observer?.observe(container)

    return () => {
      timers.forEach(clearTimeout)
      observer?.disconnect()
    }
  }, [containerRef, enabled, signatureRef])
}

export interface ApproveQuoteModalProps {
  isOpen: boolean
  onClose: () => void
  quote: QuoteDetail
  quoteUuid: string
  selectedLineIds: Set<string>
  computedFinancials: ComputedFinancials
  requireSignature: boolean
}

function SignaturePadShell({
  containerRef,
  showClear,
  showHint,
  hint,
  onClear,
  clearLabel,
  children,
}: {
  containerRef: RefObject<HTMLDivElement | null>
  showClear?: boolean
  showHint?: boolean
  hint?: string
  onClear?: () => void
  clearLabel?: string
  children: ReactNode
}) {
  return (
    <div ref={containerRef} className={padShellClass}>
      <div className="quote-approve-signature-pad absolute inset-0 z-0">{children}</div>
      {showClear && onClear ? (
        <button type="button" onClick={onClear} className={clearBtnClass}>
          {clearLabel}
        </button>
      ) : null}
      <div className={dashedLineClass} />
      {showHint && hint ? (
        <span className={padHintClass}>{hint}</span>
      ) : null}
    </div>
  )
}

export function ApproveQuoteModal({
  isOpen,
  onClose,
  quote,
  quoteUuid,
  selectedLineIds,
  computedFinancials,
  requireSignature,
}: ApproveQuoteModalProps) {
  const { t } = useTranslation()
  const approveMutation = useApproveQuote()
  const signatureRef = useRef<SignatureComponent>(null)
  const typedPreviewRef = useRef<SignatureComponent>(null)
  const drawPadContainerRef = useRef<HTMLDivElement>(null)
  const typedPadContainerRef = useRef<HTMLDivElement>(null)

  const [activeTab, setActiveTab] = useState<SignatureTab>('draw')
  const [typedName, setTypedName] = useState('')
  const [hasDrawnSignature, setHasDrawnSignature] = useState(false)

  const drawPadActive = isOpen && requireSignature && activeTab === 'draw'
  const typedPadActive = isOpen && requireSignature && activeTab === 'type'

  useSignaturePadLayout(signatureRef, drawPadContainerRef, drawPadActive)
  useSignaturePadLayout(typedPreviewRef, typedPadContainerRef, typedPadActive)

  const handleSignatureCreated = useCallback(() => {
    window.setTimeout(() => refreshSignaturePad(signatureRef.current), 0)
  }, [])

  const handleTypedPreviewCreated = useCallback(() => {
    window.setTimeout(() => {
      refreshSignaturePad(typedPreviewRef.current)
      const trimmed = typedName.trim()
      if (trimmed && typedPreviewRef.current) {
        drawTypedNameOnSignature(typedPreviewRef.current, trimmed)
      }
    }, 0)
  }, [typedName])

  const resetState = useCallback(() => {
    setActiveTab('draw')
    setTypedName('')
    setHasDrawnSignature(false)
    signatureRef.current?.clear()
    typedPreviewRef.current?.clear()
  }, [])

  useEffect(() => {
    if (!isOpen) {
      resetState()
    }
  }, [isOpen, resetState])

  const handleClose = useCallback(() => {
    if (approveMutation.isPending) return
    onClose()
  }, [approveMutation.isPending, onClose])

  const handleClear = useCallback(() => {
    signatureRef.current?.clear()
    setHasDrawnSignature(false)
  }, [])

  const handleSignatureChange = useCallback(() => {
    setHasDrawnSignature(!isSignatureEmpty(signatureRef.current))
  }, [])

  const resolveSignatureFile = useCallback(async (): Promise<File | null> => {
    if (!requireSignature) return null

    if (activeTab === 'draw') {
      const signature = signatureRef.current
      if (!signature || isSignatureEmpty(signature)) {
        return null
      }
      const base64 = signature.getSignature('Png')
      if (!base64) return null
      return base64ToPngFile(base64)
    }

    const trimmed = typedName.trim()
    if (!trimmed) return null

    const preview = typedPreviewRef.current
    if (preview) {
      drawTypedNameOnSignature(preview, trimmed)
      if (!isSignatureEmpty(preview)) {
        return signatureComponentToPngFile(preview)
      }
    }

    return typedNameToPngFile(trimmed)
  }, [activeTab, requireSignature, typedName])

  useEffect(() => {
    if (!isOpen) return
    if (!requireSignature) return
    if (activeTab !== 'type') return
    const preview = typedPreviewRef.current
    if (!preview) return
    const trimmed = typedName.trim()
    if (!trimmed) {
      preview.clear()
      return
    }
    drawTypedNameOnSignature(preview, trimmed)
  }, [activeTab, isOpen, requireSignature, typedName])

  const isApproveDisabled = useCallback(() => {
    if (approveMutation.isPending) return true
    if (!requireSignature) return false
    if (activeTab === 'draw') return !hasDrawnSignature
    return !typedName.trim()
  }, [
    activeTab,
    approveMutation.isPending,
    hasDrawnSignature,
    requireSignature,
    typedName,
  ])

  const handleApprove = useCallback(async () => {
    if (requireSignature) {
      if (activeTab === 'draw' && !hasDrawnSignature) {
        toast.error(t('quotes.approve.signatureRequired'))
        return
      }
      if (activeTab === 'type' && !typedName.trim()) {
        toast.error(t('quotes.approve.signatureRequired'))
        return
      }
    }

    let signatureFile: File | null = null
    try {
      signatureFile = await resolveSignatureFile()
    } catch {
      toast.error(t('quotes.approve.error'))
      return
    }

    if (requireSignature && !signatureFile) {
      toast.error(t('quotes.approve.signatureRequired'))
      return
    }

    const formData = buildApproveQuoteFormData({
      quote,
      selectedLineIds,
      computedFinancials,
      signatureFile,
    })

    approveMutation.mutate(
      { uuid: quoteUuid, formData },
      {
        onSuccess: () => {
          toast.success(t('quotes.approve.success'))
          onClose()
        },
        onError: () => {
          toast.error(t('quotes.approve.error'))
        },
      },
    )
  }, [
    activeTab,
    approveMutation,
    computedFinancials,
    hasDrawnSignature,
    onClose,
    quote,
    quoteUuid,
    requireSignature,
    resolveSignatureFile,
    selectedLineIds,
    t,
    typedName,
  ])

  const footer = (
    <div className="flex w-full items-center justify-end gap-2">
      <button
        type="button"
        onClick={handleClose}
        disabled={approveMutation.isPending}
        className={cancelBtnClass}
      >
        {t('quotes.approve.cancel')}
      </button>
      <button
        type="button"
        onClick={() => void handleApprove()}
        disabled={isApproveDisabled()}
        className={approveBtnClass}
      >
        {approveMutation.isPending
          ? t('quotes.approve.approving')
          : t('quotes.approve.approve')}
      </button>
    </div>
  )

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={t('quotes.approve.modalTitle')}
      maxWidth="400px"
      closeButtonLabel={t('quotes.approve.cancel')}
      footer={footer}
      className="approve-quote-modal modal-no-focus-scroll"
      contentClassName="approve-quote-modal-content"
    >
      <style>{`
        .e-dialog.custom-modal-dialog.approve-quote-modal {
          border: 1px solid #E5E7EB !important;
          box-shadow: 0 1px 2px #1018280d !important;
        }
        .e-dialog.custom-modal-dialog.approve-quote-modal .e-dlg-header-content {
          background-color: #F9FAFB !important;
          padding: 10px 12px !important;
          font-size: 14px !important;
          font-weight: 700 !important;
          line-height: 1.25 !important;
          color: #111827 !important;
          border-bottom: 1px solid #E5E7EB !important;
        }
        .e-dialog.custom-modal-dialog.approve-quote-modal .e-dlg-content {
          padding: 12px 12px 0 !important;
        }
        .e-dialog.custom-modal-dialog.approve-quote-modal .modal-scroll-footer {
          border-top: none !important;
          padding: 16px 12px 12px !important;
          margin-top: 0 !important;
        }
        .e-dialog.custom-modal-dialog.approve-quote-modal .approve-quote-modal-content > div:first-child {
          padding: 0 !important;
        }
        .quote-approve-signature-pad {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
        }
        .quote-approve-signature-pad .e-signature {
          display: block !important;
          width: 100% !important;
          height: 100% !important;
          min-width: 100% !important;
        }
        .quote-approve-signature-pad .e-signature canvas {
          display: block !important;
          width: 100% !important;
          height: 100% !important;
          min-width: 100% !important;
          touch-action: none;
          border: none !important;
          border-radius: 0 !important;
          background: transparent !important;
        }
      `}</style>

      {requireSignature ? (
        <div className="flex flex-col gap-3">
          <div className="inline-flex gap-1">
            <button
              type="button"
              onClick={() => setActiveTab('draw')}
              className={activeTab === 'draw' ? tabActiveClass : tabInactiveClass}
            >
              {t('quotes.approve.draw')}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('type')}
              className={activeTab === 'type' ? tabActiveClass : tabInactiveClass}
            >
              {t('quotes.approve.type')}
            </button>
          </div>

          {activeTab === 'draw' ? (
            <SignaturePadShell
              containerRef={drawPadContainerRef}
              showClear
              showHint={!hasDrawnSignature}
              hint={t('quotes.approve.writeSignature')}
              onClear={handleClear}
              clearLabel={t('quotes.approve.clear')}
            >
              <SignatureComponent
                ref={signatureRef}
                id="quote-approve-signature"
                backgroundColor="#ffffff"
                strokeColor={PRIMARY}
                saveWithBackground={false}
                change={handleSignatureChange}
                created={handleSignatureCreated}
              />
            </SignaturePadShell>
          ) : (
            <div className="flex flex-col gap-3">
              <input
                type="text"
                value={typedName}
                onChange={(e) => setTypedName(e.target.value)}
                placeholder={t('quotes.approve.typePlaceholder')}
                className={textInputClass}
                autoComplete="name"
              />
              <SignaturePadShell
                containerRef={typedPadContainerRef}
                showHint={!typedName.trim()}
                hint={t('quotes.approve.writeSignature')}
              >
                <SignatureComponent
                  ref={typedPreviewRef}
                  id="quote-approve-typed-preview"
                  backgroundColor="#ffffff"
                  strokeColor={PRIMARY}
                  saveWithBackground={false}
                  isReadOnly={true}
                  created={handleTypedPreviewCreated}
                />
              </SignaturePadShell>
            </div>
          )}

          <p className={disclaimerClass}>{t('quotes.approve.signatureDisclaimer')}</p>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-2 px-2 pb-2 pt-3 text-center">
          <p className="text-[14px] font-bold text-[#374151]">
            {t('quotes.approve.thankYou')}
          </p>
          <p className={disclaimerClass}>{t('quotes.approve.clickDisclaimer')}</p>
        </div>
      )}
    </Modal>
  )
}
