import { useState, useRef, useEffect } from 'react'
import { FiChevronDown } from 'react-icons/fi'
import { useFilterDropdownFixedStyle } from './useFilterDropdownPosition'

export interface FilterSelectOption {
  value: string
  label: string
}

export interface FilterSelectProps {
  options: FilterSelectOption[]
  value: string
  onChange: (value: string) => void
  placeholder?: string
  className?: string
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
}: FilterSelectProps) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const menuFixedStyle = useFilterDropdownFixedStyle(open, containerRef, 0)

  const selected = options.find((o) => o.value === value)
  const displayText = selected?.label ?? placeholder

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
        className="inline-flex items-center gap-1.5 px-3 h-[30px] bg-background border border-border rounded-lg shadow-sm text-sm text-label whitespace-nowrap hover:border-gray-400 transition-colors"
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span>{displayText}</span>
        <FiChevronDown
          size={14}
          className={`text-gray-400 shrink-0 transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
          aria-hidden
        />
      </button>

      {open && (
        <ul
          role="listbox"
          className="fixed min-w-0 bg-background border border-border rounded-lg shadow-md py-1 overflow-x-hidden overflow-y-auto overscroll-contain"
          style={menuFixedStyle}
        >
          {options.map((option) => (
            <li
              key={option.value}
              role="option"
              aria-selected={option.value === value}
              onClick={() => {
                onChange(option.value)
                setOpen(false)
              }}
              className={`px-3 py-1.5 text-sm cursor-pointer select-none hover:bg-gray-50 ${
                option.value === value
                  ? 'font-medium text-gray-900'
                  : 'text-label'
              }`}
            >
              {option.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
