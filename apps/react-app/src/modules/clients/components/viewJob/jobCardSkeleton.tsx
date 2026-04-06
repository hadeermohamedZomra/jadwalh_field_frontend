function SkeletonLine({ className = "" }: { className?: string }) {
  return (
    <div
      className={`rounded bg-gray-200 animate-pulse ${className}`}
      aria-hidden
    />
  );
}

function JobCardSkeleton() {
  return (
    <article
      className="rounded-lg border border-[#E5E7EB] bg-white px-4 py-3.5 shadow-sm"
      aria-hidden
    >
      <div className="flex items-start justify-between gap-3">
        <SkeletonLine className="h-4 w-[min(75%,240px)]" />
        <div className="flex shrink-0 items-center gap-2">
          <SkeletonLine className="h-4 w-24" />
          <SkeletonLine className="h-6 w-[88px] shrink-0 rounded-full" />
        </div>
      </div>
      <div className="mt-2">
        <SkeletonLine className="h-3 w-full max-w-[320px]" />
      </div>
      <div className="mt-2">
        <SkeletonLine className="h-3.5 w-full max-w-[260px]" />
      </div>
    </article>
  );
}

export function ViewJobsListSkeleton() {
  return (
    <div
      className="flex flex-col gap-3"
      aria-busy="true"
      aria-label="Loading jobs"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-1 shrink-0">
        <SkeletonLine className="h-9 w-[132px] rounded-lg" />
        <div className="flex flex-wrap items-end gap-2 flex-1 min-w-0 justify-end">
          <SkeletonLine className="h-9 w-[157px] rounded-lg" />
          <SkeletonLine className="h-9 w-[140px] rounded-lg" />
          <SkeletonLine className="h-9 w-9 rounded-lg shrink-0" />
        </div>
      </div>
      <div className="flex flex-col gap-3">
        {[0, 1, 2, 3].map((i) => (
          <JobCardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}
