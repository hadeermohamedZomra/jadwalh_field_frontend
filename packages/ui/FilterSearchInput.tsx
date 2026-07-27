import { useEffect, useRef, useState } from "react";
import { FiSearch, FiX } from "react-icons/fi";
import { useIntl } from "react-intl";

export interface FilterSearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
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
  placeholder = "Search...",
  className = "",
}: FilterSearchInputProps) {
  const [localValue, setLocalValue] = useState(value);
  const { locale } = useIntl();
  /** Latest typed value for sync logic; effect must not depend on `localValue` or it runs every keypress and can blur the input. */
  const localRef = useRef(localValue);
  localRef.current = localValue;
  const isRTL = locale === "ar";

  useEffect(() => {
    const lv = localRef.current;
    if (value === lv) return;
    if (value === "") {
      if (lv !== "") return;
      setLocalValue("");
      return;
    }
    if (lv.length > value.length && lv.startsWith(value)) {
      return;
    }
    if (lv.length < value.length && value.startsWith(lv)) {
      return;
    }
    setLocalValue(value);
  }, [value]);

  const showClear = localValue.length > 0;

  return (
    <div className={`relative flex items-center ${className}`}>
      <input
        type="text"
        value={localValue}
        onChange={(e) => {
          const v = e.target.value;
          setLocalValue(v);
          onChange(v);
        }}
        placeholder={placeholder}
        className={`w-full h-[30px] bg-background border border-border rounded-lg shadow-sm ${isRTL ? "pl-9 pr-3" : "pr-9 pl-3"} text-sm text-label placeholder:text-gray-400 outline-none focus:border-border-focus transition-colors`}
      />
      {/* Keep one control tree so toggling text length does not mount/unmount a button (focus loss). */}
      <button
        type="button"
        tabIndex={showClear ? 0 : -1}
        onClick={() => {
          if (!showClear) return;
          setLocalValue("");
          onChange("");
        }}
        className={`absolute end-2 flex h-5 w-5 items-center justify-center rounded shrink-0 ${
          showClear
            ? "cursor-pointer text-gray-400 hover:bg-gray-100 hover:text-gray-600 focus:outline-none focus:ring-2 focus:ring-gray-300"
            : "pointer-events-none cursor-default text-gray-400"
        }`}
        aria-label="Clear search"
        aria-hidden={!showClear}
      >
        {showClear ? (
          <FiX size={16} aria-hidden />
        ) : (
          <FiSearch className="pointer-events-none" size={16} aria-hidden />
        )}
      </button>
    </div>
  );
}
