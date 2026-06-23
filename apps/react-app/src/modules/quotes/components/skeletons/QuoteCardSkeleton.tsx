/**
 * Skeleton placeholder that mirrors quote list card layout (148px height).
 */
export function QuoteCardSkeleton({ className = "" }: { className?: string }) {
  return (
    <article
      className={`relative flex h-[148px] min-h-[148px] w-full flex-col gap-2 overflow-hidden rounded-2xl border border-gray-200 bg-white p-4 ${className}`}
      aria-hidden
    >
      <div className="flex items-center justify-between gap-2">
        <div className="h-5 w-16 animate-pulse rounded-full bg-gray-200" />
        <div className="h-3 w-24 shrink-0 animate-pulse rounded bg-gray-200" />
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="h-4 max-w-[180px] w-3/4 animate-pulse rounded bg-gray-200" />
        <div className="h-3 max-w-[120px] w-1/2 animate-pulse rounded bg-gray-200" />
      </div>

      <div className="mt-auto flex items-center justify-between gap-4 pt-1">
        <div className="h-3 w-24 animate-pulse rounded bg-gray-200" />
        <div className="h-4 w-16 animate-pulse rounded bg-gray-200" />
      </div>
    </article>
  );
}
