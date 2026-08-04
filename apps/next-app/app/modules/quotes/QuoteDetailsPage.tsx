'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useRouter, useParams, useSearchParams } from 'next/navigation'
import { ArrowLeft, ArrowRight, Download, FileText } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { StatusPill } from '@/app/components/StatusPill'
import type { StatusPillVariant } from '@/app/components/StatusPill'
import { DetailsSurface } from '@/app/components/DetailsSurface'
import { SummaryCard } from '@/app/components/SummaryCard'
import {
  AttachmentTypeBadge,
  isAttachmentImage,
} from '@/app/components/AttachmentTypeBadge'
import { useLayout } from '@/app/contexts/LayoutContext'
import { useLang } from '@/app/contexts/LangContext'
import { useTenant } from '@/app/hooks/useTenant'
import { useProfileCurrencyLabel } from '@/app/hooks/useProfileCurrencyLabel'
import { QuoteDetailError, useQuoteDetail } from '@/app/services'
import { useSelector } from 'react-redux'
import { selectClientHubSettings } from '@/app/store/profile.slice'
import {
  selectAuthTenant,
  selectIsAuthenticated,
} from '@/app/store/auth.slice'
import { isClientHubPreview } from '@/app/utils/client-hub-preview'
import { QuoteDetailSkeleton } from './QuoteDetailSkeleton'
import { QuotesAccessDeniedPage } from './QuotesAccessDeniedPage'
import { ApproveQuoteModal } from './ApproveQuoteModal'
import { RequestChangesModal } from './RequestChangesModal'
import { RequestChangesSuccessModal } from './RequestChangesSuccessModal'
import {
  QUOTE_STATUS_KEY,
  computeQuoteFinancials,
  quoteStatusI18nKey,
  roundMoney2,
} from './types'
import type { QuoteDetail, QuoteDetailLineItem } from './types'

/** Matches StatusBadge quote colors (awaiting = warm, approved = green, …). */
const statusVariantMap: Record<number, StatusPillVariant> = {
  [QUOTE_STATUS_KEY.Draft]: 'warning',
  [QUOTE_STATUS_KEY.AwaitingResponse]: 'warning',
  [QUOTE_STATUS_KEY.ChangesRequested]: 'danger',
  [QUOTE_STATUS_KEY.Approved]: 'success',
  [QUOTE_STATUS_KEY.Converted]: 'success',
  [QUOTE_STATUS_KEY.Archived]: 'neutral',
}

const EM_DASH = '—'

/** Section labels inside the quotation card — matches design: 12px / gray-500 */
const SECTION_LABEL_CLASS = 'm-0 text-[12px] font-normal text-[var(--gray-500)]'

function formatMoney(
  amount: number | null | undefined,
  currencyLabel: string,
): string {
  if (amount == null || !Number.isFinite(amount)) return EM_DASH
  const formatted = amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
  return currencyLabel ? `${formatted} ${currencyLabel}` : formatted
}

export function QuoteDetailsPage() {
  const router = useRouter()
  const params = useParams()
  const quoteId = params?.quoteId as string
  const searchParams = useSearchParams()
  const { t } = useTranslation()
  const { path, tenant } = useTenant()
  const { lang, isRTL } = useLang()
  const currencyLabel = useProfileCurrencyLabel()
  const clientHubSettings = useSelector(selectClientHubSettings)
  const settingsReady = clientHubSettings != null
  const isAuthenticated = useSelector(selectIsAuthenticated)
  const authTenant = useSelector(selectAuthTenant)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    setHydrated(true)
  }, [])

  const isPreview = isClientHubPreview(searchParams)
  const hasValidSession =
    isAuthenticated && authTenant === tenant

  useEffect(() => {
    if (hydrated && !isPreview && !hasValidSession) {
      router.replace(path('/clienthub/login'))
    }
  }, [hydrated, isPreview, hasValidSession, path, router])

  const { setHideSidebar } = useLayout()
  const { data: quote, isPending, isError, error } = useQuoteDetail(
    tenant,
    quoteId,
    {
      enabled:
        isPreview ||
        (settingsReady && !!clientHubSettings.show_quotes_invoices_menu),
    },
  )
  const errorKind =
    error instanceof QuoteDetailError
      ? error.kind
      : isError
        ? 'error'
        : null

  const [selectedLineIds, setSelectedLineIds] = useState<Set<string>>(new Set())
  const [approveModalOpen, setApproveModalOpen] = useState(false)
  const [requestChangesModalOpen, setRequestChangesModalOpen] = useState(false)
  const [requestChangesSuccessOpen, setRequestChangesSuccessOpen] =
    useState(false)

  useEffect(() => {
    if (quote) {
      const initial = new Set(
        quote.line_items
          .filter((item) => item.is_selected)
          .map((item) => item.id),
      )
      setSelectedLineIds(initial)
    }
  }, [quote])

  useEffect(() => {
    if (isPreview || !hasValidSession) return
    setHideSidebar(true)
    return () => setHideSidebar(false)
  }, [setHideSidebar, isPreview, hasValidSession])

  const handleBack = useCallback(() => {
    router.push(path('/clienthub/quotes'))
  }, [router, path])

  const handleOpenPdf = useCallback(() => {
    if (!quoteId) return
    const qs = new URLSearchParams()
    if (lang) qs.set('lang', lang)
    if (quote?.quote_number != null) qs.set('number', String(quote.quote_number))
    const query = qs.toString()
    const url = path(
      `/clienthub/quotes/${quoteId}/pdf${query ? `?${query}` : ''}`,
    )
    window.open(url, '_blank', 'noopener,noreferrer')
  }, [path, quoteId, lang, quote?.quote_number])


  const handleOpenApprove = useCallback(() => {
    setApproveModalOpen(true)
  }, [])

  const handleCloseApprove = useCallback(() => {
    setApproveModalOpen(false)
  }, [])

  const handleOpenRequestChanges = useCallback(() => {
    setRequestChangesModalOpen(true)
  }, [])

  const handleCloseRequestChanges = useCallback(() => {
    setRequestChangesModalOpen(false)
  }, [])

  const handleRequestChangesSuccess = useCallback(() => {
    setRequestChangesModalOpen(false)
    setRequestChangesSuccessOpen(true)
  }, [])

  const handleCloseRequestChangesSuccess = useCallback(() => {
    setRequestChangesSuccessOpen(false)
  }, [])

  const handleViewAllQuotes = useCallback(() => {
    setRequestChangesSuccessOpen(false)
    router.push(path('/clienthub/quotes'))
  }, [router, path])

  const toggleLine = useCallback((lineId: string) => {
    setSelectedLineIds((prev) => {
      const next = new Set(prev)
      if (next.has(lineId)) next.delete(lineId)
      else next.add(lineId)
      return next
    })
  }, [])

  const statusKey = quote?.status_key ?? QUOTE_STATUS_KEY.Draft
  const isAwaiting = statusKey === QUOTE_STATUS_KEY.AwaitingResponse
  const showApprove = isAwaiting && !isPreview
  const showRequestChanges =
    isAwaiting && !isPreview && !!clientHubSettings?.allow_request_changes_on_quote
  const showActions = showApprove || showRequestChanges
  const showOptionalToggles = isAwaiting && !isPreview
  const statusLabel = t(quoteStatusI18nKey(statusKey))

  const computedFinancials = useMemo(() => {
    if (!quote) return null
    return computeQuoteFinancials(quote.line_items, selectedLineIds, quote.financial)
  }, [quote, selectedLineIds])

  const computedDepositMonetary = useMemo(() => {
    if (!quote?.deposit || !computedFinancials) return undefined
    const d = quote.deposit
    const isPercent = d.value_type === '1'
    if (isPercent && d.value != null && Number.isFinite(d.value)) {
      return roundMoney2((computedFinancials.total * d.value) / 100)
    }
    return d.monetary_value
  }, [quote?.deposit, computedFinancials])

  const showDepositSummary = Boolean(
    quote?.deposit &&
      (quote.deposit.mode === '1' || quote.deposit.required),
  )
  const showPaymentSchedule = Boolean(
    quote?.deposit &&
      quote.deposit.mode !== '1' &&
      (quote.deposit.schedule_rows?.length ?? 0) > 0,
  )

  if (!isPreview) {
    if (!hydrated || !hasValidSession) {
      return null
    }
    if (!settingsReady) {
      return (
        <div className="mx-auto w-full max-w-[720px] p-4 md:px-0 md:pb-8 md:pt-0">
          <QuoteDetailSkeleton />
        </div>
      )
    }
    if (!clientHubSettings.show_quotes_invoices_menu) {
      return <QuotesAccessDeniedPage />
    }
  }

  if (errorKind === 'forbidden') {
    return <QuotesAccessDeniedPage />
  }

  const renderActionsPanel = () => {
    if (!showActions || !computedFinancials) return null
    const showQuoteTotal = quote?.client_view.quote_total !== false
    return (
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white px-3 py-3 shadow-sm sm:px-4">
        <div className="flex flex-col gap-4">
          {showQuoteTotal ? (
            <div className="min-w-0">
              <span className="text-xs text-gray-500">{t('quotes.details.total')}</span>
              <div className="text-base font-bold tabular-nums text-gray-900 sm:text-lg">
                {formatMoney(computedFinancials.total, currencyLabel)}
              </div>
            </div>
          ) : null}
          <div className="flex w-full flex-col gap-2">
            <button
              type="button"
              onClick={handleOpenApprove}
              className="w-full cursor-pointer rounded-lg border-none bg-black px-4 py-2.5 text-sm font-semibold text-white"
            >
              {t('quotes.details.approve')}
            </button>
            {showRequestChanges && (
              <button
                type="button"
                onClick={handleOpenRequestChanges}
                className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700"
              >
                <FileText size={16} strokeWidth={1.8} className="shrink-0" />
                <span className="truncate">{t('quotes.details.requestChanges')}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    )
  }

  const showActionsPanel = showActions && !!computedFinancials

  return (
    <div
      className={`mx-auto w-full max-w-[720px] p-4 md:px-0 md:pb-8 ${
        isPreview
          ? 'pt-[max(1rem,env(safe-area-inset-top))] md:pt-6'
          : 'md:pt-0'
      }`}
    >
      {!isPreview ? (
        <div className="sticky top-0 z-20 -mx-4 mb-6 flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-gray-200 bg-[#EEEEEE] px-4 py-3 md:mx-0 md:px-0">
          <button
            onClick={handleBack}
            aria-label="Back"
            className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border-none bg-transparent text-gray-700 hover:bg-gray-100"
          >
            {isRTL ? (
              <ArrowRight size={20} strokeWidth={1.8} />
            ) : (
              <ArrowLeft size={20} strokeWidth={1.8} />
            )}
          </button>
          <h1 className="min-w-0 flex-1 truncate text-base font-bold tracking-tight text-gray-900 sm:text-[20px]">
            {isPending ? (
              <span className="inline-block h-5 w-32 max-w-full animate-pulse rounded bg-gray-200 sm:w-48" />
            ) : (
              t('quotes.details.title')
            )}
          </h1>

          <button
            type="button"
            onClick={handleOpenPdf}
            disabled={isPending || isError}
            className="flex min-w-0 items-center justify-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none sm:px-4 sm:text-sm"
          >
            <Download size={14} strokeWidth={1.8} className="shrink-0 sm:size-4" />
            <span className="truncate">{t('quotes.details.downloadPdf')}</span>
          </button>
        </div>
      ) : null}

      <div className="relative">
        <div className="flex flex-col gap-6">
        {isPending ? (
          <QuoteDetailSkeleton />
        ) : errorKind === 'notFound' ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-white px-6 py-20 text-center">
            <p className="text-base font-medium text-gray-900">
              {t('quotes.details.notFound')}
            </p>
          </div>
        ) : errorKind === 'error' ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-white px-6 py-20 text-center">
            <p className="text-base font-medium text-gray-900">
              {t('quotes.details.loadError')}
            </p>
          </div>
        ) : !quote ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-white px-6 py-20 text-center">
            <p className="text-base font-medium text-gray-900">
              {t('quotes.details.notFound')}
            </p>
          </div>
        ) : (
          <>
            {showActionsPanel ? (
              <div className="min-[1271px]:hidden">{renderActionsPanel()}</div>
            ) : null}

            <SummaryCard
              title={
                [quote.client.title?.value, quote.client.full_name]
                  .filter(Boolean)
                  .join(' ')
                  .trim() || quote.client.full_name
              }
              lines={[quote.client.address, quote.client.email]}
            />

            <DetailsSurface
              title={`${t('quotes.details.quotation')} #${
                quote.quote_number ? String(quote.quote_number) : ''
              }`}
            >
              <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2">
                  <div className="min-w-0">
                    <div className={SECTION_LABEL_CLASS}>
                      {t('quotes.details.status')}
                    </div>
                    <div className="mt-1.5 min-w-0">
                      <StatusPill
                        label={statusLabel}
                        variant={statusVariantMap[statusKey] ?? 'default'}
                      />
                    </div>
                  </div>
                  <div className="min-w-0">
                    <div className={SECTION_LABEL_CLASS}>
                      {t('quotes.details.approvedOn')}
                    </div>
                    <div className="mt-1.5 break-words text-sm font-semibold text-gray-900">
                      {quote.approved_at ?? t('quotes.details.notApprovedYet')}
                    </div>
                  </div>
                  {quote.sent_at ? (
                    <div className="min-w-0">
                      <div className={SECTION_LABEL_CLASS}>
                        {t('quotes.details.sentOn')}
                      </div>
                      <div className="mt-1.5 break-words text-sm font-semibold text-gray-900">
                        {quote.sent_at}
                      </div>
                    </div>
                  ) : null}
                </div>

                {quote.intro &&
                (quote.intro.image ||
                  quote.intro.title ||
                  quote.intro.description) ? (
                  <div className="border-t border-gray-100 pt-5">
                    {quote.intro.image ? (
                      <img
                        src={quote.intro.image}
                        alt={quote.intro.title ?? ''}
                        className="mb-3 max-h-60 w-full rounded-lg object-cover"
                      />
                    ) : null}
                    {quote.intro.title ? (
                      <div className="text-sm font-semibold text-gray-900">
                        {quote.intro.title}
                      </div>
                    ) : null}
                    {quote.intro.description ? (
                      <p className="mt-1 text-sm leading-6 text-gray-700">
                        {quote.intro.description}
                      </p>
                    ) : null}
                  </div>
                ) : null}

                {quote.client_message ? (
                  <div className="border-t border-gray-100 pt-5">
                    <div className={SECTION_LABEL_CLASS}>
                      {t('quotes.details.clientMessage')}
                    </div>
                    <p className="mt-1 text-sm leading-6 text-gray-700">
                      {quote.client_message}
                    </p>
                  </div>
                ) : null}

                {quote.contract_disclaimer ? (
                  <div className="border-t border-gray-100 pt-5">
                    <div className={SECTION_LABEL_CLASS}>
                      {t('quotes.details.disclaimer')}
                    </div>
                    <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-gray-700">
                      {quote.contract_disclaimer}
                    </p>
                  </div>
                ) : null}

                {quote.images && quote.images.length > 0 ? (
                  <div className="border-t border-gray-100 pt-5">
                    <h4 className={SECTION_LABEL_CLASS}>
                      {t('quotes.details.images')}
                    </h4>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {quote.images.map((img, i) =>
                        img.url ? (
                          <a
                            key={i}
                            href={img.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={img.name?.trim() || undefined}
                            className="shrink-0 overflow-hidden rounded-lg border-none bg-transparent p-0"
                          >
                            <img
                              src={img.url}
                              alt={img.name || ''}
                              className="h-16 w-16 rounded-md border border-gray-200 object-cover"
                            />
                          </a>
                        ) : (
                          <span key={i} className="text-xs text-gray-500">
                            {img.name}
                          </span>
                        ),
                      )}
                    </div>
                  </div>
                ) : null}

                {quote.attachments && quote.attachments.length > 0 ? (
                  <div className="border-t border-gray-100 pt-5">
                    <h4 className={SECTION_LABEL_CLASS}>
                      {t('quotes.details.attachments')}
                    </h4>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {quote.attachments.map((att, i) => {
                        const title = att.name?.trim() || undefined
                        const isImage = isAttachmentImage(att.name, att.url)
                        if (isImage && att.url) {
                          return (
                            <a
                              key={i}
                              href={att.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={title}
                              className="shrink-0 overflow-hidden rounded-lg border-none bg-transparent p-0"
                            >
                              <img
                                src={att.url}
                                alt={att.name || ''}
                                className="h-16 w-16 rounded-md border border-gray-200 object-cover"
                              />
                            </a>
                          )
                        }
                        if (att.url) {
                          return (
                            <a
                              key={i}
                              href={att.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={title}
                              className="block h-16 w-16 shrink-0 overflow-hidden rounded-md transition-opacity hover:opacity-90"
                            >
                              <AttachmentTypeBadge
                                fileName={att.name}
                                className="size-full min-h-0 min-w-0 rounded-md text-[10px]"
                              />
                            </a>
                          )
                        }
                        return (
                          <div
                            key={i}
                            title={title}
                            className="h-16 w-16 shrink-0 overflow-hidden rounded-md"
                          >
                            <AttachmentTypeBadge
                              fileName={att.name}
                              className="size-full min-h-0 min-w-0 rounded-md text-[10px]"
                            />
                          </div>
                        )
                      })}
                    </div>
                  </div>
                ) : null}

                <div className="border-t border-gray-100 pt-5">
                  <h4 className="mb-3 m-0 text-[15px] font-normal text-[#111827]">
                    {t('quotes.details.lineItems')}
                  </h4>
                  <div className="flex flex-col gap-3">
                    {quote.line_items.map((item) => (
                      <LineItemCard
                        key={item.id}
                        item={item}
                        showCheckbox={showOptionalToggles && item.is_optional}
                        isSelected={selectedLineIds.has(item.id)}
                        onToggle={toggleLine}
                        clientView={quote.client_view}
                      />
                    ))}
                  </div>

                  {quote.client_view.quote_total || showDepositSummary ? (
                    <QuoteFinancialSummary
                      quote={quote}
                      computed={computedFinancials!}
                      depositMonetary={computedDepositMonetary}
                      showQuoteTotal={quote.client_view.quote_total}
                      showDepositSummary={showDepositSummary}
                    />
                  ) : null}

                  {showPaymentSchedule ? (
                    <QuotePaymentSchedule
                      quote={quote}
                      computedTotal={
                        computedFinancials?.total ?? quote.financial.total
                      }
                    />
                  ) : null}
                </div>

                {statusKey === QUOTE_STATUS_KEY.Approved &&
                quote.signature?.image_url ? (
                  <div className="border-t border-gray-100 pt-5">
                    <div className={`mb-3 ${SECTION_LABEL_CLASS}`}>
                      {t('quotes.details.signature')}
                    </div>
                    <img
                      src={quote.signature.image_url}
                      alt={t('quotes.details.signature')}
                      className="max-h-28 max-w-[220px] object-contain"
                    />
                  </div>
                ) : null}
            </DetailsSurface>

            {approveModalOpen && computedFinancials ? (
              <ApproveQuoteModal
                isOpen={approveModalOpen}
                onClose={handleCloseApprove}
                quote={quote}
                quoteUuid={quoteId}
                selectedLineIds={selectedLineIds}
                computedFinancials={computedFinancials}
                requireSignature={
                  !!clientHubSettings?.require_signature_on_approval
                }
              />
            ) : null}

            {requestChangesModalOpen ? (
              <RequestChangesModal
                isOpen={requestChangesModalOpen}
                onClose={handleCloseRequestChanges}
                quoteUuid={quoteId}
                onSuccess={handleRequestChangesSuccess}
              />
            ) : null}

            <RequestChangesSuccessModal
              isOpen={requestChangesSuccessOpen}
              onClose={handleCloseRequestChangesSuccess}
              onViewAllQuotes={handleViewAllQuotes}
            />
          </>
        )}
        </div>

        {showActionsPanel ? (
          <aside
            className={`absolute top-0 hidden w-[240px] min-[1271px]:block ${
              isRTL ? 'right-full mr-6' : 'left-full ml-6'
            }`}
          >
            <div className="sticky top-20">{renderActionsPanel()}</div>
          </aside>
        ) : null}
      </div>
    </div>
  )
}

function LineItemCard({
  item,
  showCheckbox,
  isSelected,
  onToggle,
  clientView,
}: {
  item: QuoteDetailLineItem
  showCheckbox: boolean
  isSelected: boolean
  onToggle: (id: string) => void
  clientView: QuoteDetail['client_view']
}) {
  const currencyLabel = useProfileCurrencyLabel()
  const displayPrice = item.unit_price || 0
  const displayTotal =
    item.line_total > 0 ? item.line_total : item.qty * displayPrice
  const hasPricing = displayPrice > 0 && !item.is_text
  const showQuantities = clientView.quantities
  const showUnitPrices = clientView.unit_prices
  const showLineTotals = clientView.line_item_totals
  const showPricingRow =
    hasPricing && (showQuantities || showUnitPrices || showLineTotals)

  const images = item.images ?? []
  const primaryImage = images[0]
  const extraImages = images.slice(1)

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4">
      <div className="flex items-start gap-3">
        {primaryImage ? (
          <a
            href={primaryImage.url}
            target="_blank"
            rel="noopener noreferrer"
            title={primaryImage.name?.trim() || undefined}
            className="size-14 shrink-0 overflow-hidden rounded-md border border-gray-200 bg-gray-50"
          >
            <img
              src={primaryImage.url}
              alt={primaryImage.name || item.name}
              className="size-full object-cover"
            />
          </a>
        ) : null}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            {showCheckbox ? (
              <label className="flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => onToggle(item.id)}
                  className="size-4 accent-indigo-600"
                />
                <span className="text-sm font-medium text-gray-900">{item.name}</span>
              </label>
            ) : (
              <span className="text-sm font-medium text-gray-900">{item.name}</span>
            )}
          </div>
          {item.description && !item.is_text && (
            <p className="mt-1 line-clamp-2 whitespace-pre-wrap text-xs leading-relaxed text-gray-500">
              {item.description}
            </p>
          )}

          {showPricingRow && (
            <div className="mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm tabular-nums text-gray-700">
              {showQuantities ? (
                <span>{item.qty.toLocaleString()}</span>
              ) : null}
              {showQuantities && showUnitPrices ? (
                <span className="text-gray-400" aria-hidden>
                  x
                </span>
              ) : null}
              {showUnitPrices ? (
                <span>{formatMoney(displayPrice, currencyLabel)}</span>
              ) : null}
              {(showQuantities || showUnitPrices) && showLineTotals ? (
                <span className="text-gray-400" aria-hidden>
                  =
                </span>
              ) : null}
              {showLineTotals ? (
                <span className="font-semibold text-gray-900">
                  {formatMoney(displayTotal, currencyLabel)}
                </span>
              ) : null}
            </div>
          )}

          {extraImages.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {extraImages.map((img, i) => (
                <a
                  key={`${img.url}-${i}`}
                  href={img.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={img.name?.trim() || undefined}
                  className="size-12 shrink-0 overflow-hidden rounded-md border border-gray-200 bg-gray-50"
                >
                  <img
                    src={img.url}
                    alt={img.name || item.name}
                    className="size-full object-cover"
                  />
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function QuoteFinancialSummary({
  quote,
  computed,
  depositMonetary,
  showQuoteTotal = true,
  showDepositSummary = false,
}: {
  quote: QuoteDetail
  computed: { subtotal: number; discountValue: number; taxAmount: number; total: number }
  depositMonetary: number | undefined
  showQuoteTotal?: boolean
  showDepositSummary?: boolean
}) {
  const { t } = useTranslation()
  const currencyLabel = useProfileCurrencyLabel()
  const deposit = quote.deposit
  const depositPercentLabel =
    deposit?.value_type === '1' && deposit.value != null
      ? ` (${deposit.value}%)`
      : ''

  return (
    <div className="mt-6 overflow-hidden rounded-xl border border-gray-200 bg-white px-4 py-4 sm:px-6 sm:py-5">
      <div className="flex w-full flex-col gap-3">
        {showQuoteTotal ? (
          <>
            <SummaryRow
              label={t('quotes.details.subtotal')}
              value={formatMoney(computed.subtotal, currencyLabel)}
            />
            {quote.financial.discount ? (
              <SummaryRow
                label={t('quotes.details.discount')}
                value={formatMoney(computed.discountValue, currencyLabel)}
              />
            ) : null}
            {quote.financial.tax ? (
              <SummaryRow
                label={t('quotes.details.tax')}
                value={formatMoney(computed.taxAmount, currencyLabel)}
              />
            ) : null}

            <div className="border-t border-gray-200" />

            <SummaryRow
              label={t('quotes.details.total')}
              value={formatMoney(computed.total, currencyLabel)}
              labelClassName="text-sm font-bold text-gray-900 sm:text-base"
              valueClassName="shrink-0 text-end text-sm font-bold tabular-nums tracking-tight text-gray-900 sm:text-base"
            />
          </>
        ) : null}

        {showDepositSummary && deposit ? (
          <SummaryRow
            label={`${t('quotes.details.depositRequired')}${depositPercentLabel}`}
            value={formatMoney(
              depositMonetary ?? deposit.monetary_value,
              currencyLabel,
            )}
          />
        ) : null}

        {showDepositSummary && deposit ? (
          <div className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
            {t('quotes.details.depositNotice', {
              amount: formatMoney(
                depositMonetary ?? deposit.monetary_value,
                currencyLabel,
              ),
            })}
          </div>
        ) : null}
      </div>
    </div>
  )
}

function SummaryRow({
  label,
  value,
  labelClassName = 'min-w-0 shrink text-sm font-normal text-[var(--gray-500)]',
  valueClassName = 'shrink-0 text-end text-sm font-normal tabular-nums tracking-tight text-gray-900',
}: {
  label: string
  value: string
  valueClassName?: string
  labelClassName?: string
}) {
  return (
    <div className="flex w-full items-baseline justify-between gap-4 sm:gap-8">
      <span className={labelClassName}>{label}</span>
      <span className={valueClassName}>{value}</span>
    </div>
  )
}

function QuotePaymentSchedule({
  quote,
  computedTotal,
}: {
  quote: QuoteDetail
  computedTotal: number
}) {
  const { t } = useTranslation()
  const currencyLabel = useProfileCurrencyLabel()
  const deposit = quote.deposit!
  const isPercent = deposit.value_type === '1'
  const rows = deposit.schedule_rows ?? []

  const resolveMonetary = (value?: number, monetary?: number) => {
    if (isPercent && value != null && Number.isFinite(value)) {
      return roundMoney2((computedTotal * value) / 100)
    }
    return monetary ?? 0
  }

  // First payment = root deposit/payment fields; subsequent = all schedule rows
  const computedRows = [
    {
      index: 1,
      value: deposit.value,
      monetary_value: resolveMonetary(deposit.value, deposit.monetary_value),
      description: deposit.description ?? '',
      isDeposit: deposit.required,
    },
    ...rows.map((row, i) => ({
      index: i + 2,
      value: row.value,
      monetary_value: resolveMonetary(row.value, row.monetary_value),
      description: row.description,
      isDeposit: false,
    })),
  ]

  return (
    <div className="mt-6 border-t border-gray-200 pt-4">
      <div className={`mb-3 ${SECTION_LABEL_CLASS}`}>
        {t('quotes.details.paymentSchedule')}
      </div>
      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b border-gray-200">
            {isPercent ? (
              <th className="pb-2 text-start text-xs font-semibold uppercase tracking-wider text-gray-500">
                %
              </th>
            ) : null}
            <th className="pb-2 text-start text-xs font-semibold uppercase tracking-wider text-gray-500">
              {t('quotes.details.paymentScheduleColDescription')}
            </th>
            <th className="pb-2 text-end text-xs font-semibold uppercase tracking-wider text-gray-500">
              {t('quotes.details.paymentScheduleColTotal')}
            </th>
          </tr>
        </thead>
        <tbody>
          {computedRows.map((row) => (
            <tr key={row.index} className="border-b border-gray-100">
              {isPercent ? (
                <td className="py-3 text-start text-sm tabular-nums text-gray-700">
                  {row.value != null ? `${row.value}%` : EM_DASH}
                </td>
              ) : null}
              <td className="py-3 text-start">
                <div className="flex flex-col gap-0.5">
                  <span className="text-sm text-gray-700">
                    {row.description ||
                      t('quotes.details.paymentItem', { number: row.index })}
                  </span>
                  {row.isDeposit ? (
                    <span className="inline-flex text-xs font-medium text-indigo-600">
                      {t('quotes.details.requiredQuoteDeposit')}
                    </span>
                  ) : null}
                </div>
              </td>
              <td className="py-3 text-end text-sm font-semibold tabular-nums text-gray-900">
                {formatMoney(row.monetary_value, currencyLabel)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
