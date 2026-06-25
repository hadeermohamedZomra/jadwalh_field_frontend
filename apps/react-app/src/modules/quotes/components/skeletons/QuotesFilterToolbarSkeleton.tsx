export function QuotesFilterToolbarSkeleton() {
  return (
    <div
      className="flex flex-wrap items-center justify-between gap-4"
      aria-hidden
    >
      <div className="flex items-center gap-1">
        <div className="h-[18px] w-24 animate-pulse rounded bg-gray-200" />
        <div className="h-3 w-10 animate-pulse rounded bg-gray-200" />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="h-[38px] w-[160px] animate-pulse rounded-lg bg-gray-200" />
        <div className="h-[38px] w-[140px] animate-pulse rounded-lg bg-gray-200" />
        <div className="h-[38px] w-[120px] animate-pulse rounded-lg bg-gray-200" />
        <div className="h-[38px] w-[240px] animate-pulse rounded-lg bg-gray-200" />
      </div>
    </div>
  );
}
