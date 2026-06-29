import type { ReactNode } from "react";

export interface ClientTabListCardProps {
  /** Plain string or layout (e.g. grid) for mixed-direction titles. */
  title: ReactNode;
  /** When set, the title is rendered as a button. */
  onTitleClick?: () => void;
  /** Right side of the header row (e.g. status badge, or price + badge). */
  trailing?: ReactNode;
  /** Secondary line (e.g. address). */
  subtitle?: string;
  /** Third line (e.g. job schedule). */
  footer?: ReactNode;
  /** Overrides the default article shell (border, padding, etc.). */
  articleClassName?: string;
  /** When set, the title is rendered as a link. */
  titleAsLink?: boolean;
  /** Secondary line value (e.g. job schedule). */
  subtitleValue?: string;
}


/**
 * Shared list card for client detail tabs (requests, jobs, etc.).
 */
export function ClientTabListCard({
  title,
  onTitleClick,
  trailing,
  subtitle,
  footer,
  titleAsLink = true,
  subtitleValue,
  articleClassName = "",
}: ClientTabListCardProps) {
  return (
    <article
      className={`hover:bg-gray-50 transition-colors rounded-lg border border-[#E5E7EB] bg-white px-3 py-3 shadow-sm ${articleClassName} ${onTitleClick ? "cursor-pointer" : ""}`}
      onClick={onTitleClick}
    >
      <div className="flex items-start justify-between gap-3 h-[20px]! min-h-[20px]!">
        <div className="min-w-0 truncate text-ellipsis flex-1 h-[20px]! min-h-[20px]!">
          {titleAsLink ? (
          <span className={`min-w-0 text-[#4F46E5] text-sm font-medium leading-[20px]`}>
              {title}
            </span>
          ):(
            <span className={`min-w-0 capitalize truncate text-ellipsis text-[#111827] text-sm font-medium leading-[20px]`}>
              {title}
            </span>
          )}
        </div>
        {trailing != null ? (
          <div className="flex text-[#374151] shrink-0 flex-col items-end gap-1.5 sm:flex-row sm:items-center sm:gap-2">
            {trailing}
          </div>
        ) : null}
      </div>
      {subtitle ? (
        <div className="flex  gap-0.5">
        <p className="mt-2 text-xs text-[#374151]">{subtitle}</p>
        <p className="mt-2 font-medium text-xs text-[#374151]">{subtitleValue || ""}</p>
        </div>

      ) : null}
      {footer != null ? footer : null}
    </article>
  );
}
