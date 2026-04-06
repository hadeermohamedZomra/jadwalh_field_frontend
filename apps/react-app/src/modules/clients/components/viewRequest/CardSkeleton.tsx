/**
 * Loading placeholders for the client Requests tab — mirrors
 * `JobProductAndServiceTab` + `productServiceSkeleton` (job detail): toolbar row + stacked bordered cards.
 */
function SkeletonLine({ className = "" }: { className?: string }) {
  return (
    <div
      className={`rounded bg-gray-200 animate-pulse ${className}`}
      aria-hidden
    />
  );
}

function RequestCardSkeleton() {
  return (
    <article
      className="rounded-lg border border-[#E5E7EB] bg-white px-4 py-3 shadow-sm"
      aria-hidden
    >
      <div className="flex items-start justify-between gap-3">
        <SkeletonLine className="h-4 w-[min(70%,220px)]" />
        <SkeletonLine className="h-6 w-20 shrink-0 rounded-full" />
      </div>
      <div className="mt-2">
        <SkeletonLine className="h-3 w-full max-w-[280px]" />
      </div>
    </article>
  );
}

export function ViewRequestsListSkeleton() {
  return (
    <div
      className="flex flex-col gap-3"
      aria-busy="true"
      aria-label="Loading requests"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-1 shrink-0">
        <SkeletonLine className="h-9 w-[132px] rounded-lg" />
        <SkeletonLine className="h-9 w-[157px] rounded-lg" />
      </div>
      <div className="flex flex-col gap-3">
        {[0, 1, 2, 3].map((i) => (
          <RequestCardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}
