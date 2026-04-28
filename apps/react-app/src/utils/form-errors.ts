import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'

type BackendFieldErrors = Record<string, string | string[] | undefined>

interface BackendErrorData {
  errors?: BackendFieldErrors
  message?: string
  error?: string
}

interface BackendErrorResponse {
  response?: {
    data?: BackendErrorData & { data?: { errors?: BackendFieldErrors } }
  }
}

/**
 * When the API returns field errors at the root of `response.data` (not under `errors`),
 * e.g. `{ "phone_national_number": ["..."] }`, extract them for setError mapping.
 */
function getTopLevelFieldErrorsFromData(data: object): BackendFieldErrors | undefined {
  const out: BackendFieldErrors = {}
  for (const [k, v] of Object.entries(data)) {
    if (
      k === 'message' ||
      k === 'error' ||
      k === 'data' ||
      k === 'success' ||
      k === 'status' ||
      k === 'errors'
    ) {
      continue
    }
    if (typeof v === 'string' && v.length > 0) {
      out[k] = v
    } else if (Array.isArray(v) && v.length > 0 && typeof v[0] === 'string') {
      out[k] = v
    }
  }
  return Object.keys(out).length > 0 ? out : undefined
}

/**
 * Reads Laravel-style `errors` from `response.data.errors` or nested `response.data.data.errors`.
 * Also supports top-level `response.data` when it is a map of field → string | string[].
 */
export function getBackendValidationErrors(error: unknown): BackendFieldErrors | undefined {
  const e = error as BackendErrorResponse
  const data = e?.response?.data
  if (!data || typeof data !== 'object') return undefined
  const top = data.errors
  if (top != null && typeof top === 'object' && !Array.isArray(top)) {
    return top as BackendFieldErrors
  }
  const inner = data.data?.errors
  if (inner != null && typeof inner === 'object' && !Array.isArray(inner)) {
    return inner as BackendFieldErrors
  }
  return getTopLevelFieldErrorsFromData(data)
}

interface SetFormErrorsFromBackendParams<TFieldValues extends FieldValues> {
  error: unknown
  setError: UseFormSetError<TFieldValues>
  keyPrefixesToStrip?: string[]
  fieldMap?: Partial<Record<string, Path<TFieldValues>>>
  /** When true, API fields not present in fieldMap are silently ignored instead
   *  of being set on a phantom form field (which would block handleSubmit). */
  skipUnmappedFields?: boolean
}

function getFirstErrorMessage(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0]
  return value
}

function normalizeFieldKey(field: string, keyPrefixesToStrip: string[]): string {
  return keyPrefixesToStrip.reduce((acc, prefix) => {
    if (acc.startsWith(prefix)) return acc.slice(prefix.length)
    return acc
  }, field)
}

/**
 * Maps backend validation errors into react-hook-form field errors.
 * Returns true when at least one field error was applied.
 */
export function setFormErrorsFromBackend<TFieldValues extends FieldValues>({
  error,
  setError,
  keyPrefixesToStrip = [],
  fieldMap = {},
  skipUnmappedFields = false,
}: SetFormErrorsFromBackendParams<TFieldValues>): boolean {
  const apiErrors = getBackendValidationErrors(error)
  if (!apiErrors || typeof apiErrors !== 'object') return false

  let hasAppliedError = false

  Object.entries(apiErrors).forEach(([field, value]) => {
    const message = getFirstErrorMessage(value)
    if (!message) return

    const normalizedField = normalizeFieldKey(field, keyPrefixesToStrip)
    const mappedField = fieldMap[field] ?? fieldMap[normalizedField]

    if (mappedField === undefined) {
      if (skipUnmappedFields) return
      // Fallback: use the raw field name (preserves existing behaviour for
      // callers that rely on direct API-field → form-field name matching).
      setError(normalizedField as Path<TFieldValues>, { type: 'server', message })
    } else {
      setError(mappedField, { type: 'server', message })
    }
    hasAppliedError = true
  })

  return hasAppliedError
}

export interface SetFormErrorsFromBackendDetailedParams<TFieldValues extends FieldValues>
  extends SetFormErrorsFromBackendParams<TFieldValues> {
  /** Map dotted / indexed API keys (e.g. user_ids.0) to a form path. */
  fieldKeyResolver?: (apiKey: string) => Path<TFieldValues> | undefined
  /** Skip these keys entirely (no setError, not counted as unmapped). Caller handles them. */
  ignoreKeyPredicate?: (apiKey: string) => boolean
}

/**
 * Like setFormErrorsFromBackend but returns messages for API keys that were not
 * applied to the form (skipped or unknown), so callers can toast them.
 */
export function setFormErrorsFromBackendDetailed<TFieldValues extends FieldValues>({
  error,
  setError,
  keyPrefixesToStrip = [],
  fieldMap = {},
  skipUnmappedFields = false,
  fieldKeyResolver,
  ignoreKeyPredicate,
}: SetFormErrorsFromBackendDetailedParams<TFieldValues>): {
  applied: boolean
  unmappedMessages: string[]
} {
  const apiErrors = getBackendValidationErrors(error)
  if (!apiErrors || typeof apiErrors !== 'object') {
    return { applied: false, unmappedMessages: [] }
  }

  let hasAppliedError = false
  const unmappedMessages: string[] = []

  Object.entries(apiErrors).forEach(([field, value]) => {
    if (ignoreKeyPredicate?.(field)) return

    const message = getFirstErrorMessage(value)
    if (!message) return

    const normalizedField = normalizeFieldKey(field, keyPrefixesToStrip)
    const resolvedPath =
      fieldKeyResolver?.(field) ??
      fieldKeyResolver?.(normalizedField) ??
      fieldMap[field] ??
      fieldMap[normalizedField]

    if (resolvedPath !== undefined) {
      setError(resolvedPath, { type: 'server', message })
      hasAppliedError = true
      return
    }

    if (skipUnmappedFields) {
      unmappedMessages.push(message)
      return
    }

    setError(normalizedField as Path<TFieldValues>, { type: 'server', message })
    hasAppliedError = true
  })

  return { applied: hasAppliedError, unmappedMessages }
}

/**
 * Extracts a non-field backend message for toast/fallback scenarios.
 */
export function getBackendErrorMessage(error: unknown): string | undefined {
  const e = error as BackendErrorResponse
  const data = e?.response?.data
  if (!data || typeof data !== 'object') return undefined
  const msg = (data as BackendErrorData).message ?? (data as BackendErrorData).error
  if (typeof msg === 'string' && msg.length > 0) return msg
  const nested = (data as { data?: { message?: string } }).data?.message
  return typeof nested === 'string' ? nested : undefined
}

/** Matches contact.0.title, contacts.0.first_name, etc. */
const CONTACT_ERROR_KEY_REGEX = /^contacts?\.(\d+)\.(.+)$/

/**
 * Extracts contact validation errors (e.g. contact.0.title, contacts.1.email).
 * Returns Map: contactIndex -> { field -> message }.
 */
export function extractContactErrorsFromBackend(error: unknown): Map<
  number,
  Record<string, string>
> {
  const apiErrors = getBackendValidationErrors(error)
  if (!apiErrors || typeof apiErrors !== 'object') return new Map()

  const byIndex = new Map<number, Record<string, string>>()

  Object.entries(apiErrors).forEach(([field, value]) => {
    const message = Array.isArray(value) ? value[0] : value
    if (!message || typeof message !== 'string') return

    const match = field.match(CONTACT_ERROR_KEY_REGEX)
    if (!match) return

    const index = parseInt(match[1], 10)
    const fieldName = match[2]
    if (!Number.isFinite(index)) return

    const existing = byIndex.get(index) ?? {}
    existing[fieldName] = message
    byIndex.set(index, existing)
  })

  return byIndex
}

/**
 * Returns true if the given field key is a contact error (contact.N.field).
 */
export function isContactErrorKey(field: string): boolean {
  return CONTACT_ERROR_KEY_REGEX.test(field)
}

const PRODUCT_LINE_ERROR_KEY_REGEX =
  /^(?:products|products_and_services)\.(\d+)\./

/** First line index in Laravel-style `products.N.*` or `products_and_services.N.*` keys. */
export function getFirstProductErrorIndex(
  error: unknown,
): number | null {
  const apiErrors = getBackendValidationErrors(error)
  if (!apiErrors || typeof apiErrors !== 'object') return null
  for (const field of Object.keys(apiErrors)) {
    const m = field.match(PRODUCT_LINE_ERROR_KEY_REGEX)
    if (m) return parseInt(m[1], 10)
  }
  return null
}

/** Strip `products.{index}.` / `products_and_services.{index}.` prefix for the line-item modal. */
export function extractProductIndexFieldErrors(
  error: unknown,
  index: number,
): Record<string, string | string[]> | undefined {
  const apiErrors = getBackendValidationErrors(error)
  if (!apiErrors || typeof apiErrors !== 'object') return undefined
  const prefixes = [`products.${index}.`, `products_and_services.${index}.`]
  const out: Record<string, string | string[]> = {}
  Object.entries(apiErrors).forEach(([k, v]) => {
    if (v === undefined) return
    for (const prefix of prefixes) {
      if (!k.startsWith(prefix)) continue
      const sub = k.slice(prefix.length)
      out[sub] = v as string | string[]
      break
    }
  })
  return Object.keys(out).length ? out : undefined
}

/**
 * All validation messages per line index (`products.{i}.*` or `products_and_services.{i}.*`).
 */
export function extractProductErrorsByLineIndex(error: unknown): Map<number, string> {
  const apiErrors = getBackendValidationErrors(error)
  if (!apiErrors || typeof apiErrors !== 'object') return new Map()

  const messagesByIndex = new Map<number, string[]>()
  Object.entries(apiErrors).forEach(([key, value]) => {
    const m = key.match(PRODUCT_LINE_ERROR_KEY_REGEX)
    if (!m) return
    const idx = parseInt(m[1], 10)
    if (!Number.isFinite(idx)) return
    const msg = getFirstErrorMessage(value as string | string[] | undefined)
    if (!msg) return
    const list = messagesByIndex.get(idx) ?? []
    list.push(msg)
    messagesByIndex.set(idx, list)
  })

  const out = new Map<number, string>()
  messagesByIndex.forEach((msgs, idx) => {
    out.set(idx, [...new Set(msgs)].join(' '))
  })
  return out
}

/** Map API line index → `serviceItems[index].id` for stable card-level errors. */
export function mapProductErrorsToServiceItemIds(
  error: unknown,
  serviceItems: { id: string }[],
): Record<string, string> {
  const byLine = extractProductErrorsByLineIndex(error)
  const out: Record<string, string> = {}
  byLine.forEach((message, idx) => {
    const item = serviceItems[idx]
    if (item) out[item.id] = message
  })
  return out
}

/** Synthetic error object for passing flattened product field errors into a child form. */
export function wrapFieldErrorsAsAxiosShape(
  errors: Record<string, string | string[]>,
): { response: { data: { errors: Record<string, string | string[]> } } } {
  return { response: { data: { errors } } }
}

const NOTES_ERROR_KEY_REGEX = /^notes\.(\d+)\./

/** First note index in Laravel-style `notes.N.field` validation keys. */
export function getFirstNoteErrorIndex(error: unknown): number | null {
  const apiErrors = getBackendValidationErrors(error)
  if (!apiErrors || typeof apiErrors !== 'object') return null
  for (const field of Object.keys(apiErrors)) {
    const m = field.match(NOTES_ERROR_KEY_REGEX)
    if (m) return parseInt(m[1], 10)
  }
  return null
}

/** Strip `notes.{index}.` prefix for the note modal (details → content mapping there). */
export function extractNoteIndexFieldErrors(
  error: unknown,
  index: number,
): Record<string, string | string[]> | undefined {
  const apiErrors = getBackendValidationErrors(error)
  if (!apiErrors || typeof apiErrors !== 'object') return undefined
  const prefix = `notes.${index}.`
  const out: Record<string, string | string[]> = {}
  Object.entries(apiErrors).forEach(([k, v]) => {
    if (!k.startsWith(prefix)) return
    const sub = k.slice(prefix.length)
    if (v === undefined) return
    out[sub] = v as string | string[]
  })
  return Object.keys(out).length ? out : undefined
}

/** Matches address.0.street, addresses.0.city, etc. */
const ADDRESS_ERROR_KEY_REGEX = /^address(?:es)?\.(\d+)\.(.+)$/

/**
 * Extracts address validation errors (e.g. address.0.street, addresses.1.city).
 * Returns Map: addressIndex -> { field -> message }.
 */
export function extractAddressErrorsFromBackend(error: unknown): Map<
  number,
  Record<string, string>
> {
  const apiErrors = getBackendValidationErrors(error)
  if (!apiErrors || typeof apiErrors !== 'object') return new Map()

  const byIndex = new Map<number, Record<string, string>>()

  Object.entries(apiErrors).forEach(([field, value]) => {
    const message = Array.isArray(value) ? value[0] : value
    if (!message || typeof message !== 'string') return

    const match = field.match(ADDRESS_ERROR_KEY_REGEX)
    if (!match) return

    const index = parseInt(match[1], 10)
    const fieldName = match[2]
    if (!Number.isFinite(index)) return

    const existing = byIndex.get(index) ?? {}
    existing[fieldName] = message
    byIndex.set(index, existing)
  })

  return byIndex
}
