import type { ReactNode } from "react";

export interface ClientTabListCardProps {
  title: string;
  /** When set, the title is rendered as a button. */
  onTitleClick?: () => void;
  /** Classes for the clickable title (e.g. color + font-semibold). */
  titleClassName: string;
  /** Classes for the non-clickable title; defaults to `titleClassName`. */
  titleStaticClassName?: string;
  /** Right side of the header row (e.g. status badge, or price + badge). */
  trailing?: ReactNode;
  /** Secondary line (e.g. address). */
  subtitle?: string;
  /** Third line (e.g. job schedule). */
  footer?: ReactNode;
  /** Overrides the default article shell (border, padding, etc.). */
  articleClassName?: string;
}

const defaultArticleClass =
  "rounded-lg border border-[#E5E7EB] bg-white px-3 py-3 shadow-sm";

/**
 * Shared list card for client detail tabs (requests, jobs, etc.).
 */
export function ClientTabListCard({
  title,
  onTitleClick,
  titleClassName,
  titleStaticClassName,
  trailing,
  subtitle,
  footer,
  articleClassName = defaultArticleClass,
}: ClientTabListCardProps) {
  const staticTitleClass = titleStaticClassName ?? titleClassName;

  return (
    <article className={articleClassName}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          {onTitleClick ? (
            <button
              type="button"
              onClick={onTitleClick}
              className={`cursor-pointer min-w-0 text-[#4F46E5] text-left text-sm font-medium hover:underline ${titleClassName}`}
            >
              {title}
            </button>
          ) : (
            <span
              className={`min-w-0 text-[#4F46E5] text-sm font-medium ${staticTitleClass}`}
            >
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
        <p className="mt-2 text-xs text-[#374151]">{subtitle}</p>
      ) : null}
      {footer != null ? footer : null}
    </article>
  );
}
