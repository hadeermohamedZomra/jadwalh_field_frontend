import { useMediaQuery } from "usehooks-ts";

function SkeletonLine({ className = "" }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded bg-gray-200 ${className}`}
      aria-hidden
    />
  );
}

function ModuleCardSkeleton() {
  return (
    <div className="flex flex-col overflow-hidden rounded-lg border-[0.5px] border-[#3C3C434A] bg-white">
      <div className="border-b border-[#3C3C434A] bg-[#F9FAFB] px-4 py-3">
        <SkeletonLine className="h-5 w-40" />
      </div>
      <div className="flex flex-1 flex-col gap-2 bg-white p-4">
        <div className="mt-1 flex min-w-0 flex-col gap-2">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="flex min-h-10 w-full min-w-0 items-center gap-2 rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] py-1 pl-1 pr-2"
            >
              <SkeletonLine className="h-5 w-5 shrink-0 rounded" />
              <div className="flex min-w-0 flex-1 items-center justify-between gap-2">
                <SkeletonLine className="h-3.5 w-[140px] max-w-[50%]" />
                <div className="hidden flex-1 items-center justify-end gap-2 sm:flex">
                  <SkeletonLine className="h-3 w-24" />
                </div>
                <SkeletonLine className="h-8 w-8 shrink-0 rounded" />
              </div>
            </div>
          ))}
        </div>
        <div className="pt-1">
          <SkeletonLine className="h-9 w-full max-w-[200px] rounded-md" />
        </div>
      </div>
    </div>
  );
}

/** Placeholder for Custom fields tab while the list GET is loading. */
export function CustomFieldsTabSkeleton() {
  const isMobile = useMediaQuery("(max-width: 1000px)");
  const widthClass = isMobile ? "w-full" : "w-[630px] max-w-[630px]";

  return (
    <div
      className={`${widthClass} flex min-h-0 min-w-0 flex-col gap-6`}
      aria-busy="true"
      aria-label="Loading custom fields"
    >
      <div className="flex flex-col gap-4">
        <ModuleCardSkeleton />
        <ModuleCardSkeleton />
        <ModuleCardSkeleton />
      </div>
    </div>
  );
}
