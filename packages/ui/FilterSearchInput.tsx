import { FiSearch } from 'react-icons/fi'

export interface FilterSearchInputProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  className?: string
}

/**
 * Lightweight filter search input.
 * Styled for filter toolbars: 30px height, 8px radius, border #D1D5DB, shadow-sm, search icon right.
 * Width fills the available container.
 */
export function FilterSearchInput({
  value,
  onChange,
  placeholder = 'Search...',
  className = '',
}: FilterSearchInputProps) {
  return (
    <div className={`relative flex items-center ${className}`}>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full h-[30px] bg-white border border-[#D1D5DB] rounded-lg shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)] pl-3 pr-9 text-sm text-gray-700 placeholder:text-gray-400 outline-none focus:border-gray-900 transition-colors"
      />
      <FiSearch
        className="absolute end-3 text-gray-400 pointer-events-none shrink-0"
        size={16}
        aria-hidden
      />
    </div>
  )
}
