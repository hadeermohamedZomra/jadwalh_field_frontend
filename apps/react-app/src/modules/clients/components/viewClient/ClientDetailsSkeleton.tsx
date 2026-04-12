import { useMediaQuery } from "usehooks-ts";

function SkeletonLine({ className = "" }: { className?: string }) {
  return (
    <div
      className={`bg-gray-200 rounded animate-pulse ${className}`}
      aria-hidden
    />
  );
}

function SidePanelSkeleton({ rows = 1 }: { rows?: number }) {
  return (
    <div
      className="bg-white rounded-lg border-[0.5px] border-[#3C3C434A]"
      aria-hidden
    >
      <div className="flex items-center justify-between px-4 py-3 rounded-t-lg bg-[#F9FAFB] border-b-[0.5px] border-[#3C3C434A]">
        <SkeletonLine className="w-24 h-4" />
        <div className="h-7 w-16 bg-gray-200 rounded animate-pulse" />
      </div>
      <div className="p-3 flex flex-col gap-2">
        {Array.from({ length: rows }).map((_, i) => (
          <div
            key={i}
            className="flex items-center gap-3 px-4 py-3 bg-[#F9FAFB] rounded-lg border-[0.5px] border-[#3C3C434A]"
          >
            <div className="flex-1 flex flex-col gap-1.5">
              <SkeletonLine className="w-32 h-3" />
              <SkeletonLine className="w-24 h-3" />
            </div>
            <div className="h-6 w-6 bg-gray-200 rounded animate-pulse shrink-0" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function ClientDetailsSkeleton() {
  const isMobile = useMediaQuery("(max-width: 1000px)");
  const containerWidth = isMobile ? "w-full" : "w-[960px] max-w-[960px]";

  return (
    <div
      className={`-m-6 min-h-[calc(100vh-4rem)] bg-[#f5f5f5] ${isMobile ? "px-4" : "px-0"}`}
      style={{ minHeight: "var(--app-content-height)" }}
      aria-busy="true"
      aria-label="Loading client details"
    >
      <div className="w-full flex flex-col items-center">
        {/* Page header */}
        <div className="w-full border-b-[0.5px] border-[#3C3C434A] mb-[15px]">
          <div
            className={`flex items-center justify-between py-[15px] ${containerWidth} mx-auto`}
          >
            <div className="flex items-center gap-2">
              <div
                className="h-4 w-4 bg-gray-200 rounded animate-pulse"
                aria-hidden
              />
              <SkeletonLine className="w-36 h-6" />
            </div>
            <div
              className="h-9 w-24 bg-gray-200 rounded animate-pulse"
              aria-hidden
            />
          </div>
        </div>

        {/* Two-column layout */}
        <div
          className={`flex ${isMobile ? "flex-col" : "flex-row items-start"} gap-4 pb-10 ${containerWidth}`}
        >
          {/* Left column */}
          <div
            className={`${isMobile ? "w-full" : "flex-1"} min-w-0 space-y-4`}
          >
            {/* ClientInfoCard skeleton */}
            <div
              className="w-full bg-[#F9FAFB] rounded-lg border-[0.5px] border-[#3C3C434A]"
              aria-hidden
            >
              <div className="flex flex-col px-6 py-3">
                <SkeletonLine className="w-40 h-5 mb-2" />
                <SkeletonLine className="w-28 h-4" />
              </div>
              <div className="px-6 pb-4 flex items-center gap-2">
                <div className="h-5 w-14 bg-gray-200 rounded-full animate-pulse" />
                <div className="h-5 w-14 bg-gray-200 rounded-full animate-pulse" />
                <div className="h-5 w-16 bg-gray-200 rounded animate-pulse" />
              </div>
            </div>

            {/* ClientTabs skeleton */}
            <div
              className="bg-white rounded-lg border-[0.5px] border-[#3C3C434A] overflow-hidden"
              aria-hidden
            >
              {/* Tab bar */}
              <div className="flex border-b border-[#E5E7EB] px-4 gap-4 overflow-x-auto">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="py-3 shrink-0">
                    <SkeletonLine
                      className={`h-4 ${i === 0 ? "w-20" : "w-16"}`}
                    />
                  </div>
                ))}
              </div>
              {/* Tab content area */}
              <div className="p-4 flex flex-col gap-3">
                <SkeletonLine className="w-full h-3" />
                <SkeletonLine className="w-3/4 h-3" />
                <SkeletonLine className="w-1/2 h-3" />
              </div>
            </div>
          </div>

          {/* Right column */}
          <div
            className={`${isMobile ? "w-full" : "w-[340px]"} shrink-0 space-y-4`}
          >
            <SidePanelSkeleton rows={2} />
            <SidePanelSkeleton rows={1} />
            <SkeletonLine className="w-48 h-3 mx-auto" />
          </div>
        </div>
      </div>
    </div>
  );
}
