'use client'

import { useCallback, useEffect, useMemo } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { ArrowLeft, ArrowRight, Phone, User } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { StatusPill } from '@/app/components/StatusPill'
import { DetailsSurface } from '@/app/components/DetailsSurface'
import { SummaryCard } from '@/app/components/SummaryCard'
import { useLayout } from '@/app/contexts/LayoutContext'
import { useLang } from '@/app/contexts/LangContext'
import { useTenant } from '@/app/hooks/useTenant'
import {
  InvoiceDetailError,
  useInvoiceDetail,
} from '@/app/services/invoice-service'
import {
  selectAuthTenant,
  selectIsAuthenticated,
} from '@/app/store/auth.slice'
import { InvoiceDetailSkeleton } from './InvoiceDetailSkeleton'
import { InvoicesAccessDeniedPage } from './InvoicesAccessDeniedPage'
import {
  invoiceStatusI18nKey,
  invoiceStatusVariantMap,
  validateInvoiceTotals,
} from './invoice-detail-types'
import type {
  InvoiceClientView,
  InvoiceDetail,
  InvoiceDetailLineItem,
} from './invoice-detail-types'

const SECTION_LABEL_CLASS = 'm-0 text-[12px] font-normal text-[var(--gray-500)]'
const EM_DASH = '—'

function displayMoney(
  formatted: string | undefined,
  amount: number | null | undefined,
): string {
  if (formatted?.trim()) return formatted.trim()
  if (amount == null || !Number.isFinite(amount)) return EM_DASH
  return amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

export function InvoiceDetailsPage() {
  const router = useRouter()
  const params = useParams()
  const invoiceUuid = params?.invoiceUuid as string
  const { t } = useTranslation()
  const { path, tenant } = useTenant()
  const { isRTL } = useLang()
  const { setHideSidebar } = useLayout()
  const isAuthenticated = useSelector(selectIsAuthenticated)
  const authTenant = useSelector(selectAuthTenant)
  const showChrome = isAuthenticated && authTenant === tenant

  const { data: invoice, isPending, isError, error } = useInvoiceDetail(
    tenant,
    invoiceUuid,
  )

  useEffect(() => {
    if (!showChrome) return
    setHideSidebar(true)
    return () => setHideSidebar(false)
  }, [setHideSidebar, showChrome])

  const handleBack = useCallback(() => {
    router.push(path('/clienthub/invoices'))
  }, [router, path])

  const errorKind =
    error instanceof InvoiceDetailError ? error.kind : isError ? 'error' : null

  const totalsValid = useMemo(() => {
    if (!invoice) return true
    return validateInvoiceTotals(invoice.financial)
  }, [invoice])

  if (errorKind === 'forbidden') {
    return <InvoicesAccessDeniedPage />
  }

  const statusKey = invoice?.status_key
  const statusLabel = invoice
    ? invoice.status_value?.trim() ||
      t(invoiceStatusI18nKey(invoice.status_key))
    : ''
  const showLateStamp =
    !!invoice?.is_past_due && !!invoice.client_view.late_stamp

  return (
    <div className="mx-auto w-full max-w-[720px] p-4 md:px-0 md:pb-8 md:pt-0">
      {showChrome ? (
        <div className="sticky top-0 z-20 -mx-4 mb-6 flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-gray-200 bg-[#EEEEEE] px-4 py-3 md:mx-0 md:px-0">
          <button
            type="button"
            onClick={handleBack}
            aria-label={t('invoices.details.back')}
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
            ) : invoice ? (
              <>
                {t('invoices.details.invoiceNumber', {
                  number: invoice.invoice_number
                    ? String(invoice.invoice_number)
                    : '',
                })}
                {invoice.title ? (
                  <span className="font-normal text-gray-600">
                    {' · '}
                    {invoice.title}
                  </span>
                ) : null}
              </>
            ) : (
              t('invoices.details.title')
            )}
          </h1>
        </div>
      ) : null}

      <div className="flex flex-col gap-6">
        {isPending ? (
          <InvoiceDetailSkeleton />
        ) : errorKind === 'notFound' ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-white px-6 py-20 text-center">
            <p className="text-base font-medium text-gray-900">
              {t('invoices.details.notFound')}
            </p>
          </div>
        ) : isError || !invoice ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-white px-6 py-20 text-center">
            <p className="text-base font-medium text-gray-900">
              {t('invoices.details.loadError')}
            </p>
          </div>
        ) : (
          <>
            <SummaryCard
              title={invoice.client.full_name || EM_DASH}
              lines={[invoice.client.address, invoice.client.phone]}
              icon={
                invoice.client.phone ? (
                  <Phone size={18} color="#4f46e5" strokeWidth={1.6} />
                ) : (
                  <User size={18} color="#4f46e5" strokeWidth={1.6} />
                )
              }
            />

            <DetailsSurface
              title={t('invoices.details.invoiceNumber', {
                number: invoice.invoice_number
                  ? String(invoice.invoice_number)
                  : '',
              })}
              headerEnd={
                <div className="flex flex-wrap items-center justify-end gap-2">
                  {showLateStamp ? (
                    <span className="inline-flex items-center rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700">
                      {t('invoices.details.lateStamp')}
                    </span>
                  ) : null}
                  <StatusPill
                    label={statusLabel}
                    variant={
                      invoiceStatusVariantMap[statusKey ?? 0] ?? 'default'
                    }
                  />
                </div>
              }
            >
              {(invoice.issued_at || invoice.due_at) && (
                <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2">
                  {invoice.issued_at ? (
                    <div className="min-w-0">
                      <div className={SECTION_LABEL_CLASS}>
                        {t('invoices.details.issued')}
                      </div>
                      <div className="mt-1.5 break-words text-sm font-semibold text-gray-900">
                        {invoice.issued_at}
                      </div>
                    </div>
                  ) : null}
                  {invoice.due_at ? (
                    <div className="min-w-0">
                      <div className={SECTION_LABEL_CLASS}>
                        {t('invoices.details.due')}
                      </div>
                      <div className="mt-1.5 break-words text-sm font-semibold text-gray-900">
                        {invoice.due_at}
                      </div>
                    </div>
                  ) : null}
                </div>
              )}

              {invoice.title ? (
                <div className="border-t border-gray-100 pt-5">
                  <div className={SECTION_LABEL_CLASS}>
                    {t('invoices.details.invoiceTitle')}
                  </div>
                  <div className="mt-1.5 text-sm font-semibold text-gray-900">
                    {invoice.title}
                  </div>
                </div>
              ) : null}

              <div className="border-t border-gray-100 pt-5">
                <h4 className="mb-3 m-0 text-[15px] font-normal text-[#111827]">
                  {t('invoices.details.productService')}
                </h4>
                <div className="flex flex-col gap-3">
                  {invoice.line_items.length > 0 ? (
                    invoice.line_items.map((item) => (
                      <LineItemCard
                        key={item.id || item.name}
                        item={item}
                        clientView={invoice.client_view}
                      />
                    ))
                  ) : (
                    <p className="m-0 text-sm text-gray-500">
                      {t('invoices.details.noLineItems')}
                    </p>
                  )}
                </div>

                {totalsValid ? (
                  <InvoiceFinancialSummary invoice={invoice} />
                ) : (
                  <div className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-4 text-sm text-red-800">
                    {t('invoices.details.totalsMismatch')}
                  </div>
                )}
              </div>

              {invoice.client_message ? (
                <div className="border-t border-gray-100 pt-5">
                  <div className={SECTION_LABEL_CLASS}>
                    {t('invoices.details.clientMessage')}
                  </div>
                  <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-gray-700">
                    {invoice.client_message}
                  </p>
                </div>
              ) : null}

              {invoice.contract_disclaimer ? (
                <div className="border-t border-gray-100 pt-5">
                  <div className={SECTION_LABEL_CLASS}>
                    {t('invoices.details.disclaimer')}
                  </div>
                  <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-gray-700">
                    {invoice.contract_disclaimer}
                  </p>
                </div>
              ) : null}
            </DetailsSurface>
          </>
        )}
      </div>
    </div>
  )
}

function LineItemCard({
  item,
  clientView,
}: {
  item: InvoiceDetailLineItem
  clientView: InvoiceClientView
}) {
  const showQuantities = clientView.quantities
  const showUnitPrices = clientView.unit_prices
  const showLineTotals = clientView.line_item_totals
  const showPricingRow = showQuantities || showUnitPrices || showLineTotals

  const qtyDisplay =
    item.qty_formatted?.trim() ||
    (Number.isFinite(item.qty) ? item.qty.toLocaleString() : EM_DASH)
  const unitPriceDisplay = displayMoney(
    item.unit_price_formatted,
    item.unit_price,
  )
  const lineTotalDisplay = displayMoney(
    item.line_total_formatted,
    item.line_total > 0 ? item.line_total : item.qty * item.unit_price,
  )

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          {item.service_date ? (
            <div className="mb-1 text-xs text-gray-500">{item.service_date}</div>
          ) : null}
          <span className="text-sm font-medium text-gray-900">{item.name}</span>
          {item.description ? (
            <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-gray-500">
              {item.description}
            </p>
          ) : null}
        </div>
      </div>

      {showPricingRow ? (
        <div className="mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm tabular-nums text-gray-700">
          {showQuantities ? <span>{qtyDisplay}</span> : null}
          {showQuantities && showUnitPrices ? (
            <span className="text-gray-400" aria-hidden>
              x
            </span>
          ) : null}
          {showUnitPrices ? <span>{unitPriceDisplay}</span> : null}
          {(showQuantities || showUnitPrices) && showLineTotals ? (
            <span className="text-gray-400" aria-hidden>
              =
            </span>
          ) : null}
          {showLineTotals ? (
            <span className="font-semibold text-gray-900">
              {lineTotalDisplay}
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

function InvoiceFinancialSummary({ invoice }: { invoice: InvoiceDetail }) {
  const { t } = useTranslation()
  const { financial, client_view: clientView } = invoice

  const taxLabel = (() => {
    if (!financial.tax) return t('invoices.details.tax')
    const base = financial.tax.label?.trim() || t('invoices.details.tax')
    if (financial.tax.rate != null && financial.tax.rate > 0) {
      return `${base} (${financial.tax.rate}%)`
    }
    return base
  })()

  const showAccountBalance =
    clientView.account_balance &&
    financial.account_balance != null &&
    Number.isFinite(financial.account_balance)

  return (
    <div className="mt-6 overflow-hidden rounded-xl border border-gray-200 bg-white px-4 py-4 sm:px-6 sm:py-5">
      <div className="flex w-full flex-col gap-3">
        <SummaryRow
          label={t('invoices.details.subtotal')}
          value={displayMoney(
            financial.subtotal_formatted,
            financial.subtotal,
          )}
        />

        {financial.discount != null && financial.discount > 0 ? (
          <SummaryRow
            label={t('invoices.details.discount')}
            value={`- ${displayMoney(
              financial.discount_formatted,
              financial.discount,
            )}`}
          />
        ) : null}

        {financial.tax && financial.tax.amount > 0 ? (
          <SummaryRow
            label={taxLabel}
            value={displayMoney(
              financial.tax.amount_formatted ?? financial.tax_formatted,
              financial.tax.amount,
            )}
          />
        ) : null}

        {(financial.fees ?? []).map((fee, index) => (
          <SummaryRow
            key={`${fee.label}-${index}`}
            label={fee.label}
            value={displayMoney(fee.amount_formatted, fee.amount)}
          />
        ))}

        <div className="border-t border-gray-200" />

        <SummaryRow
          label={t('invoices.details.total')}
          value={displayMoney(financial.total_formatted, financial.total)}
          labelClassName="text-sm font-bold text-gray-900 sm:text-base"
          valueClassName="shrink-0 text-end text-sm font-bold tabular-nums tracking-tight text-gray-900 sm:text-base"
        />

        {showAccountBalance ? (
          <SummaryRow
            label={t('invoices.details.accountBalance')}
            value={displayMoney(
              financial.account_balance_formatted,
              financial.account_balance,
            )}
          />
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
