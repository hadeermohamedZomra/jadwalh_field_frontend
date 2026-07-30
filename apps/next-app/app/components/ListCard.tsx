"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { StatusPill } from "./StatusPill";
import type { StatusPillVariant } from "./StatusPill";

interface MetaItem {
  icon: ReactNode;
  text: string;
}

interface StatusData {
  label: string;
  variant: StatusPillVariant;
}

export interface ListCardProps {
  href?: string;
  refCode?: string;
  status: StatusData;
  title?: string;
  titleClassName?: string;
  date?: string;
  metaItems: MetaItem[];
  amount?: string;
  currencyLabel?: string;
  icons?: ReactNode[];
  thumbs?: ReactNode[];
  className?: string;
}

export { StatusPill };
export type { StatusPillVariant };

export function ListCard({
  href,
  refCode,
  status,
  title,
  titleClassName,
  date,
  metaItems,
  amount,
  currencyLabel,
  thumbs,
  icons,
  className = "",
}: ListCardProps) {
  const sharedStyles =
    "block rounded-xl border border-gray-200 bg-white px-5 py-4";
  const cardBody = (
    <>
      <div className="flex items-center justify-between gap-3">
        {refCode ? (
          <span className="text-xs font-semibold text-gray-500">{refCode}</span>
        ) : icons && icons.length > 0 ? null : (
          <div />
        )}
        {icons && icons.length > 0 && (
          <div className="flex gap-2">
            {icons.map((icon, i) => (
              <span key={i} className="flex  items-center justify-center">
                {icon}
              </span>
            ))}
          </div>
        )}
        <StatusPill label={status.label} variant={status.variant} />
      </div>

      {date != null ? (
        <div className="mt-3 min-h-[1.25rem] text-[15px] font-bold text-gray-900">
          {date}
        </div>
      ) : title != null ? (
        <p
          className={
            titleClassName ??
            "mt-2 min-h-[1rem] line-clamp-2 text-[13px] leading-normal text-[var(--gray-600)]"
          }
        >
          {title}
        </p>
      ) : (
        <div className="mt-2 min-h-[1rem]"></div>
      )}

      {(metaItems.length > 0 || amount) && (
        <div className="mt-4 flex flex-start  md:items-center justify-between flex-col md:flex-row gap-3 border-t border-gray-200 pt-3">
          <div className="flex min-w-0 flex-wrap items-center gap-4">
            {metaItems.map((item, i) => (
              <span
                key={i}
                className="inline-flex items-center gap-[5px] text-[12.5px] text-gray-500"
              >
                <span className="shrink-0">{item.icon}</span>
                <span className="min-w-0 truncate">{item.text}</span>
              </span>
            ))}
          </div>
          {amount && (
            <span className="whitespace-nowrap self-end md:self-center text-base font-bold text-gray-900">
              {currencyLabel && (
                <span className="me-1 text-[11px] font-semibold text-gray-400">
                  {currencyLabel}
                </span>
              )}
              {amount}
            </span>
          )}
        </div>
      )}

      {thumbs && thumbs.length > 0 && (
        <div className="mt-3 flex gap-2">
          {thumbs.map((thumb, i) => (
            <span
              key={i}
              className="flex size-12 items-center justify-center rounded-lg border border-gray-200 bg-gray-100"
            >
              {thumb}
            </span>
          ))}
        </div>
      )}
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        style={{ boxShadow: "var(--shadow-card)" }}
        className={`${sharedStyles} no-underline transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--accent-indigo)] hover:shadow-[var(--shadow-pop)] ${className}`}
      >
        {cardBody}
      </Link>
    );
  }

  return (
    <div
      style={{ boxShadow: "var(--shadow-card)" }}
      className={`${sharedStyles} ${className}`}
    >
      {cardBody}
    </div>
  );
}
