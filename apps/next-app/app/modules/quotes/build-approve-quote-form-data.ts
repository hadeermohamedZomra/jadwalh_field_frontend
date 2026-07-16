import type { ComputedFinancials, QuoteDetail } from './types'
import { roundMoney2 } from './types'

function appendIfPresent(
  formData: FormData,
  key: string,
  value: string | number | boolean | undefined | null,
): void {
  if (value == null || value === '') return
  formData.append(
    key,
    typeof value === 'boolean' ? (value ? '1' : '0') : String(value),
  )
}

function parseLineItemId(id: string): number | undefined {
  if (!/^\d+$/.test(id)) return undefined
  const n = Number(id)
  return Number.isFinite(n) && n > 0 ? n : undefined
}

export interface BuildApproveQuoteFormDataInput {
  quote: QuoteDetail
  selectedLineIds: Set<string>
  computedFinancials: ComputedFinancials
  signatureFile?: File | null
}

export function buildApproveQuoteFormData({
  quote,
  selectedLineIds,
  computedFinancials,
  signatureFile,
}: BuildApproveQuoteFormDataInput): FormData {
  const formData = new FormData()

  let productIndex = 0
  quote.line_items.forEach((item, sortOrder) => {
    const base = `products[${productIndex}]`
    const lineId = parseLineItemId(item.id)
    if (lineId != null) {
      formData.append(`${base}[id]`, String(lineId))
    }

    if (item.is_text) {
      formData.append(`${base}[name]`, item.name)
      formData.append(`${base}[is_text]`, '1')
      formData.append(`${base}[sort_order]`, String(sortOrder))
      productIndex += 1
      return
    }

    appendIfPresent(formData, `${base}[name]`, item.name)
    appendIfPresent(formData, `${base}[description]`, item.description ?? '')
    formData.append(`${base}[quantity]`, String(item.qty))
    formData.append(`${base}[unit_price]`, String(item.unit_price))
    formData.append(
      `${base}[total]`,
      String(roundMoney2(item.qty * item.unit_price)),
    )
    formData.append(`${base}[sort_order]`, String(sortOrder))

    if (item.is_optional) {
      formData.append(`${base}[is_optional]`, '1')
    }

    const isSelected = item.is_optional ? selectedLineIds.has(item.id) : true
    formData.append(`${base}[is_selected]`, isSelected ? '1' : '0')
    productIndex += 1
  })

  formData.append('sub_total', String(computedFinancials.subtotal))
  formData.append('total', String(computedFinancials.total))
  formData.append('balance', String(computedFinancials.total))
  formData.append('total_tax', String(computedFinancials.taxAmount))
  formData.append('total_discount', String(computedFinancials.discountValue))

  if (quote.financial.discount) {
    formData.append('discount_type', quote.financial.discount.type)
    if (quote.financial.discount.type === '1' && quote.financial.discount.rate != null) {
      formData.append('discount_value', String(quote.financial.discount.rate))
    } else {
      formData.append('discount_value', String(computedFinancials.discountValue))
    }
  }

  if (quote.deposit) {
    const deposit = quote.deposit
    appendIfPresent(formData, 'payment_schedule_mode', deposit.mode)
    appendIfPresent(formData, 'payment_schedule_value_type', '1')
    if (deposit.value != null) {
      appendIfPresent(formData, 'payment_schedule_value', deposit.value)
    }
    appendIfPresent(
      formData,
      'is_deposit_required',
      deposit.required,
    )

    const rows = deposit.schedule_rows ?? []
    rows.forEach((row, index) => {
      const base = `payment_schedule_rows[${index}]`
      appendIfPresent(formData, `${base}[description]`, row.description)
      appendIfPresent(formData, `${base}[value]`, row.value)
    })
  }

  if (signatureFile) {
    formData.append('signature', signatureFile, signatureFile.name)
  }

  return formData
}
