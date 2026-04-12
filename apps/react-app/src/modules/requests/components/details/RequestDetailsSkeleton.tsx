import { useMediaQuery } from "usehooks-ts";

function SkeletonLine({ className = "" }: { className?: string }) {
  return (
    <div
      className={`bg-gray-200 rounded animate-pulse ${className}`}
      aria-hidden
    />
  );
}

function OverviewPanelSkeleton() {
  return (
    <div
      className="w-full bg-white rounded-lg border-[0.5px] border-[#3C3C434A]"
      aria-hidden
    >
      <div className="flex items-center justify-between px-4 py-2 rounded-t-lg bg-[#F9FAFB] border-b-[0.5px] border-[#3C3C434A] min-h-[48px]">
        <SkeletonLine className="w-20 h-4" />
      </div>
      <div className="px-4 pt-3 pb-4 flex flex-col">
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <SkeletonLine className="w-14 h-3" />
            <SkeletonLine className="w-20 h-5 rounded-full" />
          </div>
          <div className="flex items-center justify-between">
            <SkeletonLine className="w-20 h-3" />
            <SkeletonLine className="w-16 h-3" />
          </div>
          <div className="flex items-center justify-between">
            <SkeletonLine className="w-12 h-3" />
            <SkeletonLine className="w-28 h-3" />
          </div>
        </div>
        <div
          className="border-t-[0.5px] border-[#3C3C434A] -mx-4 mt-3"
          aria-hidden
        />
        <div className="pt-3">
          <SkeletonLine className="w-20 h-3 mb-2" />
          <SkeletonLine className="w-full h-3 mb-1" />
          <SkeletonLine className="w-3/4 h-3" />
        </div>
        <div
          className="border-t-[0.5px] border-[#3C3C434A] -mx-4 mt-3"
          aria-hidden
        />
        <div className="pt-3">
          <SkeletonLine className="w-48 h-3 mb-2" />
          <div className="size-8 rounded-lg bg-gray-200 animate-pulse shrink-0 border border-[#E5E7EB]" />
        </div>
      </div>
    </div>
  );
}

function NotesPanelSkeleton() {
  return (
    <div
      className="w-full bg-white rounded-lg border-[0.5px] border-[#3C3C434A]"
      aria-hidden
    >
      <div className="flex items-center justify-between px-4 py-2 rounded-t-lg bg-[#F9FAFB] border-b-[0.5px] border-[#3C3C434A] min-h-[48px]">
        <SkeletonLine className="w-16 h-4" />
      </div>
      <div className="p-4">
        <SkeletonLine className="w-full h-16 rounded-lg" />
      </div>
    </div>
  );
}

export function RequestDetailsSkeleton() {
  const isMobile = useMediaQuery("(max-width: 1000px)");
  const containerWidth = isMobile ? "w-full" : "w-[960px] max-w-[960px]";

  return (
    <div
      className={`-m-6 min-h-[calc(100vh-4rem)] bg-[#f5f5f5] ${isMobile ? "px-4" : "px-0"}`}
      style={{ minHeight: "var(--app-content-height)" }}
      aria-busy="true"
      aria-label="Loading request details"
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
              <SkeletonLine className="w-48 h-6" />
            </div>
            <div className="flex items-center gap-2">
              <div
                className="h-[34px] w-20 bg-gray-200 rounded-lg animate-pulse"
                aria-hidden
              />
              <div
                className="h-[34px] w-20 bg-gray-200 rounded-lg animate-pulse"
                aria-hidden
              />
            </div>
          </div>
        </div>

        {/* Two-column layout */}
        <div
          className={`flex ${isMobile ? "flex-col" : "flex-row items-start"} gap-4 pb-10 ${containerWidth}`}
        >
          {/* Left column */}
          <div className="flex-1 min-w-0 flex flex-col gap-4">
            {/* Client card skeleton */}
            <div
              className="w-full bg-white rounded-lg border-[0.5px] border-[#3C3C434A] px-4 h-[80px] flex items-center gap-3"
              aria-hidden
            >
              <div className="w-12 h-12 rounded-full bg-gray-200 animate-pulse shrink-0" />
              <div className="flex-1 min-w-0">
                <SkeletonLine className="w-32 h-4 mb-1.5" />
                <SkeletonLine className="w-48 h-3" />
              </div>
              <div className="w-[35px] h-[34px] bg-gray-200 rounded-lg animate-pulse shrink-0" />
            </div>

            {/* Schedule card skeleton */}
            <div
              className="w-full bg-white rounded-lg border-[0.5px] border-[#3C3C434A] px-5 py-4"
              aria-hidden
            >
              <SkeletonLine className="w-36 h-5 mb-3" />
              <SkeletonLine className="w-full h-3 mb-4" />
              <div className="border-t-[0.5px] border-[#3C3C434A] mb-4" />
              <div className="grid grid-cols-3 gap-4">
                <div className="flex flex-col gap-2">
                  <SkeletonLine className="w-16 h-3" />
                  <SkeletonLine className="w-28 h-4" />
                  <SkeletonLine className="w-36 h-3" />
                </div>
                <div className="flex flex-col gap-2">
                  <SkeletonLine className="w-12 h-3" />
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-gray-200 animate-pulse" />
                    <SkeletonLine className="w-20 h-3" />
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <SkeletonLine className="w-28 h-3" />
                  <SkeletonLine className="w-40 h-3" />
                  <SkeletonLine className="w-44 h-3" />
                </div>
              </div>
            </div>
          </div>

          {/* Right column */}
          <div
            className={`${isMobile ? "w-full" : "w-[314px]"} shrink-0 space-y-4`}
          >
            <OverviewPanelSkeleton />
            <NotesPanelSkeleton />
          </div>
        </div>
      </div>
    </div>
  );
}
