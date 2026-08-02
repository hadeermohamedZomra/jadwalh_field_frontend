import type { StatusBadgeStatus } from "@jadwalh-field/ui";

export interface QuoteApiRow {
  uuid: string;
  quote_number: number;
  status_key: number;
  status_value: string;
  title: string;
  creation_date: string;
  address: {
    street: string;
    city: string;
    province: string;
  };
  total_amount: string;
}

export interface Quote {
  id: string;
  title: string;
  clientName: string;
  location?: string;
  street?: string;
  city?: string;
  province?: string;
  status: StatusBadgeStatus;
  statusValue: string;
  statusKey: number;
  statusLabel: string;
  createdAt: string;
  code?: string;
  amount?: string;
}

export interface QuotesFilters {
  date?: string;
  status?: string;
  search?: string;
}

export interface QuoteDetailLineItem {
  id: string
  name: string
  description?: string
  qty: number
  unit_price: number
  line_total: number
  is_optional: boolean
  is_selected: boolean
  is_text: boolean
  images?: { url: string; name: string }[]
}

export interface QuoteDetailDiscount {
  type: '1' | '2'
  rate?: number
  amount: number
}

export interface QuoteDetailTax {
  rate: number
  amount: number
}

export interface QuoteTaxDetailsItem {
  id: number
  name: string
  rate: number
  value: number
}

/** Snapshot of quote tax / tax group from show API (`tax_details` / `tax_json`). */
export interface QuoteTaxDetails {
  is_group: boolean
  id: number
  name: string
  rate: number
  value: number
  items: QuoteTaxDetailsItem[]
}

export interface QuoteDetailFinancial {
  subtotal: number
  discount?: QuoteDetailDiscount
  tax?: QuoteDetailTax
  total: number
}

export interface QuoteClientView {
  quantities: boolean
  unit_prices: boolean
  line_item_totals: boolean
  quote_total: boolean
}

export interface PaymentScheduleRow {
  value: number
  monetary_value: number
  description?: string
}

export interface QuoteDetailSignature {
  image_url: string
  date: string
}

export interface QuoteDetail {
  uuid: string
  quote_number: number
  status_key: number
  status_value: string
  title?: string
  client: {
    title: { key: number; value: string }
    full_name: string
    address: string
    email: string
  }
  sent_at?: string
  approved_at?: string
  intro?: {
    image?: string
    title?: string
    description?: string
  }
  client_message?: string
  contract_disclaimer?: string
  images?: { url: string; name: string }[]
  attachments?: { url: string; name: string; size?: string }[]
  line_items: QuoteDetailLineItem[]
  financial: QuoteDetailFinancial
  tax_details?: QuoteTaxDetails
  client_view: QuoteClientView
  deposit?: {
    /** From API `is_deposit_required` — deposit badge / notice only. */
    required: boolean
    /** `1` = deposit only, `2` = payment schedule. */
    mode: string
    /** `1` = percentage, `2` = fixed amount. */
    value_type?: string
    value?: number
    monetary_value?: number
    /** First payment description (`payment_schedule_description`). */
    description?: string
    schedule_rows?: PaymentScheduleRow[]
  }
  signature?: QuoteDetailSignature
}

/** Quote status_key: 1 Draft · 2 Awaiting · 3 Changes requested · 4 Approved · 5 Converted · 6 Archived */
export const QUOTE_STATUS_KEY = {
  Draft: 1,
  AwaitingResponse: 2,
  ChangesRequested: 3,
  Approved: 4,
  Converted: 5,
  Archived: 6,
} as const

const QUOTE_STATUS_LABEL_TO_KEY: Record<string, number> = {
  draft: 1,
  مسودة: 1,
  'awaiting response': 2,
  awaiting_response: 2,
  awaitingresponse: 2,
  sent: 2,
  'بانتظار الرد': 2,
  'changes requested': 3,
  changes_requested: 3,
  changesrequested: 3,
  'التغييرات المطلوبة': 3,
  approved: 4,
  accepted: 4,
  موافقة: 4,
  converted: 5,
  'تم التحويل': 5,
  archived: 6,
  declined: 6,
  مؤرشف: 6,
}

export function resolveQuoteStatusKey(input: {
  status_key?: unknown
  status?: unknown
  status_value?: unknown
}): number {
  const fromKey = coerceNum(input.status_key)
  if (fromKey >= 1 && fromKey <= 6) return fromKey

  // Client-hub show API: `status: { key, value }`
  const statusObj = asRecord(input.status)
  if (statusObj) {
    const nestedKey = coerceNum(statusObj.key ?? statusObj.status_key)
    if (nestedKey >= 1 && nestedKey <= 6) return nestedKey

    const nestedLabel = coerceStr(statusObj.value ?? statusObj.status_value)
    if (nestedLabel) {
      const fromNestedLabel = resolveQuoteStatusKeyFromLabel(nestedLabel)
      if (fromNestedLabel != null) return fromNestedLabel
    }
  }

  for (const raw of [input.status, input.status_value]) {
    if (typeof raw !== 'string' || !raw.trim()) continue
    const fromLabel = resolveQuoteStatusKeyFromLabel(raw.trim())
    if (fromLabel != null) return fromLabel
  }

  return QUOTE_STATUS_KEY.Draft
}

function resolveQuoteStatusKeyFromLabel(trimmed: string): number | null {
  if (trimmed in QUOTE_STATUS_LABEL_TO_KEY) {
    return QUOTE_STATUS_LABEL_TO_KEY[trimmed]!
  }
  const normalized = trimmed.toLowerCase().replace(/_/g, ' ')
  const compact = normalized.replace(/\s+/g, '')
  if (normalized in QUOTE_STATUS_LABEL_TO_KEY) {
    return QUOTE_STATUS_LABEL_TO_KEY[normalized]!
  }
  if (compact in QUOTE_STATUS_LABEL_TO_KEY) {
    return QUOTE_STATUS_LABEL_TO_KEY[compact]!
  }
  return null
}

/** Resolves display label from flat or nested `{ key, value }` status. */
export function resolveQuoteStatusValue(input: {
  status?: unknown
  status_value?: unknown
}): string {
  const fromFlat = coerceStr(input.status_value)
  if (fromFlat) return fromFlat

  const statusObj = asRecord(input.status)
  if (statusObj) {
    return coerceStr(statusObj.value ?? statusObj.status_value) ?? ''
  }

  return coerceStr(input.status) ?? ''
}

export function quoteStatusI18nKey(statusKey: number): string {
  switch (statusKey) {
    case QUOTE_STATUS_KEY.AwaitingResponse:
      return 'quotes.details.statusAwaitingResponse'
    case QUOTE_STATUS_KEY.ChangesRequested:
      return 'quotes.details.statusChangesRequested'
    case QUOTE_STATUS_KEY.Approved:
      return 'quotes.details.statusApproved'
    case QUOTE_STATUS_KEY.Converted:
      return 'quotes.details.statusConverted'
    case QUOTE_STATUS_KEY.Archived:
      return 'quotes.details.statusArchived'
    case QUOTE_STATUS_KEY.Draft:
    default:
      return 'quotes.details.statusDraft'
  }
}

export interface ComputedFinancials {
  subtotal: number
  discountValue: number
  afterDiscount: number
  taxAmount: number
  total: number
}

export function roundMoney2(n: number): number {
  return Math.round(n * 100) / 100
}

export function computeQuoteFinancials(
  lineItems: QuoteDetailLineItem[],
  selectedIds: Set<string>,
  financial: QuoteDetailFinancial,
): ComputedFinancials {
  const subtotal = lineItems.reduce((sum, item) => {
    if (item.is_text) return sum
    if (item.is_optional && !selectedIds.has(item.id)) return sum
    return sum + item.qty * item.unit_price
  }, 0)

  const roundedSubtotal = roundMoney2(subtotal)

  let discountValue = 0
  if (financial.discount) {
    if (financial.discount.type === '1' && financial.discount.rate) {
      discountValue = roundMoney2((roundedSubtotal * financial.discount.rate) / 100)
    } else {
      discountValue = roundMoney2(financial.discount.amount)
    }
  }

  const afterDiscount = roundMoney2(roundedSubtotal - discountValue)

  let taxAmount = 0
  if (financial.tax) {
    if (financial.tax.rate > 0) {
      taxAmount = roundMoney2(afterDiscount * (financial.tax.rate / 100))
    } else if (financial.tax.amount > 0 && financial.subtotal > 0) {
      // API sent absolute tax; scale with subtotal change when rates are absent
      const ratio = roundedSubtotal / financial.subtotal
      taxAmount = roundMoney2(financial.tax.amount * ratio)
    }
  }

  const total = roundMoney2(afterDiscount + taxAmount)

  return { subtotal: roundedSubtotal, discountValue, afterDiscount, taxAmount, total }
}

function coerceNum(v: unknown): number {
  if (typeof v === 'number' && Number.isFinite(v)) return v
  if (typeof v === 'string') {
    const n = Number(v)
    return Number.isFinite(n) ? n : 0
  }
  return 0
}

function coerceBool(v: unknown): boolean {
  if (typeof v === 'boolean') return v
  if (typeof v === 'number') return v === 1
  if (typeof v === 'string') return v === '1' || v === 'true'
  return false
}

function coerceStr(v: unknown): string | undefined {
  if (typeof v === 'string' && v.trim()) return v.trim()
  return undefined
}

function asRecord(v: unknown): Record<string, unknown> | null {
  return v && typeof v === 'object' && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : null
}

function positiveInt(v: unknown): number | null {
  const n = coerceNum(v)
  if (!Number.isFinite(n) || n <= 0) return null
  const truncated = Math.trunc(n)
  return truncated > 0 ? truncated : null
}

function mapQuoteTaxDetails(raw: Record<string, unknown>): QuoteTaxDetails | undefined {
  const nested =
    asRecord(raw.tax_details) ??
    asRecord(raw.tax_json) ??
    asRecord(raw.taxJson) ??
    asRecord(raw.tax)
  if (!nested) return undefined

  const id = positiveInt(nested.id)
  if (id == null) return undefined

  const items: QuoteTaxDetailsItem[] = []
  if (Array.isArray(nested.items)) {
    for (const item of nested.items) {
      const row = asRecord(item)
      const itemId = row ? positiveInt(row.id) : null
      if (row == null || itemId == null) continue
      items.push({
        id: itemId,
        name: coerceStr(row.name) ?? '',
        rate: coerceNum(row.rate),
        value: coerceNum(row.value),
      })
    }
  }

  const isGroup = coerceBool(nested.is_group)
  return {
    is_group: isGroup,
    id,
    name: coerceStr(nested.name) ?? '',
    rate: coerceNum(nested.rate),
    value: coerceNum(nested.value),
    items: isGroup ? items : [],
  }
}

/**
 * Rebuilds `tax_details` so `value` / item values match the recomputed `totalTax`.
 * Group members are scaled by their share of the original group value (or by rate).
 */
export function scaleQuoteTaxDetails(
  taxDetails: QuoteTaxDetails,
  totalTax: number,
): QuoteTaxDetails {
  const normalizedTax = Math.max(0, roundMoney2(totalTax))
  const effectiveRate = taxDetails.rate > 0 ? taxDetails.rate : 0

  if (taxDetails.is_group && taxDetails.items.length > 0) {
    const baseTotal =
      taxDetails.value > 0
        ? taxDetails.value
        : taxDetails.items.reduce((sum, item) => sum + item.value, 0)
    const rateSum = taxDetails.items.reduce((sum, item) => sum + item.rate, 0)

    const items: QuoteTaxDetailsItem[] = []
    let allocated = 0
    for (let i = 0; i < taxDetails.items.length; i++) {
      const item = taxDetails.items[i]!
      const isLast = i === taxDetails.items.length - 1
      let value: number
      if (isLast) {
        value = roundMoney2(normalizedTax - allocated)
      } else if (baseTotal > 0) {
        value = roundMoney2(normalizedTax * (item.value / baseTotal))
      } else if (rateSum > 0) {
        value = roundMoney2(normalizedTax * (item.rate / rateSum))
      } else {
        value = 0
      }
      allocated = roundMoney2(allocated + value)
      items.push({ ...item, value })
    }

    return {
      ...taxDetails,
      rate: effectiveRate || taxDetails.rate,
      value: normalizedTax,
      items,
    }
  }

  return {
    ...taxDetails,
    rate: effectiveRate || taxDetails.rate,
    value: normalizedTax,
    items: [],
  }
}

function formatAddress(raw: unknown): string {
  if (typeof raw === 'string') return raw.trim()
  if (!raw || typeof raw !== 'object') return ''
  const a = raw as Record<string, unknown>
  return [a.street, a.city, a.province].map(coerceStr).filter(Boolean).join(', ')
}

const DEFAULT_QUOTE_CLIENT_VIEW: QuoteClientView = {
  quantities: true,
  unit_prices: true,
  line_item_totals: true,
  quote_total: true,
}

function pickClientViewBool(v: unknown, fallback: boolean): boolean {
  if (typeof v === 'boolean') return v
  if (v === 1 || v === '1' || v === true || v === 'true') return true
  if (v === 0 || v === '0' || v === false || v === 'false') return false
  return fallback
}

function mapQuoteClientView(raw: unknown): QuoteClientView {
  if (raw == null || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ...DEFAULT_QUOTE_CLIENT_VIEW }
  }
  const o = raw as Record<string, unknown>
  const d = DEFAULT_QUOTE_CLIENT_VIEW
  return {
    quantities: pickClientViewBool(o.quantities, d.quantities),
    unit_prices: pickClientViewBool(o.unit_prices ?? o.unitPrices, d.unit_prices),
    line_item_totals: pickClientViewBool(
      o.line_item_totals ?? o.lineTotals,
      d.line_item_totals,
    ),
    quote_total: pickClientViewBool(o.quote_total ?? o.quoteTotals, d.quote_total),
  }
}

function readMediaUrl(raw: unknown): string | undefined {
  if (typeof raw === 'string' && raw.trim()) return raw.trim()
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined
  const o = raw as Record<string, unknown>
  return coerceStr(
    o.url ?? o.src ?? o.file_url ?? o.path ?? o.image_url ?? o.full_url,
  )
}

function mapMediaImageEntry(
  raw: unknown,
  fallbackName = 'image',
): { url: string; name: string } | null {
  if (typeof raw === 'string') {
    const url = raw.trim()
    if (!url) return null
    return {
      url,
      name: url.split('/').filter(Boolean).pop() || fallbackName,
    }
  }
  const record = asRecord(raw)
  if (!record) return null
  const url =
    readMediaUrl(record) ??
    coerceStr(record.image_url) ??
    coerceStr(record.src)
  if (!url) return null
  return {
    url,
    name:
      coerceStr(record.name ?? record.image_name) ??
      url.split('/').filter(Boolean).pop() ??
      fallbackName,
  }
}

/**
 * Normalize line-item product/service images from client-hub quote API shapes.
 * Mirrors react-app hydrate: arrays (`images` / `product_attachments` / `attachments`)
 * then singular `image_url` / `image_file` / `image`, including nested product objects.
 */
function mapLineItemImages(
  item: Record<string, unknown>,
): { url: string; name: string }[] {
  const fromArrays: { url: string; name: string }[] = []
  for (const key of ['images', 'product_attachments', 'attachments'] as const) {
    const list = item[key]
    if (!Array.isArray(list)) continue
    for (const entry of list) {
      const mapped = mapMediaImageEntry(entry)
      if (mapped) fromArrays.push(mapped)
    }
  }
  if (fromArrays.length > 0) return fromArrays

  const sources: Record<string, unknown>[] = [item]
  const nested =
    asRecord(item.product) ??
    asRecord(item.product_service) ??
    asRecord(item.service) ??
    asRecord(item.products_and_services)
  if (nested) sources.push(nested)

  for (const source of sources) {
    const imageUrl = coerceStr(source.image_url)
    if (imageUrl) {
      return [
        {
          url: imageUrl,
          name:
            coerceStr(source.image_name) ??
            imageUrl.split('/').filter(Boolean).pop() ??
            'image',
        },
      ]
    }

    const imageFile = asRecord(source.image_file)
    if (imageFile) {
      const fromFile = mapMediaImageEntry(imageFile)
      if (fromFile) return [fromFile]
    }

    const fromImage = mapMediaImageEntry(source.image)
    if (fromImage) return [fromImage]
  }

  return []
}

function mapQuoteIntroduction(
  raw: Record<string, unknown>,
): QuoteDetail['intro'] {
  const introRaw = raw.introduction ?? raw.intro
  if (introRaw == null) return undefined

  if (typeof introRaw === 'string') {
    const description = introRaw.trim()
    return description ? { description } : undefined
  }

  if (typeof introRaw !== 'object' || Array.isArray(introRaw)) return undefined

  const intro = introRaw as Record<string, unknown>
  const title = coerceStr(intro.title)
  const description = coerceStr(intro.description)
  const image =
    readMediaUrl(intro.image) ??
    coerceStr(intro.image_url) ??
    readMediaUrl(intro.introduction_image)

  if (!title && !description && !image) return undefined
  return { title, description, image }
}

export function mapQuoteDetail(raw: Record<string, unknown>): QuoteDetail {
  const clientStr = typeof raw.client === 'string' ? raw.client : undefined
  const clientRaw = (typeof raw.client === 'object' && raw.client ? raw.client : {}) as Record<string, unknown>
  const addressFromClient = formatAddress(clientRaw.address)
  const addressFromRoot = formatAddress(raw.address)

  const depositRaw = (raw.deposit ?? {}) as Record<string, unknown>
  const scheduleRowsRaw = (depositRaw.rows ?? depositRaw.payment_schedule_rows ?? depositRaw.schedule_rows ?? []) as Record<string, unknown>[]
  const approvedAt = coerceStr(
    raw.approved_at ?? raw.approved_on ?? raw.signature_date ?? raw.signed_at,
  )
  const signature = mapQuoteSignature(raw.signature, approvedAt)
  const rawLineItems = (raw.line_items ?? raw.items ?? raw.products ?? raw.services ?? []) as Record<string, unknown>[]

  const rawDiscount =
    'discount' in raw && raw.discount != null
      ? coerceNum(raw.discount)
      : 'total_discount' in raw && raw.total_discount != null
        ? coerceNum(raw.total_discount)
        : undefined
  const taxDetails = mapQuoteTaxDetails(raw)
  const rawTaxAmount =
    taxDetails != null && taxDetails.value > 0
      ? taxDetails.value
      : 'total_tax' in raw && raw.total_tax != null
        ? coerceNum(raw.total_tax)
        : 'tax' in raw && raw.tax != null
          ? coerceNum(raw.tax)
          : undefined
  const statusKey = resolveQuoteStatusKey({
    status_key: raw.status_key,
    status: raw.status,
    status_value: raw.status_value,
  })
  const statusValue = resolveQuoteStatusValue({
    status: raw.status,
    status_value: raw.status_value,
  })

  return {
    uuid: coerceStr(raw.uuid) ?? '',
    quote_number: coerceNum(raw.quote_number ?? raw.number),
    status_key: statusKey,
    status_value: statusValue,
    title: coerceStr(raw.title),
    client: {
      title: {
        key: coerceNum((clientRaw.title as Record<string, unknown>)?.key ?? clientRaw.title_key),
        value: coerceStr((clientRaw.title as Record<string, unknown>)?.value ?? clientRaw.title_value) ?? '',
      },
      full_name:
        clientStr ??
        coerceStr(
          clientRaw.full_name ??
            clientRaw.fullName ??
            `${clientRaw.first_name ?? ''} ${clientRaw.last_name ?? ''}`,
        ) ??
        '',
      address: addressFromRoot || addressFromClient,
      email: coerceStr(clientRaw.email ?? raw.email) ?? '',
    },
    sent_at: coerceStr(raw.sent_at ?? raw.send_at ?? raw.sent_on ?? raw.sent_date),
    approved_at: approvedAt,
    intro: mapQuoteIntroduction(raw),
    client_message: coerceStr(raw.client_message ?? raw.clientMessage ?? raw.message),
    contract_disclaimer: coerceStr(raw.contract_disclaimer ?? raw.disclaimer ?? raw.terms),
    images: ((raw.images ?? []) as Record<string, unknown>[]).map((img) => ({
      url: coerceStr(img.url ?? img.src) ?? '',
      name: coerceStr(img.name) ?? '',
    })),
    attachments: ((raw.attachments ?? raw.files ?? []) as Record<string, unknown>[]).map((a) => ({
      url: coerceStr(a.url ?? a.src) ?? '',
      name: coerceStr(a.name) ?? '',
      size: coerceStr(a.size),
    })),
    line_items: rawLineItems.map((item: Record<string, unknown>) => ({
      id: String(item.id ?? item.uuid ?? ''),
      name: coerceStr(item.name ?? item.title ?? item.product_name) ?? '',
      description: coerceStr(item.description),
      qty: coerceNum(item.qty ?? item.quantity),
      unit_price: coerceNum(item.unit_price ?? item.unitPrice ?? item.unit_cost ?? item.cost),
      line_total: coerceNum(item.line_total ?? item.lineTotal ?? item.total),
      is_optional: coerceBool(item.is_optional ?? item.optional),
      is_selected: coerceBool(item.is_optional ?? item.optional)
        ? coerceBool(item.is_selected ?? item.selected)
        : true,
      is_text: coerceBool(item.is_text ?? item.text_only ?? item.text),
      images: mapLineItemImages(item),
    })),
    financial: {
      subtotal: coerceNum(raw.subtotal ?? raw.sub_total),
      discount:
        rawDiscount != null && rawDiscount > 0
          ? { type: '2' as const, amount: rawDiscount }
          : undefined,
      tax:
        taxDetails != null && (taxDetails.rate > 0 || (rawTaxAmount ?? 0) > 0)
          ? {
              rate: taxDetails.rate,
              amount: rawTaxAmount ?? taxDetails.value,
            }
          : rawTaxAmount != null && rawTaxAmount > 0
            ? { rate: 0, amount: rawTaxAmount }
            : undefined,
      total: coerceNum(raw.total ?? raw.total_amount),
    },
    tax_details: taxDetails,
    client_view: mapQuoteClientView(raw.client_view ?? raw.clientView),
    deposit:
      depositRaw.payment_schedule_mode != null ||
      depositRaw.is_deposit_required != null ||
      depositRaw.monetary_value != null ||
      depositRaw.payment_schedule_value != null
        ? {
            required: coerceBool(depositRaw.is_deposit_required),
            mode:
              coerceStr(depositRaw.mode ?? depositRaw.payment_schedule_mode) ??
              '1',
            value_type: coerceStr(
              depositRaw.value_type ??
                depositRaw.payment_schedule_value_type ??
                depositRaw.paymentScheduleValueType,
            ),
            value: coerceNum(
              depositRaw.value ??
                depositRaw.payment_schedule_value ??
                depositRaw.deposit_value,
            ),
            monetary_value: coerceNum(
              depositRaw.monetary_value ??
                depositRaw.monetaryValue ??
                depositRaw.deposit_amount,
            ),
            description: coerceStr(
              depositRaw.payment_schedule_description ??
                depositRaw.description ??
                depositRaw.paymentScheduleDescription,
            ),
            schedule_rows: Array.isArray(scheduleRowsRaw)
              ? scheduleRowsRaw.map((row: Record<string, unknown>) => ({
                  value: coerceNum(row.value ?? row.percent),
                  monetary_value: coerceNum(
                    row.monetary_value ?? row.monetaryValue ?? row.amount,
                  ),
                  description: coerceStr(row.description ?? row.label),
                }))
              : [],
          }
        : undefined,
    signature,
  }
}

function mapQuoteSignature(
  raw: unknown,
  approvedAt?: string,
): QuoteDetailSignature | undefined {
  if (typeof raw === 'string' && raw.trim()) {
    return {
      image_url: raw.trim(),
      date: approvedAt ?? '',
    }
  }

  const signatureRaw = asRecord(raw)
  if (!signatureRaw) return undefined

  const imageUrl = coerceStr(
    signatureRaw.image_url ??
      signatureRaw.image ??
      signatureRaw.url ??
      signatureRaw.src ??
      signatureRaw.path,
  )
  if (!imageUrl) return undefined

  return {
    image_url: imageUrl,
    date:
      coerceStr(
        signatureRaw.date ??
          signatureRaw.signed_at ??
          signatureRaw.approved_at,
      ) ??
      approvedAt ??
      '',
  }
}
