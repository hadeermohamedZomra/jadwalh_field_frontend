import { DatePickerComponent } from '@syncfusion/ej2-react-calendars'
import type { ChangedEventArgs } from '@syncfusion/ej2-react-calendars'
import { FiX } from 'react-icons/fi'

export interface FilterDatePickerProps {
  value?: string
  onChange?: (value: string) => void
  placeholder?: string
  /** Date format string passed to Syncfusion (default: 'MM/dd/yyyy') */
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
export function FilterDatePicker({
  value,
  onChange,
  placeholder = 'Date',
  format = 'MM/dd/yyyy',
  className = '',
}: FilterDatePickerProps) {
  const dateValue = value ? new Date(value) : undefined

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
      */}
      <DatePickerComponent
        key={value ? 'filled' : 'empty'}
        cssClass="e-outline"
        value={dateValue}
        placeholder={placeholder}
        format={format}
        change={handleChange}
        showClearButton={false}
      />

      {value && (
        <button
          type="button"
          onClick={handleClear}
          aria-label="Clear date"
          className="absolute end-10 flex items-center justify-center w-4 h-4 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
        >
          <FiX size={10} />
        </button>
      )}
    </div>
  )
}
