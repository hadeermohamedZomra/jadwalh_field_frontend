'use client'

import { useEffect, useMemo, useState } from 'react'
import { useParams, useSearchParams } from 'next/navigation'
import { useTranslation } from 'react-i18next'
import { FiAlertTriangle, FiLoader } from 'react-icons/fi'
import { useMediaQuery } from 'usehooks-ts'
import {
  getAuthTenant,
  getAuthToken,
  setAuthToken,
} from '@/app/utils/cookie-helper'
import { useQuoteDetail } from '@/app/services/quote-service'

function resolveLanguage(searchParams: URLSearchParams): string {
  const fromQuery = searchParams.get('lang')
  if (fromQuery) return fromQuery
  if (typeof window !== 'undefined') {
    return localStorage.getItem('clienthubLang') ?? ''
  }
  return ''
}

function sanitizeQuoteNumber(raw: string | number | undefined | null): string {
  return String(raw ?? '')
    .trim()
    .replace(/^#+/, '')
    .replace(/[^\w\-]+/g, '_')
}

const FULL_VIEWPORT_CLASS =
  'fixed inset-0 h-[100dvh] w-full border-0 bg-white'

export function QuotePdfViewerPage() {
  const params = useParams()
  const searchParams = useSearchParams()
  const quoteId = (params?.quoteId as string) || ''
  const lang = resolveLanguage(searchParams)
  const numberFromQuery = searchParams.get('number')
  const { t } = useTranslation()
  const [viewportReady, setViewportReady] = useState(false)
  const isMobile = useMediaQuery('(max-width: 1000px)')

  useEffect(() => {
    setViewportReady(true)
  }, [])

  const validId = quoteId.trim() !== '' ? quoteId.trim() : undefined

  // Only fetch detail when the quote number wasn't passed from the details page.
  const needsQuoteDetail = !sanitizeQuoteNumber(numberFromQuery)
  const tenant = getAuthTenant() ?? ''
  const { data: quote, isError: isQuoteError, isPending: isQuotePending } =
    useQuoteDetail(tenant, validId, { enabled: needsQuoteDetail })

  const quoteNumber =
    sanitizeQuoteNumber(numberFromQuery) ||
    sanitizeQuoteNumber(quote?.quote_number)

  const [pdfUrl, setPdfUrl] = useState<string | null>(null)
  const [pdfError, setPdfError] = useState(false)

  useEffect(() => {
    if (!validId || !quoteNumber) {
      setPdfUrl(null)
      return
    }

    const token = getAuthToken()
    if (token) setAuthToken(token)

    const tenant = getAuthTenant()
    if (!token || !tenant) {
      setPdfError(true)
      setPdfUrl(null)
      return
    }

    const qs = new URLSearchParams()
    qs.set('tenant', tenant)
    if (lang) qs.set('lang', lang)
    // Fallback when the auth cookie isn't readable by the route handler.
    qs.set('token', token)

    setPdfError(false)
    setPdfUrl(
      `/api/client-hub/quotes/${encodeURIComponent(validId)}/pdf/${encodeURIComponent(quoteNumber)}.pdf?${qs.toString()}`,
    )

    const previousTitle = document.title
    document.title = quoteNumber
    return () => {
      document.title = previousTitle
    }
  }, [validId, quoteNumber, lang])

  // Mobile browsers (especially iOS Safari) only render the first PDF page inside
  // an iframe. Navigate to the PDF URL directly so the native viewer handles paging.
  useEffect(() => {
    if (!pdfUrl || !viewportReady || !isMobile) return
    window.location.replace(pdfUrl)
  }, [pdfUrl, viewportReady, isMobile])

  const errorReasonKey = useMemo(() => {
    if (validId == null) return 'quotes.pdf.error.notFound'
    return 'quotes.pdf.error.generic'
  }, [validId])

  const waitingForNumber =
    validId != null &&
    !quoteNumber &&
    needsQuoteDetail &&
    isQuotePending &&
    !isQuoteError

  const useNativePdfViewer = viewportReady && isMobile

  const showLoading =
    validId != null &&
    !pdfError &&
    !(needsQuoteDetail && isQuoteError) &&
    (waitingForNumber || pdfUrl == null || !viewportReady || useNativePdfViewer)

  if (showLoading) {
    return (
      <div
        className={`flex items-center justify-center bg-white ${FULL_VIEWPORT_CLASS}`}
      >
        <FiLoader className="animate-spin text-[#6B7280]" size={32} aria-hidden />
        <span className="sr-only">{t('quotes.pdf.loading')}</span>
      </div>
    )
  }

  if (
    validId == null ||
    pdfError ||
    !pdfUrl ||
    (needsQuoteDetail && isQuoteError) ||
    (needsQuoteDetail && !isQuotePending && !quoteNumber)
  ) {
    return (
      <div
        className={`flex items-center justify-center bg-[#F3F4F6] p-6 ${FULL_VIEWPORT_CLASS}`}
      >
        <div className="w-full max-w-md rounded-xl border border-[#E5E7EB] bg-white p-8 text-center shadow-sm">
          <FiAlertTriangle className="mx-auto mb-4 text-[#F59E0B]" size={40} aria-hidden />
          <h1 className="mb-2 text-lg font-semibold text-[#111827]">
            {t('quotes.pdf.errorTitle')}
          </h1>
          <p className="mb-6 text-sm text-[#6B7280]">{t(errorReasonKey)}</p>
          <button
            type="button"
            className="inline-flex h-9 items-center justify-center rounded-lg border border-[#D1D5DB] bg-white px-4 text-sm font-medium text-[#111827] shadow-sm hover:bg-[#F9FAFB]"
            onClick={() => window.location.reload()}
          >
            {t('quotes.pdf.retry')}
          </button>
        </div>
      </div>
    )
  }

  return (
    <iframe
      key={pdfUrl}
      title={t('quotes.pdf.viewerTitle')}
      src={pdfUrl}
      className={FULL_VIEWPORT_CLASS}
      onError={() => setPdfError(true)}
    />
  )
}
