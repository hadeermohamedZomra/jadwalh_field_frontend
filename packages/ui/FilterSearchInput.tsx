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
 */
export function FilterSearchInput({
  value,
  onChange,
  placeholder = 'Search...',
  className = '',
}: FilterSearchInputProps) {
  const showClear = value.length > 0

  return (
    <div className={`relative flex items-center ${className}`}>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full h-[30px] bg-background border border-border rounded-lg shadow-sm pl-3 pr-9 text-sm text-gray-700 placeholder:text-gray-400 outline-none focus:border-border-focus transition-colors"
      />
      {showClear ? (
        <button
          type="button"
          onClick={() => onChange('')}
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
