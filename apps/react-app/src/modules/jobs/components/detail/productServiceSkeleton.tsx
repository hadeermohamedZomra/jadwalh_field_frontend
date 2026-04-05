function SkeletonLine({ className = "" }: { className?: string }) {
  return (
    <div
      className={`rounded bg-gray-200 animate-pulse ${className}`}
      aria-hidden
    />
  );
}

function ProductLineCardSkeleton() {
  return (
    <div
      className="rounded-lg border border-[#E5E7EB] bg-white p-4 shadow-sm"
      aria-hidden
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 pt-0.5">
          <SkeletonLine className="h-4 w-[min(72%,240px)]" />
        </div>
        <div className="flex shrink-0 items-center gap-2 pt-0.5">
          <SkeletonLine className="h-4 w-24" />
          <SkeletonLine className="h-5 w-5 rounded-md" />
        </div>
      </div>
      <div className="mt-3 flex flex-col gap-2">
        <SkeletonLine className="h-3 w-52" />
        <SkeletonLine className="h-3 w-48" />
      </div>
    </div>
  );
}

/** Matches the Products / Services tab layout: Add button + stacked line-item cards. */
export function ProductServiceTabSkeleton() {
  return (
    <div
      className="flex min-h-0 flex-col gap-3"
      aria-busy="true"
      aria-label="Loading products and services"
    >
      <div className="shrink-0">
        <div className="h-9 w-[132px] rounded-lg bg-gray-200 animate-pulse" />
      </div>
      <div className="flex max-h-[min(560px,65vh)] min-h-0 flex-col gap-3 overflow-hidden pr-0.5">
        {[0, 1, 2].map((i) => (
          <ProductLineCardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}
