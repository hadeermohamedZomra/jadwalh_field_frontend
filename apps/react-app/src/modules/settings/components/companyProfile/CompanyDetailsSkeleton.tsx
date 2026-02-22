import { useMediaQuery } from "usehooks-ts";

function SkeletonLine({ className = "" }: { className?: string }) {
  return (
    <div
      className={`h-4 bg-gray-200 rounded animate-pulse ${className}`}
      aria-hidden
    />
  );
}

function SkeletonInput({ className = "" }: { className?: string }) {
  return (
    <div
      className={`h-[38px] bg-gray-200 rounded-lg animate-pulse ${className}`}
      aria-hidden
    />
  );
}

function SkeletonField() {
  return (
    <div className="flex flex-col gap-2">
      <SkeletonLine className="w-24 h-3" />
      <SkeletonInput />
    </div>
  );
}

export function CompanyDetailsSkeleton() {
  const isMobile = useMediaQuery("(max-width: 1000px)");
  const cardClass = `${isMobile ? "w-full" : "w-[630px] max-w-[630px]"} bg-white rounded-lg border-[0.5px] border-[#3C3C434A]`;

  return (
    <div className="flex gap-5 flex-col">
      {/* Company Details Card */}
      <div className={cardClass}>
        <div className="flex items-center px-4 py-2 gap-4 rounded-t-lg bg-[#F9FAFB] border-b-[0.5px] border-[#3C3C434A]">
          <SkeletonLine className="w-36 h-5 my-2 py-[12px]" />
        </div>
        <div className="p-4 flex flex-col gap-5">
          {[1, 2, 3, 4, 5].map((i) => (
            <SkeletonField key={i} />
          ))}
          <SkeletonLine className="w-20  h-5" />
          {[6, 7, 8].map((i) => (
            <SkeletonField key={i} />
          ))}
          <div className="flex gap-2">
            <SkeletonInput className="flex-1" />
            <div className="h-9 w-20 bg-gray-200 rounded animate-pulse" aria-hidden />
          </div>
        </div>
      </div>

      {/* Regional Details Card */}
      <div className={cardClass}>
        <div className="flex items-center px-4 py-2 gap-4 rounded-t-lg bg-[#F9FAFB] border-b-[0.5px] border-[#3C3C434A]">
          <SkeletonLine className="w-32  h-5 py-[12px]" />
        </div>
        <div className="p-4 flex flex-col gap-5">
          {[1, 2, 3, 4, 5].map((i) => (
            <SkeletonField key={i} />
          ))}
        </div>
      </div>

      {/* Business Hours Card */}
      <div className={cardClass}>
        <div className="flex items-center px-4 py-2 gap-4 rounded-t-lg bg-[#F9FAFB] border-b-[0.5px] border-[#3C3C434A]">
          <SkeletonLine className="w-28 h-5 py-[12px]" />
        </div>
        <div className="p-4 flex flex-col gap-5">
          <SkeletonLine className="w-full max-w-md h-3" />
          <div className="bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
            {[1, 2, 3, 4, 5, 6, 7].map((i) => (
              <div
                key={i}
                className={`flex items-center h-[44px] justify-between px-3 py-[10px] ${i < 7 ? "border-b border-[#E5E7EB]" : ""}`}
              >
                <SkeletonLine className="w-16 h-3" />
                <SkeletonLine className="w-20 h-3" />
              </div>
            ))}
          </div>
          <div className="h-10 w-full bg-gray-200 rounded animate-pulse" aria-hidden />
        </div>
      </div>

      {/* Buttons */}
      <div className="flex justify-between mb-4">
        <div className="h-[34px] w-28 bg-gray-200 rounded animate-pulse" aria-hidden />
        <div className="h-[34px] w-20 bg-gray-200 rounded animate-pulse" aria-hidden />
      </div>
    </div>
  );
}
