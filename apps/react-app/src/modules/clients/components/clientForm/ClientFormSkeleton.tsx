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

/** Skeleton for a section card: gray header + body. `big` = title + description (Primary contact only). */
function SectionCardSkeleton({
  children,
  className = "",
  headerVariant = "big",
}: {
  children: React.ReactNode;
  className?: string;
  /** `big` matches ClientFormSectionHeader; `simple` = title row only (e.g. Communication). */
  headerVariant?: "big" | "simple";
}) {
  return (
    <div
      className={`bg-white rounded-lg border-[0.5px] border-[#3C3C434A]/29 ${className}`}
      aria-hidden
    >
      {headerVariant === "big" ? (
        <div className="rounded-t-lg border-b-[0.5px] border-[#3C3C434A]/29 bg-[#F9FAFB] px-6 py-4">
          <div className="flex flex-col gap-1">
            <SkeletonLine className="h-5 w-48" />
            <SkeletonLine className="h-4 w-full max-w-xl" />
            <SkeletonLine className="h-4 w-full max-w-lg" />
          </div>
        </div>
      ) : (
        <div className="flex items-center rounded-t-lg border-b-[0.5px] border-[#3C3C434A]/29 bg-[#F9FAFB] px-4">
          <SkeletonLine className="my-3 h-5 w-32" />
        </div>
      )}
      <div className="flex flex-col gap-5 p-6">{children}</div>
    </div>
  );
}

/**
 * Skeleton for section with optional header.
 * `big` = ClientFormSectionHeader-style (title + description, Property addresses).
 * `simple` = title row + description lines (legacy; unused in current form skeleton).
 */
function SectionWithButtonSkeleton({
  children,
  className = "",
  headerVariant = "simple",
}: {
  children?: React.ReactNode;
  className?: string;
  headerVariant?: "big" | "simple";
}) {
  return (
    <div
      className={`w-full rounded-lg border-[0.5px] border-[#3C3C434A]/29 bg-white ${className}`}
      aria-hidden
    >
      {headerVariant === "big" ? (
        <div className="rounded-t-lg border-b-[0.5px] border-[#3C3C434A]/29 bg-[#F9FAFB] px-6 py-4">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <SkeletonLine className="h-5 w-40" />
            <SkeletonLine className="h-4 w-full max-w-xl" />
            <SkeletonLine className="h-4 w-full max-w-md" />
          </div>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between rounded-t-lg border-b-[0.5px] border-[#3C3C434A]/29 bg-[#F9FAFB] px-4 py-3">
            <SkeletonLine className="h-5 w-36" />
            <div className="h-9 w-28 shrink-0 rounded bg-gray-200 animate-pulse" />
          </div>
          <div className="px-4 pt-3">
            <SkeletonLine className="h-4 w-full max-w-xl" />
            <SkeletonLine className="mt-1 h-4 w-full max-w-lg" />
          </div>
        </>
      )}
      {children ?? (
        <div className="p-4">
          <SkeletonLine className="h-4 w-full max-w-sm" />
        </div>
      )}
    </div>
  );
}

/**
 * Skeleton for the add/edit client form. Mirrors ClientForm layout:
 * header (back + title, buttons); one card (Primary + Communication + nested Additional); Property addresses.
 */
export function ClientFormSkeleton() {
  const isMobile = useMediaQuery("(max-width: 1000px)");
  const containerWidth = isMobile
    ? "w-full"
    : "w-[960px] max-w-[960px] min-w-[960px] shrink-0 grow-0";
  const headerWidth = isMobile
    ? "w-full"
    : "w-[960px] min-w-[960px] shrink-0 grow-0 basis-[960px]";

  return (
    <div
      className={`bg-[#EEEEEE] ${isMobile ? "px-4" : "px-0"}`}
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
              <div className="h-[20px] w-[20px] shrink-0 bg-gray-200 rounded animate-pulse" />
              <SkeletonLine className="w-36 h-6" />
            </div>
            <div className="flex gap-2">
              <div className="h-[34px] w-[196px] bg-gray-200 rounded animate-pulse" />
              <div className="h-9 w-28 bg-gray-200 rounded animate-pulse" />
            </div>
          </div>
        </div>

        <div className="flex w-full max-w-full flex-col items-center gap-5 pb-10">
          {/* Primary contact card: primary fields + Communication + nested Additional contacts */}
          <SectionCardSkeleton className={containerWidth}>
            <div className="flex w-full flex-col items-start gap-2 md:flex-row">
              <div className="w-full shrink-0 md:w-[117px] md:max-w-[117px]">
                <SkeletonLine className="mb-2 h-3 w-12" />
                <SkeletonInput />
              </div>
              <div className="w-full md:flex-1">
                <SkeletonLine className="mb-2 h-3 w-20" />
                <SkeletonInput />
              </div>
              <div className="w-full md:flex-1">
                <SkeletonLine className="mb-2 h-3 w-20" />
                <SkeletonInput />
              </div>
            </div>
            <div>
              <SkeletonLine className="mb-2 h-3 w-24" />
              <SkeletonInput className="w-full" />
            </div>
            <div className="flex items-center gap-2">
              <div className="h-5 w-5 shrink-0 rounded bg-gray-200 animate-pulse" />
              <SkeletonLine className="h-4 w-40" />
            </div>

            <div className="flex flex-col gap-5">
              <SkeletonLine className="h-6 w-32" />
              <div>
                <SkeletonLine className="mb-2 h-3 w-24" />
                <div className="flex gap-2">
                  <div className="h-[38px] w-20 shrink-0 rounded-lg bg-gray-200 animate-pulse" />
                  <SkeletonInput className="flex-1" />
                </div>
              </div>
              <div>
                <SkeletonLine className="mb-2 h-3 w-14" />
                <SkeletonInput className="w-full" />
              </div>
              <div>
                <SkeletonLine className="mb-2 h-3 w-20" />
                <SkeletonInput className="w-full" />
              </div>
              <SkeletonLine className="h-4 w-44" />
            </div>

            <div className="w-full overflow-hidden rounded-lg border-[0.5px] border-[#3C3C434A]/29 bg-[#F9FAFB]">
              <div className="flex items-center border-b-[0.5px] border-[#3C3C434A]/29 px-4 py-3">
                <SkeletonLine className="h-4 w-36" />
              </div>
              <div className="flex flex-col gap-5 p-4">
                <div className="flex flex-col gap-[8px]">
                  <div className="flex flex-col gap-1">
                    <SkeletonLine className="h-4 w-full max-w-xl" />
                    <SkeletonLine className="h-4 w-full max-w-lg" />
                  </div>
                  <div className="flex h-[34px] w-[134px] items-center gap-2 rounded bg-gray-200 px-3 animate-pulse">
                    <div className="h-4 w-4 shrink-0 rounded-sm bg-gray-300" />
                    <div className="h-3 flex-1 rounded bg-gray-300" />
                  </div>
                </div>
              </div>
            </div>
          </SectionCardSkeleton>

          {/* Property addresses section */}
          <SectionWithButtonSkeleton
            className={containerWidth}
            headerVariant="big"
          >
            <div className="flex flex-col gap-[8px] p-6">
              <SkeletonLine className="h-4 w-full max-w-sm" />
              <div className="flex h-[34px] w-[169px] items-center gap-2 rounded bg-gray-200 px-3 animate-pulse">
                <div className="h-4 w-4 shrink-0 rounded-sm bg-gray-300" />
                <div className="h-3 flex-1 rounded bg-gray-300" />
              </div>
            </div>
          </SectionWithButtonSkeleton>
        </div>
      </div>
    </div>
  );
}
