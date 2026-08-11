'use client'

import { useCallback, useEffect, useMemo } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { ArrowLeft, ArrowRight, FileText, SearchX } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { StatusPill } from '@/app/components/StatusPill'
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
import { InvoiceDetailsHeaderActions } from './InvoiceDetailsHeaderActions'
import {
  invoiceStatusI18nKey,
  invoiceStatusVariantMap,
  validateInvoiceTotals,
} from './invoice-detail-types'
import type {
  InvoiceDetail,
  InvoiceDetailLineItem,
} from './invoice-detail-types'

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
  const invoiceNumberLabel = invoice
    ? t('invoices.details.invoiceNumber', {
        number: invoice.invoice_number ? String(invoice.invoice_number) : '',
      })
    : t('invoices.details.title')

  return (
    <div
      className={`mx-auto w-full max-w-[860px] ${
        showChrome
          ? 'p-4 md:px-0 md:pb-8 md:pt-0'
          : 'px-4 py-6 sm:px-6 sm:py-10 md:px-8 md:py-12'
      }`}
    >
      {showChrome ? (
        <div className="sticky top-0 z-20 -mx-4 mb-6 flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-gray-200 bg-[#EEEEEE] px-4 py-3 md:mx-0 md:px-0">
          <button
            type="button"
            onClick={handleBack}
            aria-label={t('invoices.details.back')}
            className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border-none bg-transparent text-gray-700 transition-colors hover:bg-gray-100"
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
              invoiceNumberLabel
            )}
          </h1>

          {invoice ? (
            <InvoiceDetailsHeaderActions
              invoice={invoice}
              tenant={tenant}
              isRTL={isRTL}
              path={path}
            />
          ) : null}
        </div>
      ) : null}

      {isPending ? (
        <InvoiceDetailSkeleton />
      ) : errorKind === 'notFound' ? (
        <CenteredMessage
          icon={<SearchX size={26} strokeWidth={1.6} className="text-gray-400" />}
          text={t('invoices.details.notFound')}
        />
      ) : isError || !invoice ? (
        <CenteredMessage
          icon={
            <FileText size={26} strokeWidth={1.6} className="text-gray-400" />
          }
          text={t('invoices.details.loadError')}
        />
      ) : (
        <article className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          {/* Header: invoice identity + status / dates */}
          <header className="p-5 sm:p-6 md:p-8 md:pb-7">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0 flex-1 text-start">
                <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-gray-400">
                  {invoiceNumberLabel}
                </div>
                {invoice.title ? (
                  <h2 className="mt-1.5 text-[22px] font-bold leading-tight tracking-tight text-gray-900 sm:text-[26px]">
                    {invoice.title}
                  </h2>
                ) : null}

                {(invoice.client.full_name ||
                  invoice.client.address ||
                  invoice.client.phone) && (
                  <div className="mt-6">
                    <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-gray-400">
                      {t('invoices.details.billedTo')}
                    </div>
                    <div className="mt-1.5 space-y-0.5">
                      {invoice.client.full_name ? (
                        <div className="text-[15px] font-semibold text-gray-900">
                          {invoice.client.full_name}
                        </div>
                      ) : null}
                      {invoice.client.address ? (
                        <div className="text-sm leading-relaxed text-gray-500">
                          {invoice.client.address}
                        </div>
                      ) : null}
                      {invoice.client.phone ? (
                        <div className="text-sm text-gray-500">
                          <span dir="ltr" className="inline-block">
                            {invoice.client.phone}
                          </span>
                        </div>
                      ) : null}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex w-full shrink-0 flex-col items-stretch gap-3 sm:w-auto sm:items-end">
                <div className="self-start sm:self-end">
                  <StatusPill
                    label={statusLabel}
                    variant={
                      invoiceStatusVariantMap[statusKey ?? 0] ?? 'default'
                    }
                  />
                </div>

                {(invoice.issued_at || invoice.due_at) && (
                  <div className="w-full rounded-lg bg-gray-50 px-4 py-3 sm:w-auto sm:min-w-[220px]">
                    {invoice.issued_at ? (
                      <DateRow
                        label={t('invoices.details.issued')}
                        value={invoice.issued_at}
                      />
                    ) : null}
                    {invoice.issued_at && invoice.due_at ? (
                      <div className="my-2.5 border-t border-gray-200/70" />
                    ) : null}
                    {invoice.due_at ? (
                      <DateRow
                        label={t('invoices.details.due')}
                        value={invoice.due_at}
                      />
                    ) : null}
                  </div>
                )}
              </div>
            </div>
          </header>

          {/* Line items + totals (same table so amounts align) */}
          <section className="px-5 pb-6 sm:px-6 md:px-8 md:pb-8">
            <LineItemsTable
              invoice={invoice}
              totalsValid={totalsValid}
            />
          </section>

          {/* Footer: client message + disclaimer */}
          {(invoice.client_message || invoice.contract_disclaimer) && (
            <footer className="border-t border-gray-100 bg-gray-50/60 p-5 text-start sm:p-6 md:px-8 md:py-6">
              {invoice.client_message ? (
                <p className="m-0 whitespace-pre-wrap text-start text-sm leading-relaxed text-gray-700">
                  {invoice.client_message}
                </p>
              ) : null}
              {invoice.contract_disclaimer ? (
                <p
                  className={`m-0 whitespace-pre-wrap text-start text-[13px] leading-relaxed text-gray-500 ${
                    invoice.client_message ? 'mt-4' : ''
                  }`}
                >
                  {invoice.contract_disclaimer}
                </p>
              ) : null}
            </footer>
          )}
        </article>
      )}
    </div>
  )
}

function CenteredMessage({
  icon,
  text,
}: {
  icon: React.ReactNode
  text: string
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-white px-6 py-20 text-center">
      <div className="mb-4 flex size-14 items-center justify-center rounded-full bg-gray-50">
        {icon}
      </div>
      <p className="m-0 text-base font-medium text-gray-900">{text}</p>
    </div>
  )
}

function DateRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 text-sm sm:gap-8">
      <span className="shrink-0 text-start text-gray-500">{label}</span>
      <span className="min-w-0 text-end font-semibold tabular-nums text-gray-900">
        <span dir="ltr" className="inline-block">
          {value}
        </span>
      </span>
    </div>
  )
}

function LineItemsTable({
  invoice,
  totalsValid,
}: {
  invoice: InvoiceDetail
  totalsValid: boolean
}) {
  const { t } = useTranslation()
  const { line_items: items, client_view: clientView, financial } = invoice
  const showQuantities = clientView.quantities
  const showUnitPrices = clientView.unit_prices
  const showLineTotals = clientView.line_item_totals

  // Span all columns before the trailing amount column so values sit under TOTAL.
  const labelColSpan = (() => {
    if (showLineTotals) {
      return 1 + (showQuantities ? 1 : 0) + (showUnitPrices ? 1 : 0)
    }
    if (showUnitPrices) {
      return 1 + (showQuantities ? 1 : 0)
    }
    if (showQuantities) {
      return 1
    }
    return 0
  })()

  const colCount = 1 + (showQuantities ? 1 : 0) + (showUnitPrices ? 1 : 0) + (showLineTotals ? 1 : 0)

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

  const summaryRows: { label: string; value: string; emphasize?: boolean }[] =
    []
  if (totalsValid) {
    summaryRows.push({
      label: t('invoices.details.subtotal'),
      value: displayMoney(financial.subtotal_formatted, financial.subtotal),
    })
    if (financial.discount != null && financial.discount > 0) {
      summaryRows.push({
        label: t('invoices.details.discount'),
        value: `- ${displayMoney(
          financial.discount_formatted,
          financial.discount,
        )}`,
      })
    }
    if (financial.tax && financial.tax.amount > 0) {
      summaryRows.push({
        label: taxLabel,
        value: displayMoney(
          financial.tax.amount_formatted ?? financial.tax_formatted,
          financial.tax.amount,
        ),
      })
    }
    for (const [index, fee] of (financial.fees ?? []).entries()) {
      summaryRows.push({
        label: fee.label || `fee-${index}`,
        value: displayMoney(fee.amount_formatted, fee.amount),
      })
    }
    summaryRows.push({
      label: t('invoices.details.total'),
      value: displayMoney(financial.total_formatted, financial.total),
      emphasize: true,
    })
    if (showAccountBalance) {
      summaryRows.push({
        label: t('invoices.details.accountBalance'),
        value: displayMoney(
          financial.account_balance_formatted,
          financial.account_balance,
        ),
      })
    }
  }

  return (
    <div className="max-sm:overflow-x-auto">
      <table className="w-full border-collapse text-sm max-sm:min-w-[480px]">
        <thead>
          <tr className="border-b-2 border-gray-200">
            <th className="py-3 pe-4 text-start text-[11px] font-semibold uppercase tracking-[0.1em] text-gray-500">
              {t('invoices.details.productService')}
            </th>
            {showQuantities ? (
              <th className="w-16 px-2 py-3 text-center text-[11px] font-semibold uppercase tracking-[0.1em] text-gray-500">
                {t('invoices.details.qty')}
              </th>
            ) : null}
            {showUnitPrices ? (
              <th className="w-32 px-2 py-3 text-end text-[11px] font-semibold uppercase tracking-[0.1em] text-gray-500">
                {t('invoices.details.unitPrice')}
              </th>
            ) : null}
            {showLineTotals ? (
              <th className="w-32 ps-2 py-3 text-end text-[11px] font-semibold uppercase tracking-[0.1em] text-gray-500">
                {t('invoices.details.lineTotal')}
              </th>
            ) : null}
          </tr>
        </thead>
        <tbody>
          {items.length === 0 ? (
            <tr>
              <td colSpan={colCount} className="py-6 text-sm text-gray-500">
                {t('invoices.details.noLineItems')}
              </td>
            </tr>
          ) : (
            items.map((item) => (
              <LineItemRow
                key={item.id || item.name}
                item={item}
                showQuantities={showQuantities}
                showUnitPrices={showUnitPrices}
                showLineTotals={showLineTotals}
              />
            ))
          )}
        </tbody>
        <tfoot>
          {!totalsValid ? (
            <tr>
              <td colSpan={colCount} className="pt-5">
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm leading-relaxed text-red-800">
                  {t('invoices.details.totalsMismatch')}
                </div>
              </td>
            </tr>
          ) : labelColSpan === 0 ? (
            summaryRows.map((row, i) => (
              <tr key={`${row.label}-${i}`}>
                <td
                  className={`${i === 0 ? 'pt-5' : 'pt-2'} ${
                    row.emphasize ? 'border-t border-gray-200 pt-3' : ''
                  }`}
                >
                  <div className="ms-auto flex w-full max-w-[280px] items-baseline justify-between gap-6">
                    <span
                      className={`text-sm ${
                        row.emphasize
                          ? 'font-bold text-gray-900'
                          : 'font-normal text-gray-500'
                      }`}
                    >
                      {row.label}
                    </span>
                    <span
                      dir="ltr"
                      className={`text-sm tabular-nums ${
                        row.emphasize
                          ? 'font-bold text-gray-900'
                          : 'font-medium text-gray-900'
                      }`}
                    >
                      {row.value}
                    </span>
                  </div>
                </td>
              </tr>
            ))
          ) : (
            summaryRows.map((row, i) => (
              <SummaryTableRow
                key={`${row.label}-${i}`}
                label={row.label}
                value={row.value}
                labelColSpan={labelColSpan}
                emphasize={row.emphasize}
                isFirst={i === 0}
              />
            ))
          )}
        </tfoot>
      </table>
    </div>
  )
}

function SummaryTableRow({
  label,
  value,
  labelColSpan,
  emphasize = false,
  isFirst = false,
}: {
  label: string
  value: string
  labelColSpan: number
  emphasize?: boolean
  isFirst?: boolean
}) {
  return (
    <tr>
      <td
        colSpan={labelColSpan}
        className={`pe-4 text-end text-sm ${
          emphasize
            ? 'border-t border-gray-200 pt-3 font-bold text-gray-900'
            : isFirst
              ? 'pt-5 font-normal text-gray-500'
              : 'pt-2 font-normal text-gray-500'
        }`}
      >
        {label}
      </td>
      <td
        className={`ps-2 text-end text-sm tabular-nums ${
          emphasize
            ? 'border-t border-gray-200 pt-3 font-bold text-gray-900'
            : isFirst
              ? 'pt-5 font-medium text-gray-900'
              : 'pt-2 font-medium text-gray-900'
        }`}
      >
        <span dir="ltr" className="inline-block">
          {value}
        </span>
      </td>
    </tr>
  )
}

function LineItemRow({
  item,
  showQuantities,
  showUnitPrices,
  showLineTotals,
}: {
  item: InvoiceDetailLineItem
  showQuantities: boolean
  showUnitPrices: boolean
  showLineTotals: boolean
}) {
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
    <tr className="border-b border-gray-100 align-top transition-colors last:border-b-0 hover:bg-gray-50/50">
      <td className="py-4 pe-4">
        {item.service_date ? (
          <div className="mb-1 text-xs tabular-nums text-gray-400">
            {item.service_date}
          </div>
        ) : null}
        <div className="text-[15px] font-semibold text-gray-900">
          {item.name}
        </div>
        {item.description ? (
          <p className="m-0 mt-1 max-w-[52ch] whitespace-pre-wrap text-[13px] leading-relaxed text-gray-500">
            {item.description}
          </p>
        ) : null}
      </td>
      {showQuantities ? (
        <td className="px-2 py-4 text-center tabular-nums text-gray-700">
          {qtyDisplay}
        </td>
      ) : null}
      {showUnitPrices ? (
        <td className="px-2 py-4 text-end tabular-nums text-gray-700">
          <span dir="ltr" className="inline-block">
            {unitPriceDisplay}
          </span>
        </td>
      ) : null}
      {showLineTotals ? (
        <td className="ps-2 py-4 text-end font-semibold tabular-nums text-gray-900">
          <span dir="ltr" className="inline-block">
            {lineTotalDisplay}
          </span>
        </td>
      ) : null}
    </tr>
  )
}

