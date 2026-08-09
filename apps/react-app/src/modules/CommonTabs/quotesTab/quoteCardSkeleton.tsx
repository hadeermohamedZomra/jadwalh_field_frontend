function SkeletonLine({ className = "" }: { className?: string }) {
  return (
    <div
      className={`rounded bg-gray-200 animate-pulse ${className}`}
      aria-hidden
    />
  );
}

function QuoteCardSkeleton() {
  return (
    <article
      className="rounded-lg border border-[#E5E7EB] bg-white px-4 py-3.5 shadow-sm"
      aria-hidden
    >
      <div className="flex items-start justify-between gap-3">
        <SkeletonLine className="h-4 w-[min(75%,240px)]" />
        <div className="flex shrink-0 items-center gap-2">
          <SkeletonLine className="h-4 w-24" />
          <SkeletonLine className="h-[18px] w-[72px] shrink-0 rounded-full" />
        </div>
      </div>
      <div className="mt-2">
        <SkeletonLine className="h-3 w-40" />
      </div>
      <div className="mt-2">
        <SkeletonLine className="h-3.5 w-32" />
      </div>
    </article>
  );
}

export function ViewQuotesListSkeleton() {
  return (
    <div
      className="flex flex-col gap-3"
      aria-busy="true"
      aria-label="Loading quotes"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-1 shrink-0">
        <SkeletonLine className="h-9 w-[132px] rounded-lg" />
        <SkeletonLine className="h-[30px] w-[114px] rounded-lg" />
      </div>
      <div className="flex flex-col gap-3">
        {[0, 1, 2, 3].map((i) => (
          <QuoteCardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}
