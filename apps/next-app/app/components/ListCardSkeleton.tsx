interface ListCardSkeletonProps {
  count?: number
}

export function ListCardSkeleton({ count = 3 }: ListCardSkeletonProps) {
  return (
    <div className="flex flex-col gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="block rounded-xl border border-gray-200 bg-white px-5 py-4 animate-pulse"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="h-3 w-20 rounded bg-gray-200" />
            <div className="h-5 w-16 rounded-full bg-gray-200" />
          </div>
          <div className="mt-3 h-4 w-3/4 rounded bg-gray-200" />
          <div className="mt-4 flex items-center justify-between border-t border-gray-200 pt-3">
            <div className="flex gap-4">
              <div className="h-3 w-24 rounded bg-gray-200" />
              <div className="h-3 w-32 rounded bg-gray-200" />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
