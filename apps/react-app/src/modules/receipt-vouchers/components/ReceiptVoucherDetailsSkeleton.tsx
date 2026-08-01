export function ReceiptVoucherDetailsSkeleton() {
  return (
    <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-[#EEEEEE]">
      <div className="sticky top-0 z-10 flex w-full shrink-0 min-h-[64px] border-b-[0.5px] border-[#E5E7EB] bg-[#EEEEEE]">
        <div className="mx-auto flex min-h-[64px] w-[960px] max-w-[960px] flex-col items-start justify-between gap-4 py-[15px] md:flex-row md:items-center md:gap-0">
          <div className="flex min-w-0 items-center gap-2">
            <div className="h-5 w-5 animate-pulse rounded bg-gray-200" />
            <div className="h-5 w-48 animate-pulse rounded bg-gray-200" />
          </div>
          <div className="flex items-center gap-2">
            <div className="h-9 w-16 animate-pulse rounded-lg bg-gray-200" />
            <div className="h-9 w-16 animate-pulse rounded-lg bg-gray-200" />
          </div>
        </div>
      </div>
      <div className="flex w-full flex-col items-center">
        <div className="flex flex-row items-start mt-5 gap-4 pb-10 w-[960px] max-w-[960px]">
          <div className="flex min-w-0 flex-1 flex-col gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 animate-pulse rounded-xl bg-gray-200" />
            ))}
          </div>
          <div className="w-[314px] shrink-0 space-y-4">
            <div className="h-48 animate-pulse rounded-xl bg-gray-200" />
            <div className="h-32 animate-pulse rounded-xl bg-gray-200" />
          </div>
        </div>
      </div>
    </div>
  );
}
