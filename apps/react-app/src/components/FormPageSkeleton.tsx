import { useLayoutEffect } from "react";
import { useIntl } from "react-intl";
import { useMediaQuery } from "usehooks-ts";
import { useLayout } from "@/contexts/LayoutContext";

function SkeletonLine({ className = "" }: { className?: string }) {
  return <div className={`bg-gray-200 rounded animate-pulse ${className}`} />;
}

export function FormPageSkeleton() {
  const { locale } = useIntl();
  const isRTL = locale === "ar";
  const isMobile = useMediaQuery("(max-width: 1000px)");
  const { setHideSidebar } = useLayout();

  useLayoutEffect(() => {
    setHideSidebar(true);
    return () => setHideSidebar(false);
  }, [setHideSidebar]);

  const containerWidth = isMobile ? "w-full" : "w-[960px] max-w-[960px]";

  return (
    <div
      className={`flex h-full min-h-0 mb-5 min-w-0 flex-1 flex-col overflow-hidden bg-[#EEEEEE] ${isRTL ? "rtl" : "ltr"} ${isMobile ? "px-4" : "px-0"}`}
    >
      <div className="flex w-full flex-col items-center py-4">
        <div className={`${containerWidth} flex flex-col gap-5`}>
          <div className="rounded-lg border-[0.5px] border-[#3C3C434A] bg-white p-4 md:p-6">
            <SkeletonLine className="h-5 w-40 mb-5" />
            <div className="flex flex-col gap-4">
              <SkeletonLine className="h-10 w-full" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <SkeletonLine className="h-10 w-full" />
                <SkeletonLine className="h-10 w-full" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <SkeletonLine className="h-10 w-full" />
                <SkeletonLine className="h-10 w-full" />
              </div>
            </div>
          </div>

          <div className="rounded-lg border-[0.5px] border-[#3C3C434A] bg-white p-4 md:p-6">
            <SkeletonLine className="h-5 w-44 mb-4" />
            <SkeletonLine className="h-20 w-full mb-3" />
            <SkeletonLine className="h-20 w-full" />
          </div>

          <div className="rounded-lg border-[0.5px] border-[#3C3C434A] bg-white p-4 md:p-6">
            <SkeletonLine className="h-5 w-24 mb-4" />
            <SkeletonLine className="h-16 w-full" />
          </div>
        </div>
      </div>
    </div>
  );
}
