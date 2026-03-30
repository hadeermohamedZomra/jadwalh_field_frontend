import { useState, useRef, useEffect } from 'react'
import type { MouseEvent as ReactMouseEvent, KeyboardEvent as ReactKeyboardEvent } from 'react'
import { FiChevronDown, FiX } from 'react-icons/fi'
import { useIntl } from 'react-intl'
import { parseMinWidthPx, useFilterDropdownFixedStyle } from './useFilterDropdownPosition'

export interface FilterMultiselectOption {
  value: string
  label: string
}

export interface FilterMultiselectProps {
  options: FilterMultiselectOption[]
  value: string[]
  onChange: (value: string[]) => void
  placeholder?: string
  className?: string
  /** Min width of the dropdown list (e.g. "200px"). Lets the trigger be narrower than the list. */
  dropdownMinWidth?: string
}

/**
 * Filter dropdown with multi-selection (checkboxes).
 * Styled to match FilterSelect: 30px height, same border/radius/shadow.
 * Pass array of option values (ids) as value; onChange receives array of selected ids.
 */
export function FilterMultiselect({
  options,
  value,
  onChange,
  placeholder = 'Select',
  className = '',
  dropdownMinWidth,
}: FilterMultiselectProps) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const intl = useIntl()
  const minMenuPx = parseMinWidthPx(dropdownMinWidth)
  const menuFixedStyle = useFilterDropdownFixedStyle(open, containerRef, minMenuPx)

  const normalizedValue = (value ?? []).map((v) => String(v))
  const selectedSet = new Set(normalizedValue)
  const selectedLabels = options
    .filter((o) => selectedSet.has(String(o.value ?? "")))
    .map((o) => o.label)
  const displayText =
    selectedLabels.length === 0
      ? placeholder
      : selectedLabels.length <= 2
        ? selectedLabels.join(', ')
        : `${selectedLabels.length} ${intl.formatMessage({ id: 'addClient.selected' })}`

  const toggleOption = (optionValue: string) => {
    const strVal = String(optionValue)
    onChange([strVal])
  }

  const clearSelection = (e: ReactMouseEvent | ReactKeyboardEvent) => {
    e.stopPropagation()
    onChange([])
    setOpen(false)
  }

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <div ref={containerRef} className={`relative inline-block ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex items-center justify-between gap-1.5 px-3 h-[30px] w-full min-w-[120px] max-w-full bg-background border border-border rounded-lg shadow-sm text-sm text-label whitespace-nowrap hover:border-gray-400 transition-colors"
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span className="truncate min-w-0 flex-1 text-start">{displayText}</span>
        {normalizedValue.length > 0 && (
          <span
            role="button"
            tabIndex={0}
            className="inline-flex shrink-0 items-center justify-center rounded p-0.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
            aria-label={intl.formatMessage({ id: 'addRequest.clearSelection' })}
            onClick={clearSelection}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                clearSelection(e)
              }
            }}
          >
            <FiX size={14} aria-hidden />
          </span>
        )}
        <FiChevronDown
          size={14}
          className={`text-gray-400 shrink-0 transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
          aria-hidden
        />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-multiselectable="true"
          className="fixed bg-background border border-border rounded-lg shadow-md py-1 overflow-x-hidden overflow-y-auto overscroll-contain"
          style={menuFixedStyle}
        >
          {options.map((option) => {
            const optVal = String(option.value ?? "")
            const isSelected = selectedSet.has(optVal)
            return (
              <li
                key={option.value}
                role="option"
                aria-selected={isSelected}
                onClick={() => toggleOption(optVal)}
                className="px-3 py-1.5 text-sm cursor-pointer select-none hover:bg-gray-50 flex items-center gap-2"
              >
                {/* <span
                  className={`inline-flex h-4 w-4 shrink-0 rounded border items-center justify-center ${
                    isSelected
                      ? 'bg-gray-900 border-gray-900'
                      : 'border-border bg-background'
                  }`}
                  aria-hidden
                >
                  {isSelected && (
                    <svg width="10" height="8" viewBox="0 0 10 8" fill="none" className="text-white">
                      <path d="M1 4l2.5 2.5L9 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </span> */}
                <span className={isSelected ? 'font-medium text-gray-900' : 'text-label'}>
                  {option.label}
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
