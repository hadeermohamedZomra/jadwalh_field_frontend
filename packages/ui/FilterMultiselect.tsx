import { useState, useRef, useEffect } from 'react'
import { preserveScrollAroundAnchor } from './preserveScrollAroundAnchor'
import type { MouseEvent as ReactMouseEvent } from 'react'
import { FiChevronDown, FiX } from 'react-icons/fi'
import { useIntl } from 'react-intl'
import { parseMinWidthPx, useFilterDropdownFixedStyle } from './useFilterDropdownPosition'

export interface FilterMultiselectOption {
  value: string
  /** Shown in the dropdown list */
  label: string
  /** If set, shown in the closed trigger when this option is selected (defaults to `label`) */
  triggerLabel?: string
}

export interface FilterMultiselectProps {
  options: FilterMultiselectOption[]
  value: string[]
  onChange: (value: string[]) => void
  placeholder?: string
  className?: string
  /** Min width of the dropdown list (e.g. "200px"). Lets the trigger be narrower than the list. */
  dropdownMinWidth?: string
  /**
   * Option value that means “clear other filters” (e.g. show all). Clicking it replaces the
   * selection with `[exclusiveValue]`; other options are toggled and never combined with it.
   */
  exclusiveValue?: string
  /**
   * When true, at most one option is selected: choosing a new option replaces the current one;
   * choosing the same option again clears the selection (radio-like behavior).
   */
  singleSelect?: boolean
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
  exclusiveValue,
  singleSelect = false,
}: FilterMultiselectProps) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const intl = useIntl()
  const minMenuPx = parseMinWidthPx(dropdownMinWidth)
  const menuFixedStyle = useFilterDropdownFixedStyle(open, containerRef, minMenuPx)

  const normalizedValue = (value ?? []).map((v) => String(v))
  const selectedSet = new Set(normalizedValue)
  const selectedLabels = options
    .filter((o) => selectedSet.has(String(o.value ?? "")))
    .map((o) => o.triggerLabel ?? o.label)
  const displayText =
    selectedLabels.length === 0
      ? placeholder
      : selectedLabels.length <= 2
        ? selectedLabels.join(', ')
        : `${selectedLabels.length} ${intl.formatMessage({ id: 'addClient.selected' })}`

  const toggleOption = (optionValue: string) => {
    const strVal = String(optionValue)
    preserveScrollAroundAnchor(containerRef.current, () => {
      if (exclusiveValue != null && strVal === exclusiveValue) {
        onChange([exclusiveValue])
        setOpen(false)
        return
      }
      const base = normalizedValue.filter(
        (v) => !(exclusiveValue != null && v === exclusiveValue),
      )
      const set = new Set(base)
      if (singleSelect) {
        if (set.has(strVal)) {
          set.delete(strVal)
          onChange(Array.from(set))
        } else {
          onChange([strVal])
        }
        setOpen(false)
        return
      }
      if (set.has(strVal)) {
        set.delete(strVal)
      } else {
        set.add(strVal)
      }
      onChange(Array.from(set))
    })
    requestAnimationFrame(() => {
      triggerRef.current?.focus({ preventScroll: true })
    })
  }

  const clearSelection = (e: ReactMouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    preserveScrollAroundAnchor(containerRef.current, () => {
      onChange([])
      setOpen(false)
    })
    requestAnimationFrame(() => {
      triggerRef.current?.focus({ preventScroll: true })
    })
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

  const hasSelection = normalizedValue.length > 0
  const toggleOpen = () => setOpen((prev) => !prev)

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
            className={`min-w-0 flex-1 truncate text-start ${hasSelection ? 'pe-14' : 'pe-1'} ${hasSelection ? '' : 'opacity-60'}`}
          >
            {displayText}
          </span>
          <FiChevronDown
            size={14}
            className={`shrink-0 text-gray-400 transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
            aria-hidden
          />
        </button>
        {hasSelection && (
          <button
            type="button"
            onClick={clearSelection}
            aria-label={intl.formatMessage({ id: 'addRequest.clearSelection' })}
            className="absolute end-7 top-1/2 flex w-4 h-4 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
          >
            <FiX size={10} aria-hidden />
          </button>
        )}
      </div>

      {open && (
        <ul
          role="listbox"
          aria-multiselectable={!singleSelect}
          className="fixed bg-background border border-border rounded-lg shadow-md py-1 overflow-x-hidden overflow-y-auto overscroll-contain"
          style={menuFixedStyle}
        >
          {options.map((option) => {
            const optVal = String(option.value ?? "")
            const isSelected = selectedSet.has(optVal)
            return (
              <li
                key={option.value === '' ? '__empty__' : option.value}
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
