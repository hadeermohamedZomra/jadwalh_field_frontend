function SkeletonBlock({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded bg-gray-200 ${className}`} aria-hidden />;
}

/** Skeleton for the products/services list content area only. */
export function ProductsServicesListSkeleton() {
  return (
    <div className="flex-1" role="status" aria-busy="true">
      <span className="sr-only">Loading</span>

      <div className="hidden sm:flex h-full flex-col">
        <div className="h-[38px] bg-[#F9FAFB] px-4">
          <div className="flex h-full items-center justify-between">
            <SkeletonBlock className="h-3 w-16" />
            <SkeletonBlock className="h-3 w-24" />
            <SkeletonBlock className="h-3 w-12" />
            <SkeletonBlock className="h-3 w-10" />
          </div>
        </div>

        <div className="flex-1 min-h-[456px] bg-white">
          {[1, 2, 3, 4, 5].map((row) => (
            <div
              key={row}
              className={`flex h-[34px] items-center px-4 ${row < 5 ? "border-b border-[#F3F4F6]" : ""}`}
            >
              <SkeletonBlock className="h-3 w-24" />
              <SkeletonBlock className="ml-[112px] h-3 w-40" />
              <SkeletonBlock className="ml-auto h-3 w-16" />
              <SkeletonBlock className="ml-[48px] h-4 w-4 rounded" />
            </div>
          ))}
        </div>

        <div className="flex h-[62px] items-center justify-between bg-[#F9FAFB] px-3 py-3">
          <SkeletonBlock className="h-[38px] w-[240px] rounded-[4px]" />
          <SkeletonBlock className="h-4 w-32" />
        </div>
      </div>

      <div className="sm:hidden divide-y divide-[#F3F4F6]">
        {[1, 2, 3, 4].map((item) => (
          <div key={item} className="flex items-start justify-between gap-3 px-4 py-3">
            <div className="min-w-0 flex-1 space-y-2">
              <SkeletonBlock className="h-3 w-28" />
              <SkeletonBlock className="h-3 w-36" />
              <SkeletonBlock className="h-3 w-16" />
            </div>
            <SkeletonBlock className="h-5 w-5 rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}
