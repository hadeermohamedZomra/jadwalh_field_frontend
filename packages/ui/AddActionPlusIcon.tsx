export interface AddActionPlusIconProps {
  /** Matches shared “Add” CTAs with a circled plus (default 16). */
  size?: number;
  className?: string;
}

/**
 * Circled plus icon used on list-page and form “Add …” primary/outline buttons.
 */
export function AddActionPlusIcon({
  size = 16,
  className = "",
}: AddActionPlusIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      className={["block shrink-0", className].filter(Boolean).join(" ")}
      aria-hidden
      xmlns="http://www.w3.org/2000/svg"
    >
      <circle cx="8" cy="8" r="7.25" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M8 4.75V11.25M4.75 8H11.25"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
