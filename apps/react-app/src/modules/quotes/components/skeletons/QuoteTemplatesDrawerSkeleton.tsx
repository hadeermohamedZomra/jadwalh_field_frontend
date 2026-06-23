const TEMPLATE_ROW_COUNT = 3;

function QuoteTemplateRowSkeleton() {
  return (
    <div className="rounded-lg border border-[#E5E7EB] bg-white px-4 py-3">
      <div className="h-4 w-40 animate-pulse rounded bg-gray-200" />
      <div className="mt-2 h-3 w-32 animate-pulse rounded bg-gray-200" />
      <div className="mt-2 h-3 w-24 animate-pulse rounded bg-gray-200" />
    </div>
  );
}

export function QuoteTemplatesDrawerSkeleton() {
  return (
    <div className="mt-4 space-y-3" aria-hidden>
      {Array.from({ length: TEMPLATE_ROW_COUNT }, (_, index) => (
        <QuoteTemplateRowSkeleton key={index} />
      ))}
    </div>
  );
}
