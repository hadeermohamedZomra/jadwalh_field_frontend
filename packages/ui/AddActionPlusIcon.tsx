import { FiPlus } from "react-icons/fi";

export interface AddActionPlusIconProps {
  /** Matches Requests / Jobs / Clients list “Add” CTAs (default 18). */
  size?: number;
  className?: string;
}

/**
 * Plus icon used on list-page and form “Add …” primary/outline buttons
 * (same stroke icon as `RequestsPage` new-request CTA).
 */
export function AddActionPlusIcon({
  size = 18,
  className = "",
}: AddActionPlusIconProps) {
  return (
    <FiPlus
      size={size}
      className={["shrink-0", className].filter(Boolean).join(" ")}
      aria-hidden
    />
  );
}
