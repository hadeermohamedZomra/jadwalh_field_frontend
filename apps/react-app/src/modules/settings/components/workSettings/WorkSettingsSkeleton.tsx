import type { ReactNode } from "react";
import { useIntl } from "react-intl";
import { useMediaQuery } from "usehooks-ts";

function SkeletonBar({ className = "" }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded bg-[#E5E7EB] ${className}`}
      aria-hidden
    />
  );
}

function SkeletonCard({
  withSectionHeader,
  children,
}: {
  withSectionHeader?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="rounded-lg border-[0.5px] border-[#3C3C434A] bg-white shadow-none">
      {withSectionHeader ? (
        <div className="rounded-t-lg border-b border-[#3C3C434A] bg-[#F9FAFB] px-4 py-3">
          <SkeletonBar className="h-5 w-36" />
        </div>
      ) : null}
      {children}
    </div>
  );
}

/** Placeholder layout while work settings GET is loading. */
export function WorkSettingsSkeleton() {
  const { formatMessage } = useIntl();
  const isMobile = useMediaQuery("(max-width: 1000px)");
  const widthClass = isMobile ? "w-full" : "w-[630px] max-w-[630px]";

  return (
    <div
      className={`work-settings-root flex flex-col gap-5 ${widthClass}`}
      aria-busy="true"
      aria-label={formatMessage({ id: "settings.workSettings.loading" })}
    >
      <SkeletonCard>
        <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 flex-col gap-2">
            <SkeletonBar className="h-4 w-40" />
            <SkeletonBar className="h-3 w-full max-w-md" />
          </div>
          <SkeletonBar className="h-8 w-14 shrink-0 rounded-full sm:ml-4" />
        </div>
        <div className="px-4 pb-4 sm:w-[240px]">
          <SkeletonBar className="h-10 w-full rounded-md" />
        </div>
      </SkeletonCard>

      <SkeletonCard withSectionHeader>
        <div className="flex flex-col gap-4 p-4">
          <div className="space-y-2 border-b border-[#E5E7EB] pb-4">
            <SkeletonBar className="h-4 w-32" />
            <div className="flex flex-wrap gap-2">
              {[1, 2, 3, 4].map((i) => (
                <SkeletonBar key={i} className="h-9 w-[72px] rounded-full" />
              ))}
            </div>
          </div>
          <div className="space-y-3 border-b border-[#E5E7EB] pb-4">
            <SkeletonBar className="h-4 w-44" />
            <div className="flex flex-col gap-3">
              <SkeletonBar className="h-14 w-full rounded-md" />
              <SkeletonBar className="h-14 w-full rounded-md" />
            </div>
          </div>
          <div className="space-y-2 border-b border-[#E5E7EB] pb-4">
            <SkeletonBar className="h-4 w-28" />
            <SkeletonBar className="h-3 w-full max-w-sm" />
            <SkeletonBar className="h-10 w-full rounded-md" />
          </div>
          <div className="space-y-2">
            <SkeletonBar className="h-4 w-48" />
            <div className="overflow-hidden rounded-lg border border-[#E5E7EB]">
              <div className="grid grid-cols-2 gap-0 bg-[#F9FAFB] px-4 py-2.5">
                <SkeletonBar className="h-3 w-16" />
                <SkeletonBar className="h-3 w-14" />
              </div>
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="grid grid-cols-2 gap-0 border-t border-[#E5E7EB] px-4 py-2"
                >
                  <SkeletonBar className="h-4 w-28" />
                  <SkeletonBar className="h-4 w-24" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </SkeletonCard>

      <SkeletonCard withSectionHeader>
        <div className="flex flex-col gap-4 p-4">
          <div className="flex flex-col gap-3 border-b border-[#E5E7EB] pb-4">
            <SkeletonBar className="h-4 w-36" />
            <SkeletonBar className="h-10 w-full rounded-md" />
            <SkeletonBar className="h-5 w-full max-w-md rounded" />
          </div>
          <div className="space-y-3 border-b border-[#E5E7EB] pb-4">
            <SkeletonBar className="h-4 w-32" />
            <SkeletonBar className="h-3 w-full max-w-lg" />
            <div className="flex flex-col gap-2 sm:flex-row sm:gap-3">
              <SkeletonBar className="h-10 min-w-0 flex-1 rounded-md" />
              <SkeletonBar className="h-10 min-w-0 flex-1 rounded-md" />
            </div>
            <div className="overflow-hidden rounded-lg border border-[#E5E7EB]">
              <div className="grid grid-cols-[1fr_88px_40px] gap-0 bg-[#F9FAFB] sm:grid-cols-[1fr_120px_44px]">
                <SkeletonBar className="m-2.5 h-3 w-20" />
                <SkeletonBar className="m-2.5 mx-auto h-3 w-8" />
                <div />
              </div>
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="grid grid-cols-[1fr_88px_40px] items-center gap-0 border-t border-[#E5E7EB] sm:grid-cols-[1fr_120px_44px]"
                >
                  <SkeletonBar className="m-2.5 h-4 max-w-[200px] w-[70%]" />
                  <SkeletonBar className="mx-auto h-4 w-10" />
                  <SkeletonBar className="mx-auto h-6 w-6 rounded" />
                </div>
              ))}
            </div>
            <SkeletonBar className="h-4 w-24" />
          </div>
          <div className="space-y-2 border-b border-[#E5E7EB] pb-4">
            <SkeletonBar className="h-4 w-40" />
            <SkeletonBar className="h-3 w-full max-w-lg" />
            <SkeletonBar className="h-5 w-full max-w-xl rounded" />
          </div>
          <div className="space-y-2">
            <SkeletonBar className="h-4 w-28" />
            {[1, 2, 3].map((i) => (
              <SkeletonBar key={i} className="h-5 w-full max-w-md rounded" />
            ))}
          </div>
        </div>
      </SkeletonCard>

      <SkeletonCard withSectionHeader>
        <div className="space-y-4 p-4">
          <div className="space-y-2">
            <SkeletonBar className="h-4 w-48" />
            <SkeletonBar className="h-10 w-full rounded-md" />
          </div>
          <div className="space-y-2">
            <SkeletonBar className="h-4 w-44" />
            <SkeletonBar className="h-3 w-full max-w-md" />
            <SkeletonBar className="min-h-[132px] w-full rounded-lg" />
          </div>
        </div>
      </SkeletonCard>

      <SkeletonCard>
        <div className="flex flex-col gap-2 p-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 flex-col gap-2">
            <SkeletonBar className="h-4 w-40" />
            <SkeletonBar className="h-3 w-full max-w-md" />
            <SkeletonBar className="h-3 w-32" />
          </div>
          <SkeletonBar className="h-8 w-14 shrink-0 rounded-full" />
        </div>
      </SkeletonCard>

      <div className="flex justify-end gap-2 pt-1">
        <SkeletonBar className="h-9 w-24 rounded-md" />
      </div>
    </div>
  );
}
