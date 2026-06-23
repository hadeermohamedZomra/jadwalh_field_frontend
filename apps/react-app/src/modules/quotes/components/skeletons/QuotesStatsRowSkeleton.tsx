const OVERVIEW_ROW_COUNT = 4;

function OverviewStatusCardSkeleton() {
  return (
    <div
      className="flex h-[172px] w-[288px] shrink-0 flex-col gap-3 overflow-hidden rounded-2xl bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.08)]"
      style={{ boxSizing: "border-box" }}
      aria-hidden
    >
      <div className="h-5 w-24 animate-pulse rounded bg-gray-200" />
      <div className="flex flex-col gap-1">
        {Array.from({ length: OVERVIEW_ROW_COUNT }, (_, index) => (
          <div key={index} className="flex items-center justify-between gap-2 py-0.5">
            <div className="flex min-w-0 items-center gap-2">
              <div className="h-[11px] w-[11px] shrink-0 animate-pulse rounded-full bg-gray-200" />
              <div className="h-3.5 w-28 animate-pulse rounded bg-gray-200" />
            </div>
            <div className="h-3.5 w-6 animate-pulse rounded bg-gray-200" />
          </div>
        ))}
      </div>
    </div>
  );
}

function QuoteMetricCardSkeleton() {
  return (
    <div
      className="flex h-[172px] w-[288px] shrink-0 flex-col gap-3 overflow-hidden rounded-2xl bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.08)]"
      style={{ boxSizing: "border-box" }}
      aria-hidden
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-col gap-2">
          <div className="h-5 w-32 animate-pulse rounded bg-gray-200" />
          <div className="h-3.5 w-24 animate-pulse rounded bg-gray-200" />
        </div>
        <div className="h-5 w-5 shrink-0 animate-pulse rounded bg-gray-200" />
      </div>
      <div className="flex flex-col gap-2">
        <div className="h-7 w-16 animate-pulse rounded bg-gray-200" />
        <div className="h-4 w-12 animate-pulse rounded bg-gray-200" />
      </div>
    </div>
  );
}

export function QuotesStatsRowSkeleton({ className = "" }: { className?: string }) {
  return (
    <div
      className={`relative flex flex-wrap items-stretch gap-4 ${className}`}
      aria-hidden
    >
      <OverviewStatusCardSkeleton />
      <QuoteMetricCardSkeleton />
      <QuoteMetricCardSkeleton />
      <QuoteMetricCardSkeleton />
    </div>
  );
}
