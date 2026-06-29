import { useMediaQuery } from "usehooks-ts";

function SkeletonBar({ className = "" }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded bg-gray-200 ${className}`}
      aria-hidden
    />
  );
}

function SkeletonCard() {
  return (
    <div className="w-full rounded-lg border-[0.5px] border-[#3C3C434A] bg-white shadow-none">
      <div className="flex items-center gap-2 border-b-[0.5px] border-[#3C3C434A] bg-[#F9FAFB] px-5 py-[13px]">
        <SkeletonBar className="h-5 w-32" />
      </div>
      <div className="space-y-3 p-5">
        {[1, 2].map((row) => (
          <div key={row} className="flex items-center justify-between gap-4">
            <div className="flex-1 space-y-1.5">
              <SkeletonBar className="h-4 w-44" />
              <SkeletonBar className="h-3 w-64" />
            </div>
            <SkeletonBar className="h-6 w-9 shrink-0 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function ClientHubSkeleton() {
  const isMobile = useMediaQuery("(max-width: 1000px)");

  return (
    <div
      className={`${isMobile ? "w-full" : "w-[630px] max-w-[630px]"} flex flex-col gap-6 pb-8`}
      aria-busy="true"
    >
      {[1, 2, 3, 4, 5, 6].map((card) => (
        <SkeletonCard key={card} />
      ))}
      <SkeletonBar className="h-[38px] w-36 self-start rounded-lg" />
    </div>
  );
}
