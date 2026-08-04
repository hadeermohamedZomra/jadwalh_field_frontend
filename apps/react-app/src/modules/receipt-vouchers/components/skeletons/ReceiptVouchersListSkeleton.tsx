function SkeletonLine({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded bg-gray-200 ${className}`} />;
}

const ROW_COUNT = 10;

function ReceiptVoucherRowSkeleton() {
  return (
    <article
      className="flex items-center justify-between w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-2.5 shadow-sm"
      aria-hidden
    >
      <div className="mt-1.5 flex flex-col items-start gap-3">
        <SkeletonLine className="h-4 w-28" />
        <SkeletonLine className="h-3.5 w-40 max-w-full" />
        <div className="flex items-center gap-2">
          <SkeletonLine className="h-3.5 w-24" />
          <SkeletonLine className="h-3.5 w-20" />
        </div>
      </div>
      <div className="flex flex-col items-center justify-between gap-3">
        <SkeletonLine className="h-4 w-24" />
        <div className="flex items-center gap-2">
          <SkeletonLine className="h-3.5 w-10" />
          <SkeletonLine className="h-3.5 w-10" />
        </div>
      </div>
    </article>
  );
}

export function ReceiptVouchersListSkeleton() {
  return (
    <div className="flex flex-col gap-2" aria-hidden>
      {Array.from({ length: ROW_COUNT }, (_, index) => (
        <ReceiptVoucherRowSkeleton key={index} />
      ))}
    </div>
  );
}
