import { ClientCardSkeleton } from "./ClientCardSkeleton";

/** Skeleton for one stats card (matches StatsCard dimensions: 288x132). */
function StatsCardSkeleton() {
  return (
    <div
      className="h-[132px] w-[288px] shrink-0 rounded-2xl bg-white shadow-[0_1px_3px_rgba(0,0,0,0.08)] p-5 flex flex-col gap-3"
      style={{ boxSizing: "border-box" }}
      aria-hidden
    >
      <div className="flex items-center justify-between">
        <div className="h-6 w-24 bg-gray-200 rounded animate-pulse" />
        <div className="h-5 w-5 bg-gray-200 rounded animate-pulse" />
      </div>
      <div className="flex flex-col gap-1">
        <div className="h-7 w-12 bg-gray-200 rounded animate-pulse" />
        <div className="h-5 w-14 bg-gray-200 rounded animate-pulse" />
      </div>
    </div>
  );
}

/** Skeleton for the filter toolbar (title + count, date, status, search). */
function FilterToolbarSkeleton() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4" aria-hidden>
      <div className="flex items-center gap-1">
        <div className="h-[18px] w-24 bg-gray-200 rounded animate-pulse" />
        <div className="h-3 w-10 bg-gray-200 rounded animate-pulse" />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="h-[38px] w-[140px] bg-gray-200 rounded-lg animate-pulse" />
        <div className="h-[38px] w-[120px] bg-gray-200 rounded-lg animate-pulse" />
        <div className="h-[38px] w-[240px] bg-gray-200 rounded-lg animate-pulse" />
      </div>
    </div>
  );
}

const CARD_COUNT = 9;

/**
 * Full-page skeleton for the clients list: stats row, filter toolbar, and grid of client cards.
 * Matches the layout of ClientsPage when data is loaded.
 */
export function ClientsListSkeleton() {
  return (
    <div className="relative flex flex-col gap-6 min-h-0 isolate">
      <div className="relative flex flex-wrap gap-4 items-stretch shrink-0">
        <StatsCardSkeleton />
        <StatsCardSkeleton />
        <StatsCardSkeleton />
      </div>

      <div className="relative">
        <FilterToolbarSkeleton />
      </div>

      <div className="relative grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 min-[2500px]:grid-cols-4 gap-4">
        {Array.from({ length: CARD_COUNT }, (_, i) => (
          <ClientCardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}
