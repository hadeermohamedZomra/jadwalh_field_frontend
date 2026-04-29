import type { ReactNode } from "react";
import { useMediaQuery } from "usehooks-ts";

function SkeletonLine({ className = "" }: { className?: string }) {
  return (
    <div
      className={`h-4 animate-pulse rounded bg-gray-200 ${className}`}
      aria-hidden
    />
  );
}

function SettingsCardSkeleton({ children }: { children: ReactNode }) {
  return (
    <div className="w-full rounded-lg bg-white ring-[0.5px] ring-[#3C3C434A]">
      <div className="flex min-h-[52px] items-center justify-between gap-3 rounded-t-lg border-b-[0.5px] border-[#3C3C434A] bg-[#F9FAFB] px-4 py-2 sm:py-0">
        <SkeletonLine className="my-2.5 h-5 w-40 sm:my-3.5" />
        <div
          className="h-[34px] w-20 shrink-0 animate-pulse rounded bg-gray-200"
          aria-hidden
        />
      </div>
      {children}
    </div>
  );
}

/** Placeholder for Business Profile (essential, brand, social) while the GET is loading. */
export function BusinessProfileSkeleton() {
  const isMobile = useMediaQuery("(max-width: 1000px)");
  const widthClass = isMobile ? "w-full" : "w-[630px] max-w-[630px]";

  return (
    <div
      className={`flex flex-col gap-5 ${widthClass}`}
      aria-busy="true"
      aria-label="Loading business profile"
    >
      <SettingsCardSkeleton>
        <div className="flex flex-col gap-5 p-4">
          <SkeletonLine className="h-3 w-full max-w-md" />
          <div className="flex flex-col gap-2">
            <SkeletonLine className="h-3.5 w-20" />
            <SkeletonLine className="h-2.5 w-full max-w-sm" />
            <SkeletonLine className="h-[100px] w-full rounded-lg" />
          </div>
          <div className="flex flex-col gap-2">
            <SkeletonLine className="h-3.5 w-24" />
            <SkeletonLine className="h-2.5 w-full max-w-sm" />
            <SkeletonLine className="h-[100px] w-full rounded-lg" />
          </div>
          <div className="flex flex-col gap-2">
            <SkeletonLine className="h-3.5 w-28" />
            <SkeletonLine className="h-2.5 w-full max-w-sm" />
            <SkeletonLine className="h-[100px] w-full rounded-lg" />
          </div>
        </div>
      </SettingsCardSkeleton>

      <SettingsCardSkeleton>
        <div className="flex flex-col gap-6 p-4">
          <div className="flex flex-col gap-2">
            <SkeletonLine className="h-4 w-32" />
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
              <SkeletonLine className="h-14 w-full rounded-lg" />
              <SkeletonLine className="h-14 w-full rounded-lg" />
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <SkeletonLine className="h-3.5 w-24" />
            <SkeletonLine className="h-[120px] w-full rounded-lg" />
          </div>
        </div>
      </SettingsCardSkeleton>

      <SettingsCardSkeleton>
        <div className="flex flex-col gap-5 p-4">
          <SkeletonLine className="h-3 w-full max-w-md" />
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="flex flex-col gap-2">
                <SkeletonLine className="h-3.5 w-24" />
                <SkeletonLine className="h-[38px] w-full rounded-lg" />
              </div>
            ))}
          </div>
        </div>
      </SettingsCardSkeleton>
    </div>
  );
}
