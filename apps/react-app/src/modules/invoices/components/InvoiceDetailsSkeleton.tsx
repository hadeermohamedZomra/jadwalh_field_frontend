import { useMediaQuery } from "usehooks-ts";

function SkeletonLine({ className = "" }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded bg-gray-200 ${className}`}
      aria-hidden
    />
  );
}

export function InvoiceDetailsSkeleton() {
  const isMobile = useMediaQuery("(max-width: 1000px)");
  const containerWidth = isMobile ? "w-full" : "w-[960px] max-w-[960px]";

  return (
    <div
      className={`flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-[#EEEEEE] ${isMobile ? "px-4" : "px-0"}`}
    >
      <div className="sticky top-0 z-10 flex w-full min-h-[64px] shrink-0 border-b-[0.5px] border-[#E5E7EB] bg-[#EEEEEE]">
        <div
          className={`mx-auto flex w-full items-center justify-between py-[15px] ${containerWidth}`}
        >
          <SkeletonLine className="h-6 w-48" />
          <div className="flex gap-2">
            <SkeletonLine className="h-9 w-20" />
            <SkeletonLine className="h-9 w-28" />
          </div>
        </div>
      </div>
      <div className="flex w-full flex-col items-center">
        <div
          className={`mt-5 flex ${isMobile ? "w-full flex-col" : "flex-row items-start"} gap-4 pb-10 ${containerWidth}`}
        >
          <div className="flex min-w-0 flex-1 flex-col gap-4">
            <SkeletonLine className="h-24 w-full rounded-xl" />
            <SkeletonLine className="h-40 w-full rounded-xl" />
            <SkeletonLine className="h-56 w-full rounded-xl" />
          </div>
          <div className={`${isMobile ? "w-full" : "w-[314px]"} shrink-0 space-y-4`}>
            <SkeletonLine className="h-64 w-full rounded-xl" />
            <SkeletonLine className="h-40 w-full rounded-xl" />
          </div>
        </div>
      </div>
    </div>
  );
}
