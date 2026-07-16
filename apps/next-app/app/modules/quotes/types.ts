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
  client_view: QuoteClientView
  deposit?: {
    required: boolean
    mode: string
    value?: number
    monetary_value?: number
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

  for (const raw of [input.status, input.status_value]) {
    if (typeof raw !== 'string' || !raw.trim()) continue
    const trimmed = raw.trim()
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
  }

  return QUOTE_STATUS_KEY.Draft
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

function formatAddress(raw: unknown): string {
  if (typeof raw === 'string') return raw.trim()
  if (!raw || typeof raw !== 'object') return ''
  const a = raw as Record<string, unknown>
  return [a.street, a.city, a.province].map(coerceStr).filter(Boolean).join(', ')
}

export function mapQuoteDetail(raw: Record<string, unknown>): QuoteDetail {
  const clientStr = typeof raw.client === 'string' ? raw.client : undefined
  const clientRaw = (typeof raw.client === 'object' && raw.client ? raw.client : {}) as Record<string, unknown>
  const addressFromClient = formatAddress(clientRaw.address)
  const addressFromRoot = formatAddress(raw.address)

  const depositRaw = (raw.deposit ?? {}) as Record<string, unknown>
  const scheduleRowsRaw = (depositRaw.rows ?? depositRaw.payment_schedule_rows ?? depositRaw.schedule_rows ?? []) as Record<string, unknown>[]
  const signatureRaw =
    raw.signature && typeof raw.signature === 'object'
      ? (raw.signature as Record<string, unknown>)
      : {}
  const rawLineItems = (raw.line_items ?? raw.items ?? raw.products ?? raw.services ?? []) as Record<string, unknown>[]

  const rawDiscount = 'discount' in raw && raw.discount != null ? coerceNum(raw.discount) : undefined
  const rawTax = 'tax' in raw && raw.tax != null ? coerceNum(raw.tax) : undefined
  const statusKey = resolveQuoteStatusKey({
    status_key: raw.status_key,
    status: raw.status,
    status_value: raw.status_value,
  })

  return {
    uuid: coerceStr(raw.uuid) ?? '',
    quote_number: coerceNum(raw.quote_number ?? raw.number),
    status_key: statusKey,
    status_value: coerceStr(raw.status_value ?? raw.status) ?? '',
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
    approved_at: coerceStr(raw.approved_at ?? raw.approved_on ?? raw.signature_date),
    intro: raw.intro
      ? {
          image: coerceStr((raw.intro as Record<string, unknown>).image),
          title: coerceStr((raw.intro as Record<string, unknown>).title),
          description: coerceStr((raw.intro as Record<string, unknown>).description),
        }
      : undefined,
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
      images: ((item.images ?? []) as Record<string, unknown>[])
        .map((img) => ({
          url: coerceStr(img.url ?? img.src) ?? '',
          name: coerceStr(img.name) ?? '',
        }))
        .filter((i) => i.url),
    })),
    financial: {
      subtotal: coerceNum(raw.subtotal),
      discount:
        rawDiscount != null && rawDiscount > 0
          ? { type: '2' as const, amount: rawDiscount }
          : undefined,
      tax:
        rawTax != null && rawTax > 0
          ? { rate: 0, amount: rawTax }
          : undefined,
      total: coerceNum(raw.total ?? raw.total_amount),
    },
    client_view: {
      quantities: true,
      unit_prices: true,
      line_item_totals: true,
      quote_total: true,
    },
    deposit:
      depositRaw.payment_schedule_mode || depositRaw.is_deposit_required
        ? {
            required:
              depositRaw.is_deposit_required === true ||
              depositRaw.is_deposit_required === 1 ||
              depositRaw.payment_schedule_mode === '1',
            mode: coerceStr(depositRaw.mode ?? depositRaw.payment_schedule_mode ?? '1') ?? '1',
            value: coerceNum(
              depositRaw.value ?? depositRaw.payment_schedule_value ?? depositRaw.deposit_value,
            ),
            monetary_value: coerceNum(
              depositRaw.monetary_value ?? depositRaw.monetaryValue ?? depositRaw.deposit_amount,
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
    signature:
      signatureRaw.image_url || signatureRaw.image || signatureRaw.url
        ? {
            image_url:
              coerceStr(signatureRaw.image_url ?? signatureRaw.image ?? signatureRaw.url) ?? '',
            date:
              coerceStr(signatureRaw.date ?? signatureRaw.signed_at ?? raw.approved_at) ?? '',
          }
        : undefined,
  }
}
