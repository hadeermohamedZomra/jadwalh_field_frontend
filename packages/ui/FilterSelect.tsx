import { useState, useRef, useEffect } from 'react'
import { preserveScrollAroundAnchor } from './preserveScrollAroundAnchor'
import type { MouseEvent as ReactMouseEvent } from 'react'
import { FiChevronDown, FiX } from 'react-icons/fi'
import { useIntl } from 'react-intl'
import {
  parseMinWidthPx,
  useFilterDropdownFixedStyle,
} from './useFilterDropdownPosition'

export interface FilterSelectOption {
  value: string
  /** Shown in the dropdown list */
  label: string
  /** If set, shown in the closed trigger when this option is selected (defaults to `label`) */
  triggerLabel?: string
  /** When true, the row is visible but not selectable (e.g. placeholder label). */
  disabled?: boolean
}

export interface FilterSelectProps {
  options: FilterSelectOption[]
  value: string
  onChange: (value: string) => void
  placeholder?: string
  className?: string
  /** Min width of the dropdown list (e.g. "200px"). Lets the trigger be narrower than the list. */
  dropdownMinWidth?: string
}

/**
 * Lightweight filter dropdown with content-hugging width.
 * Styled for filter toolbars: 30px height, 8px radius, border #D1D5DB, shadow-sm.
 */
export function FilterSelect({
  options,
  value,
  onChange,
  placeholder = 'Select',
  className = '',
  dropdownMinWidth,
}: FilterSelectProps) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const intl = useIntl()
  const minMenuPx = parseMinWidthPx(dropdownMinWidth)
  const menuFixedStyle = useFilterDropdownFixedStyle(open, containerRef, minMenuPx)

  const selected = options.find((o) => o.value === value)
  const displayText =
    selected != null ? (selected.triggerLabel ?? selected.label) : placeholder
  const hasValue = value !== ''
  const isPlaceholderDisplay = !selected

  const clearSelection = (e: ReactMouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    preserveScrollAroundAnchor(containerRef.current, () => {
      onChange('')
      setOpen(false)
    })
    requestAnimationFrame(() => {
      triggerRef.current?.focus({ preventScroll: true })
    })
  }

  const toggleOpen = () => setOpen((prev) => !prev)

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
      <div className="relative h-[30px] w-full min-w-[120px] max-w-full rounded-lg border border-border bg-background shadow-sm transition-colors hover:border-gray-400">
        <button
          ref={triggerRef}
          type="button"
          onClick={toggleOpen}
          className="inline-flex h-full w-full items-center gap-1.5 px-3 pe-2 text-sm text-label"
          aria-haspopup="listbox"
          aria-expanded={open}
        >
          <span
            className={`min-w-0 flex-1 truncate text-start ${hasValue ? 'pe-14' : 'pe-1'} ${isPlaceholderDisplay ? 'opacity-60' : ''}`}
          >
            {displayText}
          </span>
          <FiChevronDown
            size={14}
            className={`shrink-0 text-gray-400 transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
            aria-hidden
          />
        </button>
        {hasValue && (
          <button
            type="button"
            onClick={clearSelection}
            aria-label={intl.formatMessage({ id: 'addRequest.clearSelection' })}
            className="absolute end-10 top-1/2 flex w-4 h-4 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
          >
            <FiX size={10} aria-hidden />
          </button>
        )}
      </div>

      {open && (
        <ul
          role="listbox"
          className="fixed min-w-0 bg-background border border-border rounded-lg shadow-md py-1 overflow-x-hidden overflow-y-auto overscroll-contain"
          style={menuFixedStyle}
        >
          {options.map((option) => {
            const isDisabled = option.disabled === true
            return (
              <li
                key={option.value}
                role="option"
                aria-selected={option.value === value}
                aria-disabled={isDisabled}
                onClick={() => {
                  if (isDisabled) return
                  preserveScrollAroundAnchor(containerRef.current, () => {
                    onChange(option.value)
                    setOpen(false)
                  })
                  requestAnimationFrame(() => {
                    triggerRef.current?.focus({ preventScroll: true })
                  })
                }}
                className={`px-3 py-1.5 text-sm select-none ${
                  isDisabled
                    ? 'cursor-not-allowed text-gray-400 bg-gray-50/80'
                    : `cursor-pointer hover:bg-gray-50 ${
                        option.value === value
                          ? 'font-medium text-gray-900'
                          : 'text-label'
                      }`
                }`}
              >
                {option.label}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
