import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'

type BackendFieldErrors = Record<string, string | string[] | undefined>

interface BackendErrorData {
  errors?: BackendFieldErrors
  message?: string
  error?: string
}

interface BackendErrorResponse {
  response?: {
    data?: BackendErrorData
  }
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
  const e = error as BackendErrorResponse
  const apiErrors = e?.response?.data?.errors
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

/**
 * Extracts a non-field backend message for toast/fallback scenarios.
 */
export function getBackendErrorMessage(error: unknown): string | undefined {
  const e = error as BackendErrorResponse
  return e?.response?.data?.message ?? e?.response?.data?.error
}
