function SkeletonLine({ className = '' }: { className?: string }) {
  return (
    <div
      className={`h-4 bg-gray-200 rounded animate-pulse ${className}`}
      aria-hidden
    />
  )
}

/** Skeleton for the grid/card list content area only */
export function TeamManagementListSkeleton() {
  return (
    <>
      {/* Grid skeleton - Desktop */}
      <div className="hidden sm:block border-t border-[#E5E7EB]">
        <div className="h-10 bg-[#F9FAFB] flex items-center px-4 gap-4 border-b border-[#E5E7EB]">
          <SkeletonLine className="w-12 h-3" />
          <SkeletonLine className="w-16 h-3" />
          <SkeletonLine className="w-12 h-3" />
        </div>
        {[1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className={`h-16 flex items-center px-4 gap-4 ${i < 5 ? 'border-b border-[#F3F4F6]' : ''}`}
          >
            <div className="flex flex-col gap-1">
              <SkeletonLine className="w-24 h-3" />
              <SkeletonLine className="w-16 h-3" />
            </div>
            <SkeletonLine className="w-32 h-3" />
            <SkeletonLine className="w-6 h-6 rounded" />
          </div>
        ))}
      </div>

      {/* Card list skeleton - Mobile */}
      <div className="sm:hidden divide-y divide-[#F3F4F6]">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="px-4 py-3 flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1 flex flex-col gap-1">
              <SkeletonLine className="w-28 h-3" />
              <SkeletonLine className="w-20 h-3" />
              <SkeletonLine className="w-36 h-3" />
              <SkeletonLine className="w-16 h-3" />
            </div>
            <div className="h-6 w-6 bg-gray-200 rounded animate-pulse shrink-0" aria-hidden />
          </div>
        ))}
      </div>
    </>
  )
}
