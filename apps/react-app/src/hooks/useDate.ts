import { useIntl } from 'react-intl'
import { useDate as useDateBase } from '@jadwalh-field/hooks'

/**
 * Custom hook for date operations with React Intl locale support
 */
export function useDate() {
  const intl = useIntl()
  const locale = intl.locale as 'en' | 'ar'
  return useDateBase({ locale })
}
