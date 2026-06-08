function SkeletonBlock({ className = "" }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded bg-[#E5E7EB] ${className}`}
      aria-hidden
    />
  );
}

const ROW_COUNT = 4;

/** Table skeleton for the select-jobs-to-invoice modal. */
export function SelectJobsToInvoiceModalSkeleton() {
  return (
    <div
      className="overflow-x-auto"
      aria-busy="true"
      aria-label="Loading jobs"
    >
      <table className="w-full min-w-[640px] border-collapse text-sm">
        <thead>
          <tr className="border-b border-[#E5E7EB] text-start text-xs font-medium text-[#6B7280]">
            <th className="w-10 py-2 pe-2" aria-hidden />
            <th className="py-2 pe-3">
              <SkeletonBlock className="h-3 w-12" />
            </th>
            <th className="py-2 pe-3">
              <SkeletonBlock className="h-3 w-10" />
            </th>
            <th className="py-2 pe-3">
              <SkeletonBlock className="h-3 w-14" />
            </th>
            <th className="py-2 pe-3 text-end">
              <SkeletonBlock className="ms-auto h-3 w-16" />
            </th>
            <th className="py-2 text-end">
              <SkeletonBlock className="ms-auto h-3 w-14" />
            </th>
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: ROW_COUNT }, (_, index) => (
            <tr
              key={index}
              className="border-b border-[#F3F4F6] align-middle"
            >
              <td className="py-3 pe-2">
                <SkeletonBlock className="h-5 w-5 rounded" />
              </td>
              <td className="py-3 pe-3">
                <SkeletonBlock className="h-6 w-[88px] rounded-full" />
              </td>
              <td className="py-3 pe-3">
                <SkeletonBlock className="h-4 w-[min(180px,70%)]" />
              </td>
              <td className="py-3 pe-3">
                <SkeletonBlock className="h-4 w-[min(120px,55%)]" />
              </td>
              <td className="py-3 pe-3 text-end">
                <SkeletonBlock className="ms-auto h-4 w-16" />
              </td>
              <td className="py-3 text-end">
                <SkeletonBlock className="ms-auto h-4 w-14" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
