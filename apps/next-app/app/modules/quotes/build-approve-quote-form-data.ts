import type { ComputedFinancials, QuoteDetail, QuoteTaxDetails } from './types'
import { roundMoney2, scaleQuoteTaxDetails } from './types'

function formatMoney2(n: number): string {
  return roundMoney2(n).toFixed(2)
}

function parseLineItemId(id: string): number | undefined {
  if (!/^\d+$/.test(id)) return undefined
  const n = Number(id)
  return Number.isFinite(n) && n > 0 ? n : undefined
}

function appendTaxDetailsToFormData(
  formData: FormData,
  tax: QuoteTaxDetails,
): void {
  formData.append('tax_details[is_group]', tax.is_group ? '1' : '0')
  formData.append('tax_details[id]', String(tax.id))
  formData.append('tax_details[name]', tax.name)
  formData.append('tax_details[rate]', String(tax.rate))
  formData.append('tax_details[value]', formatMoney2(tax.value))

  tax.items.forEach((item, index) => {
    const base = `tax_details[items][${index}]`
    formData.append(`${base}[id]`, String(item.id))
    formData.append(`${base}[name]`, item.name)
    formData.append(`${base}[rate]`, String(item.rate))
    formData.append(`${base}[value]`, formatMoney2(item.value))
  })
}

export interface BuildApproveQuoteFormDataInput {
  quote: QuoteDetail
  selectedLineIds: Set<string>
  computedFinancials: ComputedFinancials
  signatureFile?: File | null
}

/**
 * Approve payload (FormData) matches:
 * line_items[{id, is_selected}], subtotal, total_discount, total_tax,
 * total, balance, tax_details{...}, signature
 */
export function buildApproveQuoteFormData({
  quote,
  selectedLineIds,
  computedFinancials,
  signatureFile,
}: BuildApproveQuoteFormDataInput): FormData {
  const formData = new FormData()

  let lineIndex = 0
  quote.line_items.forEach((item) => {
    if (item.is_text) return

    const lineId = parseLineItemId(item.id)
    if (lineId == null) return

    const isSelected = item.is_optional ? selectedLineIds.has(item.id) : true
    const base = `line_items[${lineIndex}]`
    formData.append(`${base}[id]`, String(lineId))
    formData.append(`${base}[is_selected]`, isSelected ? '1' : '0')
    lineIndex += 1
  })

  formData.append('subtotal', formatMoney2(computedFinancials.subtotal))
  formData.append('total_discount', formatMoney2(computedFinancials.discountValue))
  formData.append('total_tax', formatMoney2(computedFinancials.taxAmount))
  formData.append('total', formatMoney2(computedFinancials.total))
  formData.append('balance', formatMoney2(computedFinancials.total))

  if (quote.tax_details) {
    appendTaxDetailsToFormData(
      formData,
      scaleQuoteTaxDetails(quote.tax_details, computedFinancials.taxAmount),
    )
  }

  if (signatureFile) {
    formData.append('signature', signatureFile, signatureFile.name)
  }

  return formData
}
