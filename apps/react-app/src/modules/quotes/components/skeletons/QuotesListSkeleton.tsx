import { QuoteCardSkeleton } from "./QuoteCardSkeleton";
import { QuotesFilterToolbarSkeleton } from "./QuotesFilterToolbarSkeleton";
import { QuotesStatsRowSkeleton } from "./QuotesStatsRowSkeleton";

const CARD_COUNT = 9;

export function QuotesListCardsSkeleton() {
  return (
    <div className="relative grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 min-[2500px]:grid-cols-4">
      {Array.from({ length: CARD_COUNT }, (_, index) => (
        <QuoteCardSkeleton key={index} />
      ))}
    </div>
  );
}

/**
 * Skeleton for the quotes list content area: stats row, filters, and card grid.
 */
export function QuotesListSkeleton() {
  return (
    <div className="relative flex min-h-0 flex-col gap-3 isolate">
      <QuotesStatsRowSkeleton />
      <div className="relative py-3">
        <QuotesFilterToolbarSkeleton />
      </div>
      <QuotesListCardsSkeleton />
    </div>
  );
}
