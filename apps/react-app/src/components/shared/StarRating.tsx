import { useCallback } from "react";
import { HiStar } from "react-icons/hi2";

export interface StarRatingProps {
  id?: string;
  value: number;
  onChange: (value: number) => void;
  max?: number;
  disabled?: boolean;
  /** When true, clicking the current value clears to 0. */
  clearable?: boolean;
  className?: string;
}

export function StarRating({
  id,
  value,
  onChange,
  max = 5,
  disabled = false,
  clearable = true,
  className = "",
}: StarRatingProps) {
  const handleSelect = useCallback(
    (star: number) => {
      if (disabled) return;
      if (clearable && value === star) {
        onChange(0);
        return;
      }
      onChange(star);
    },
    [clearable, disabled, onChange, value],
  );

  return (
    <div
      id={id}
      className={`inline-flex items-center gap-1 ${className}`}
      role="group"
      aria-label="Rating"
    >
      {Array.from({ length: max }, (_, i) => {
        const star = i + 1;
        const filled = star <= value;
        return (
          <button
            key={star}
            type="button"
            disabled={disabled}
            aria-label={`${star} star${star === 1 ? "" : "s"}`}
            aria-pressed={filled}
            className={`border-none bg-transparent p-0.5 transition-opacity ${
              disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer hover:opacity-80"
            }`}
            onClick={() => handleSelect(star)}
          >
            <HiStar
              className={`h-6 w-6 ${
                filled ? "text-[#111827]" : "text-[#D1D5DB]"
              }`}
              aria-hidden
            />
          </button>
        );
      })}
    </div>
  );
}
