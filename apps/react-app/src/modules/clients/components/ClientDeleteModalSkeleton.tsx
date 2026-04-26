/** Shown in the client delete confirmation dialog while activities/impact data is loading. */
export function ClientDeleteModalSkeleton() {
  return (
    <div
      className="flex flex-col gap-3 py-0.5"
      aria-busy="true"
      aria-live="polite"
    >
      <div className="h-4 w-full animate-pulse rounded bg-[#E5E7EB]" />
      <div className="h-4 w-[92%] animate-pulse rounded bg-[#E5E7EB]" />
      <div className="mt-2 h-8 w-full animate-pulse rounded-md bg-[#F3F4F6]" />
      <div className="h-8 w-full animate-pulse rounded-md bg-[#F3F4F6]" />
    </div>
  );
}
