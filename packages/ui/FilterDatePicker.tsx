import { useCallback, useRef, type MouseEvent } from 'react'
import { preserveScrollAroundAnchor } from './preserveScrollAroundAnchor'
import { DatePickerComponent } from '@syncfusion/ej2-react-calendars'
import type { ChangedEventArgs } from '@syncfusion/ej2-react-calendars'
import type { PopupObjectArgs } from '@syncfusion/ej2-calendars'
import { FiX } from 'react-icons/fi'
import { useIntl } from 'react-intl'
import { applySyncfusionFilterPopupCollision } from './applySyncfusionFilterPopupCollision'
import { FILTER_DROPDOWN_Z_INDEX } from './useFilterDropdownPosition'

export interface FilterDatePickerProps {
  value?: string
  onChange?: (value: string) => void
  /** Fires when the Syncfusion calendar popup opens or closes. */
  onPopupOpenChange?: (open: boolean) => void
  placeholder?: string
  /** When false, hides the trailing clear (X) control. */
  clearable?: boolean
  /**
   * Date format for Syncfusion display.
   * When omitted, uses dd/MM/yyyy for Arabic and MM/dd/yyyy for English.
   */
  format?: string
  className?: string
  /** Stretch the Syncfusion field to the wrapper width (e.g. inside filter menus). */
  fullWidth?: boolean
  /** Earliest selectable day (yyyy-mm-dd). */
  minDate?: string
  /** Latest selectable day (yyyy-mm-dd). */
  maxDate?: string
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
  onPopupOpenChange,
  placeholder = 'Date',
  clearable = true,
  format: formatProp,
  className = '',
  fullWidth = false,
  minDate,
  maxDate,
}: FilterDatePickerProps) {
  const intl = useIntl()
  const pickerRef = useRef<DatePickerComponent>(null)
  const wrapperRef = useRef<HTMLDivElement>(null)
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

  const toDayDate = (iso: string | undefined): Date | undefined => {
    if (!iso?.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(iso.trim())) return undefined
    const x = new Date(`${iso.trim()}T00:00:00`)
    return Number.isNaN(x.getTime()) ? undefined : x
  }
  const minD = toDayDate(minDate)
  const maxD = toDayDate(maxDate)

  /**
   * The handler passed to DatePickerComponent must keep a stable identity across
   * renders: Syncfusion rebinds event props through removeEventListener/addEventListener,
   * which crashes when a new function reference arrives on every render
   * ("Cannot convert undefined or null to object" inside Observer.notExist).
   */
  const changeRef = useRef(onChange)
  changeRef.current = onChange

  const handleChange = useCallback((args: ChangedEventArgs) => {
    if (!args.value) return
    const d = args.value as Date
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    preserveScrollAroundAnchor(wrapperRef.current, () => changeRef.current?.(iso))
  }, [])

  function handleClear() {
    preserveScrollAroundAnchor(wrapperRef.current, () => onChange?.(''))
  }

  /**
   * With allowEdit={false}, the field is readonly; some browsers do not focus the
   * input on first tap, so openOnFocus never runs unless the user hits the icon.
   * Opening from a capture-phase mousedown matches SyncfusionTimePicker UX (tap
   * anywhere on the field to open). Icon and custom clear button keep native behavior.
   */
  const handleWrapperMouseDownCapture = useCallback(
    (e: MouseEvent<HTMLDivElement>) => {
      const t = e.target as HTMLElement
      if (clearable && t.closest('.filter-datepicker-clear-btn')) return
      const inst = pickerRef.current
      if (!inst || inst.enabled === false) return
      if (t.closest('.e-input-group-icon')) {
        queueMicrotask(() => inst.show())
        return
      }
      const container = (inst as any).inputWrapper?.container
      if (!container || !container.contains(t)) return
      inst.focusIn()
    },
    [clearable],
  )

  const handlePopupOpenChangeRef = useRef(onPopupOpenChange)
  handlePopupOpenChangeRef.current = onPopupOpenChange

  const handlePopupClose = useCallback(() => {
    handlePopupOpenChangeRef.current?.(false)
    queueMicrotask(() => {
      pickerRef.current?.focusOut()
    })
  }, [])

  const handlePopupOpen = useCallback((args: PopupObjectArgs) => {
    applySyncfusionFilterPopupCollision(args.popup)
    handlePopupOpenChangeRef.current?.(true)
  }, [])

  return (
    <div
      ref={wrapperRef}
      className={`filter-datepicker-wrapper relative flex min-w-0 items-center ${
        fullWidth ? 'filter-datepicker-wrapper--full w-full' : ''
      } ${className}`}
      onMouseDownCapture={handleWrapperMouseDownCapture}
    >
      {/*
        key switches between 'filled' and 'empty' only when the value transitions
        to/from empty — safely remounting Syncfusion instead of letting it try
        to clear its own internal DOM nodes.
        Arabic: use Narrow for calendar header row — CLDR "short" is still long words
        (أحد، إثنين…); Narrow is single-letter days per ar/gregorian (ح، ن، ث…).
      */}
      <DatePickerComponent
        ref={pickerRef}
        key={`${culture}-${value ? 'filled' : 'empty'}`}
        cssClass="e-outline"
        width={fullWidth ? '100%' : undefined}
        value={safeDate}
        min={minD}
        max={maxD}
        placeholder={placeholder}
        format={format}
        change={handleChange}
        open={handlePopupOpen}
        close={handlePopupClose}
        zIndex={FILTER_DROPDOWN_Z_INDEX}
        showClearButton={false}
        locale={culture}
        enableRtl={culture === 'ar'}
        allowEdit={false}
        openOnFocus={true}
        dayHeaderFormat={culture === 'ar' ? 'Narrow' : 'Short'}
      />

      {clearable && value && (
        <button
          type="button"
          onClick={handleClear}
          aria-label="Clear date"
          className="filter-datepicker-clear-btn absolute end-10 flex cursor-pointer items-center justify-center w-4 h-4 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
        >
          <FiX size={10} />
        </button>
      )}
    </div>
  )
}
