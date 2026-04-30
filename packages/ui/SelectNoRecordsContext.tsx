import { createContext, useContext } from 'react'
import { useIntl } from 'react-intl'

/**
 * Context for the "no records" message used by SyncfusionSelect (and other select components).
 * Provide this from the app (inside IntlProvider) with the localized message so it works
 * in all environments (including production/builds where react-intl context can be lost).
 */
export const SelectNoRecordsContext = createContext<string | undefined>(undefined)

export function useSelectNoRecordsMessage(): string {
  const message = useContext(SelectNoRecordsContext)
  const { formatMessage } = useIntl()
  return message ?? formatMessage({ id: "common.noRecords" })
}

export function useSelectPlaceholder(): string {
  const { formatMessage } = useIntl()
  return formatMessage({ id: "selectPlaceholder" })
}
