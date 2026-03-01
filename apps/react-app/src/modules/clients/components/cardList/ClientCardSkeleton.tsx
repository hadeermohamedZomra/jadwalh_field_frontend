/**
 * Skeleton placeholder that mirrors ClientCard layout for loading state.
 */
export function ClientCardSkeleton({ className = "" }: { className?: string }) {
  return (
    <article
      className={`
        relative bg-white rounded-2xl shadow-[0_1px_3px_rgba(0,0,0,0.08)]
        w-full min-h-[130px]
        p-4 flex flex-col gap-2 overflow-hidden
        ${className}
      `}
      aria-hidden
    >
      <div className="flex items-center justify-between gap-2">
        <div className="h-5 w-16 bg-gray-200 rounded-full animate-pulse" />
        <div className="h-3 w-24 bg-gray-200 rounded animate-pulse shrink-0" />
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="h-4 w-3/4 max-w-[180px] bg-gray-200 rounded animate-pulse" />
        <div className="h-3 w-1/2 max-w-[120px] bg-gray-200 rounded animate-pulse" />
      </div>

      <div className="flex items-center gap-4 mt-auto pt-1">
        <div className="flex items-center gap-1.5">
          <div className="h-3.5 w-3.5 rounded bg-gray-200 animate-pulse shrink-0" aria-hidden />
          <div className="h-3 w-20 bg-gray-200 rounded animate-pulse" />
        </div>
      </div>
    </article>
  );
}
