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

/** Skeleton for a section card: gray header bar + body with skeleton fields. */
function SectionCardSkeleton({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`bg-white rounded-lg border-[0.5px] border-[#3C3C434A]/29 ${className}`}
      aria-hidden
    >
      <div className="flex items-center px-4 gap-4 rounded-t-lg bg-[#F9FAFB] border-b-[0.5px] border-[#3C3C434A]/29">
        <SkeletonLine className="w-40 h-5 py-3" />
      </div>
      <div className="p-4 flex flex-col gap-5">{children}</div>
    </div>
  );
}

/** Skeleton for section with title + outline button (e.g. Additional contacts, Property addresses). */
function SectionWithButtonSkeleton({
  children,
  className = "",
}: {
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`w-full bg-white rounded-lg border-[0.5px] border-[#3C3C434A]/29 ${className}`}
      aria-hidden
    >
      <div className="flex items-center justify-between px-4 py-3 rounded-t-lg bg-[#F9FAFB] border-b-[0.5px] border-[#3C3C434A]/29">
        <SkeletonLine className="w-36 h-5" />
        <div className="h-9 w-28 bg-gray-200 rounded animate-pulse" />
      </div>
      {children ?? (
        <div className="p-4">
          <SkeletonLine className="w-full max-w-sm h-4" />
        </div>
      )}
    </div>
  );
}

/**
 * Skeleton for the add/edit client form. Mirrors ClientForm layout:
 * header (back + title, buttons), Primary contact, Communication, Additional contacts, Property addresses.
 */
export function ClientFormSkeleton() {
  const isMobile = useMediaQuery("(max-width: 1000px)");
  const containerWidth = isMobile ? "w-full" : "w-[960px] max-w-[960px]";
  const headerWidth = isMobile ? "w-full" : "w-[960px]";

  return (
    <div
      className={`min-h-screen bg-[#EEEEEE] ${isMobile ? "px-4" : "px-0"}`}
      aria-busy="true"
      aria-label="Loading form"
    >
      <div className="w-full flex flex-col items-center">
        {/* Header: back + title | buttons */}
        <div className="w-full flex items-center justify-center py-[15px]">
          <div
            className={`flex items-center justify-between ${headerWidth}`}
            aria-hidden
          >
            <div className="flex gap-2 items-center">
              <div className="h-4 w-4 bg-gray-200 rounded animate-pulse" />
              <SkeletonLine className="w-36 h-6" />
            </div>
            <div className="flex gap-2">
              <div className="h-9 w-40 bg-gray-200 rounded animate-pulse" />
              <div className="h-9 w-28 bg-gray-200 rounded animate-pulse" />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-5 pb-10">
          {/* Primary contact section */}
          <SectionCardSkeleton className={containerWidth}>
            <div className="flex flex-col md:flex-row gap-2 w-full items-start">
              <div className="w-full md:w-[106px] md:min-w-[106px]">
                <SkeletonLine className="w-12 h-3 mb-2" />
                <SkeletonInput />
              </div>
              <div className="w-full md:flex-1">
                <SkeletonLine className="w-20 h-3 mb-2" />
                <SkeletonInput />
              </div>
              <div className="w-full md:flex-1">
                <SkeletonLine className="w-20 h-3 mb-2" />
                <SkeletonInput />
              </div>
            </div>
            <div>
              <SkeletonLine className="w-24 h-3 mb-2" />
              <SkeletonInput className="w-full" />
            </div>
            <div className="flex items-center gap-2">
              <div className="h-5 w-5 bg-gray-200 rounded animate-pulse shrink-0" />
              <SkeletonLine className="w-40 h-4" />
            </div>
          </SectionCardSkeleton>

          {/* Communication section */}
          <SectionCardSkeleton className={containerWidth}>
            <div>
              <SkeletonLine className="w-24 h-3 mb-2" />
              <div className="flex gap-2">
                <div className="h-[38px] w-20 bg-gray-200 rounded-lg animate-pulse shrink-0" />
                <SkeletonInput className="flex-1" />
              </div>
            </div>
            <div>
              <SkeletonLine className="w-14 h-3 mb-2" />
              <SkeletonInput className="w-full" />
            </div>
            <div>
              <SkeletonLine className="w-20 h-3 mb-2" />
              <SkeletonInput className="w-full" />
            </div>
            <SkeletonLine className="w-44 h-4" />
          </SectionCardSkeleton>

          {/* Additional contacts section */}
          <SectionWithButtonSkeleton className={containerWidth}>
            <div className="p-4">
              <SkeletonLine className="w-full max-w-sm h-4" />
            </div>
          </SectionWithButtonSkeleton>

          {/* Property addresses section */}
          <SectionWithButtonSkeleton className={containerWidth}>
            <div className="p-4">
              <SkeletonLine className="w-full max-w-sm h-4" />
            </div>
          </SectionWithButtonSkeleton>
        </div>
      </div>
    </div>
  );
}
