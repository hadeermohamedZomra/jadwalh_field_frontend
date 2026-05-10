import { useIntl } from "react-intl";

function SkeletonLine({ className = "" }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded bg-gray-200 ${className}`}
      aria-hidden
    />
  );
}

function SectionSkeleton({ withDescription = true }: { withDescription?: boolean }) {
  return (
    <section className="overflow-hidden rounded-lg border border-[#3C3C434A] bg-white">
      <header className="border-b border-[#3C3C434A] bg-[#F9FAFB] px-4 py-3">
        <SkeletonLine className="h-5 w-56 max-w-[75%]" />
        {withDescription ? (
          <SkeletonLine className="mt-2 h-4 w-full max-w-xl" />
        ) : null}
      </header>
      <div className="space-y-4 p-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <SkeletonLine className="h-[120px] min-h-[100px] flex-1 rounded-lg" />
          <SkeletonLine className="h-[120px] min-h-[100px] flex-1 rounded-lg" />
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <SkeletonLine className="h-[120px] min-h-[100px] flex-1 rounded-lg" />
          <SkeletonLine className="h-[120px] min-h-[100px] flex-1 rounded-lg" />
        </div>
        <div className="flex items-center justify-between gap-3 pt-2">
          <div className="min-w-0 flex-1 space-y-2">
            <SkeletonLine className="h-4 w-40" />
            <SkeletonLine className="h-3 w-full max-w-sm" />
          </div>
          <SkeletonLine className="h-7 w-11 shrink-0 rounded-full" />
        </div>
      </div>
    </section>
  );
}

/** Placeholder while `GET …/settings/calendar` is loading. */
export function CalendarTabSkeleton() {
  const intl = useIntl();
  return (
    <div
      className="flex min-w-0 flex-col gap-4"
      aria-busy="true"
      aria-label={intl.formatMessage({ id: "loading" })}
    >
      <SkeletonLine className="h-8 w-48 max-w-[60%]" />

      <SectionSkeleton />

      <section className="overflow-hidden rounded-lg border border-[#3C3C434A] bg-white">
        <header className="border-b border-[#3C3C434A] bg-white px-4 py-3">
          <SkeletonLine className="h-5 w-44 max-w-[55%]" />
        </header>
        <div className="space-y-4 p-4">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"
            >
              <div className="min-w-0 flex-1 space-y-2">
                <SkeletonLine className="h-4 w-36" />
                <SkeletonLine className="h-3 w-full max-w-lg" />
              </div>
              <SkeletonLine className="h-[38px] w-full shrink-0 rounded-lg sm:w-[160px]" />
            </div>
          ))}
        </div>
      </section>

      <SectionSkeleton withDescription />

      <section className="overflow-hidden rounded-lg border border-[#3C3C434A] bg-white">
        <header className="border-b border-[#3C3C434A] bg-[#F9FAFB] px-4 py-3">
          <SkeletonLine className="h-5 w-52 max-w-[70%]" />
          <SkeletonLine className="mt-2 h-4 w-full max-w-2xl" />
        </header>
        <div className="p-4">
          <SkeletonLine className="h-14 w-full rounded-lg" />
          <div className="mt-4 space-y-2">
            {[1, 2, 3].map((i) => (
              <SkeletonLine key={i} className="h-[52px] w-full rounded-lg" />
            ))}
          </div>
          <div className="mt-4 flex justify-end border-t border-[#F3F4F6] pt-4">
            <SkeletonLine className="h-[38px] w-36 rounded-lg" />
          </div>
        </div>
      </section>

      <section className="overflow-hidden rounded-lg border border-[#3C3C434A] bg-white">
        <header className="border-b border-[#3C3C434A] bg-white px-4 py-3">
          <SkeletonLine className="h-5 w-48 max-w-[65%]" />
        </header>
        <div className="space-y-3 p-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex w-full min-w-0 items-start gap-3">
              <SkeletonLine className="mt-1 h-10 w-10 shrink-0 rounded" />
              <div className="min-w-0 flex-1 space-y-2">
                <SkeletonLine className="h-4 w-full max-w-md" />
                <SkeletonLine className="h-3 w-28" />
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="sticky bottom-0 z-10 -mx-0.5 flex min-w-0 flex-wrap justify-end gap-3 bg-[#F3F4F6] px-2 py-4">
        <SkeletonLine className="h-[38px] w-24 rounded-lg" />
        <SkeletonLine className="h-[38px] w-28 rounded-lg" />
      </div>
    </div>
  );
}
