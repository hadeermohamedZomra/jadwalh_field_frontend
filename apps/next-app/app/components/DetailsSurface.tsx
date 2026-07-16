import type { ReactNode } from 'react'

export interface DetailsSurfaceProps {
  /** Header title shown in the gray bar (e.g. "Quotation #445", "Overview"). */
  title: string
  /** Optional content on the opposite side of the header (actions, badges). */
  headerEnd?: ReactNode
  /** Body content — typically stacked detail sections. */
  children: ReactNode
  /** Extra classes on the outer card. */
  className?: string
  /** Extra classes on the body wrapper (default stacks sections with gap). */
  bodyClassName?: string
}

/**
 * Reusable details card wrapper for Client Hub detail pages.
 * Gray header bar + bordered white body — same shell as quote/request details.
 */
export function DetailsSurface({
  title,
  headerEnd,
  children,
  className = '',
  bodyClassName = 'flex flex-col gap-5 p-4',
}: DetailsSurfaceProps) {
  return (
    <div
      className={`overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm ${className}`}
    >
      <div className="flex items-center justify-between gap-3 border-b border-gray-200 bg-gray-50 px-4 py-3">
        <div className="min-w-0 text-[14px] font-semibold text-gray-900">
          {title}
        </div>
        {headerEnd ? <div className="shrink-0">{headerEnd}</div> : null}
      </div>
      <div className={bodyClassName}>{children}</div>
    </div>
  )
}
