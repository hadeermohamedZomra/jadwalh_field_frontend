import { useEffect, useState } from 'react'
import { FiSearch, FiX } from 'react-icons/fi'

export interface FilterSearchInputProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  className?: string
}

/**
 * Lightweight filter search input.
 * Styled for filter toolbars: 30px height, 8px radius, border #D1D5DB, shadow-sm, search icon right.
 * Shows clear (X) icon when user has typed, to allow clearing the field.
 * Width fills the available container.
 *
 * Uses local state for the displayed value so typing feels immediate when the parent
 * updates slowly (e.g. URL params). Syncs from value prop when it changes externally.
 */
export function FilterSearchInput({
  value,
  onChange,
  placeholder = 'Search...',
  className = '',
}: FilterSearchInputProps) {
  const [localValue, setLocalValue] = useState(value)

  useEffect(() => {
    if (value === localValue) return
    if (value === '') {
      if (localValue !== '') return
      setLocalValue('')
      return
    }
    if (localValue.length > value.length && localValue.startsWith(value)) {
      return
    }
    if (localValue.length < value.length && value.startsWith(localValue)) {
      return
    }
    setLocalValue(value)
  }, [value, localValue])

  const showClear = localValue.length > 0

  return (
    <div className={`relative flex items-center ${className}`}>
      <input
        type="text"
        value={localValue}
        onChange={(e) => {
          const v = e.target.value
          setLocalValue(v)
          onChange(v)
        }}
        placeholder={placeholder}
        className="w-full h-[30px] bg-background border border-border rounded-lg shadow-sm pl-3 pr-9 text-sm text-gray-700 placeholder:text-gray-400 outline-none focus:border-border-focus transition-colors"
      />
      {showClear ? (
        <button
          type="button"
          onClick={() => {
            setLocalValue('')
            onChange('')
          }}
          className="absolute end-2 flex h-5 w-5 cursor-pointer items-center justify-center rounded text-gray-400 hover:bg-gray-100 hover:text-gray-600 focus:outline-none focus:ring-2 focus:ring-gray-300"
          aria-label="Clear search"
        >
          <FiX size={16} />
        </button>
      ) : (
        <FiSearch
          className="absolute end-3 text-gray-400 pointer-events-none shrink-0"
          size={16}
          aria-hidden
        />
      )}
    </div>
  )
}
