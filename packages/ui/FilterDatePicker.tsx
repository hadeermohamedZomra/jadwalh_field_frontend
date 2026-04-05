import { DatePickerComponent } from '@syncfusion/ej2-react-calendars'
import type { ChangedEventArgs } from '@syncfusion/ej2-react-calendars'
import { FiX } from 'react-icons/fi'
import { useIntl } from 'react-intl'

export interface FilterDatePickerProps {
  value?: string
  onChange?: (value: string) => void
  placeholder?: string
  /**
   * Date format for Syncfusion display.
   * When omitted, uses dd/MM/yyyy for Arabic and MM/dd/yyyy for English.
   */
  format?: string
  className?: string
}

/**
 * Filter-style date picker wrapping Syncfusion's DatePickerComponent.
 * Styled to match FilterSelect / FilterSearchInput: 30px height, 8px radius,
 * border #D1D5DB, shadow-sm, white background. Width hugs its content.
 *
 * Syncfusion's built-in showClearButton is intentionally disabled — it causes
 * a "Cannot read properties of null (reading 'parentNode')" crash when clicked.
 * We render our own clear button and use a key transition to safely remount
 * the picker when the value is reset.
 */
function intlLocaleToSyncfusionCulture(locale: string): 'ar' | 'en' {
  return locale.toLowerCase().startsWith('ar') ? 'ar' : 'en'
}

export function FilterDatePicker({
  value,
  onChange,
  placeholder = 'Date',
  format: formatProp,
  className = '',
}: FilterDatePickerProps) {
  const intl = useIntl()
  const culture = intlLocaleToSyncfusionCulture(intl.locale)
  const format =
    formatProp ?? (culture === 'ar' ? 'dd/MM/yyyy' : 'MM/dd/yyyy')

  const dateValue =
    value && /^\d{4}-\d{2}-\d{2}$/.test(value.trim())
      ? new Date(`${value.trim()}T00:00:00`)
      : value
        ? new Date(value)
        : undefined
  const safeDate =
    dateValue && !Number.isNaN(dateValue.getTime()) ? dateValue : undefined

  function handleChange(args: ChangedEventArgs) {
    if (!args.value) return
    const d = args.value as Date
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    onChange?.(iso)
  }

  function handleClear() {
    onChange?.('')
  }

  return (
    <div className={`filter-datepicker-wrapper relative inline-flex items-center ${className}`}>
      {/*
        key switches between 'filled' and 'empty' only when the value transitions
        to/from empty — safely remounting Syncfusion instead of letting it try
        to clear its own internal DOM nodes.
        Arabic: use Narrow for calendar header row — CLDR "short" is still long words
        (أحد، إثنين…); Narrow is single-letter days per ar/gregorian (ح، ن، ث…).
      */}
      <DatePickerComponent
        key={`${culture}-${value ? 'filled' : 'empty'}`}
        cssClass="e-outline"
        value={safeDate}
        placeholder={placeholder}
        format={format}
        change={handleChange}
        showClearButton={false}
        locale={culture}
        enableRtl={culture === 'ar'}
        allowEdit={false}
        openOnFocus={true}
        dayHeaderFormat={culture === 'ar' ? 'Narrow' : 'Short'}
      />

      {value && (
        <button
          type="button"
          onClick={handleClear}
          aria-label="Clear date"
          className="absolute end-10 flex cursor-pointer items-center justify-center w-4 h-4 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
        >
          <FiX size={10} />
        </button>
      )}
    </div>
  )
}
