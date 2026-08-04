import { useIntl } from "react-intl";

interface FormBuilderCanvasSkeletonProps {
  viewMode: "desktop" | "mobile";
}

function SectionCardSkeleton() {
  return (
    <div className="rounded-lg border border-[#E5E7EB] bg-white overflow-hidden">
      <div className="flex items-center gap-2 px-3 py-2.5 border-b border-[#E5E7EB] bg-[#F9FAFB]">
        <div className="h-4 w-4 shrink-0 bg-gray-200 rounded animate-pulse" />
        <div className="h-4 w-40 max-w-[60%] bg-gray-200 rounded animate-pulse" />
        <div className="ms-auto flex items-center gap-2">
          <div className="h-5 w-5 bg-gray-200 rounded animate-pulse" />
          <div className="h-5 w-5 bg-gray-200 rounded animate-pulse" />
        </div>
      </div>
      <div className="p-3 flex flex-col gap-2">
        <div className="h-9 w-full bg-gray-200 rounded animate-pulse" />
        <div className="h-9 w-full bg-gray-200 rounded animate-pulse" />
      </div>
    </div>
  );
}

function ConfirmationBlockSkeleton() {
  const intl = useIntl();
  return (
    <div className="mt-6 w-full min-w-0">
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-[#9CA3AF] m-0">
        {intl.formatMessage({
          id: "settings.requestsBookings.confirmation.canvasLabel",
        })}
      </p>
      <div className="rounded-lg border border-[#E5E7EB] bg-[#F3F4F6] p-4 flex flex-col gap-3">
        <div className="h-6 w-56 max-w-[70%] bg-gray-200 rounded animate-pulse" />
        <div className="h-4 w-full bg-gray-200 rounded animate-pulse" />
        <div className="h-4 w-3/4 bg-gray-200 rounded animate-pulse" />
      </div>
    </div>
  );
}

export function FormBuilderCanvasSkeleton({
  viewMode,
}: FormBuilderCanvasSkeletonProps) {
  return (
    <div
      className={`bg-white rounded-lg border border-[#E5E7EB] p-4 sm:p-6 ${
        viewMode === "mobile" ? "max-w-[375px] mx-auto w-full" : "w-full"
      }`}
      aria-hidden
    >
      <div className="h-5 w-44 max-w-[70%] bg-gray-200 rounded animate-pulse mb-4" />
      <div className="flex flex-col gap-4">
        <SectionCardSkeleton />
        <SectionCardSkeleton />
      </div>
      <ConfirmationBlockSkeleton />
    </div>
  );
}
