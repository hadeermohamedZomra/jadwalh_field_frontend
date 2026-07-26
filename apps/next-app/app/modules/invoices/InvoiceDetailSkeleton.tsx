export function InvoiceDetailSkeleton() {
  return (
    <>
      <div className="flex items-center gap-3 rounded-lg bg-white p-4 animate-pulse">
        <span className="flex h-10 w-10 shrink-0 rounded-[10px] bg-gray-200" />
        <div className="flex flex-col gap-2">
          <div className="h-4 w-48 rounded bg-gray-200" />
          <div className="h-3 w-64 rounded bg-gray-200" />
          <div className="h-3 w-40 rounded bg-gray-200" />
        </div>
      </div>

      <div className="animate-pulse rounded-xl border border-gray-200 bg-white p-5">
        <div className="mb-5 flex items-center gap-3">
          <div className="h-5 w-32 rounded bg-gray-200" />
          <div className="h-6 w-24 rounded-full bg-gray-200" />
        </div>

        <div className="mb-5 grid grid-cols-2 gap-4">
          <div className="flex flex-col gap-2">
            <div className="h-3 w-16 rounded bg-gray-200" />
            <div className="h-4 w-32 rounded bg-gray-200" />
          </div>
          <div className="flex flex-col gap-2">
            <div className="h-3 w-16 rounded bg-gray-200" />
            <div className="h-4 w-32 rounded bg-gray-200" />
          </div>
        </div>

        <div className="h-px bg-gray-200" />

        <div className="mt-5 h-3 w-28 rounded bg-gray-200" />
        <div className="mt-3 space-y-3">
          <div className="h-16 rounded-lg bg-gray-200" />
          <div className="h-16 rounded-lg bg-gray-200" />
        </div>

        <div className="mt-5 h-px bg-gray-200" />

        <div className="mt-5 space-y-2">
          <div className="h-4 w-full rounded bg-gray-200" />
          <div className="h-4 w-full rounded bg-gray-200" />
          <div className="h-4 w-3/4 rounded bg-gray-200" />
        </div>
      </div>
    </>
  )
}
