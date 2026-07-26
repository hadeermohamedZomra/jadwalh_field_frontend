export function InvoiceDetailSkeleton() {
  return (
    <div className="animate-pulse overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
      <div className="flex flex-col gap-6 p-5 sm:flex-row sm:justify-between sm:p-6 md:p-8">
        <div className="flex flex-col gap-3">
          <div className="h-3 w-24 rounded bg-gray-200" />
          <div className="h-7 w-44 rounded bg-gray-200" />
          <div className="mt-4 h-3 w-20 rounded bg-gray-200" />
          <div className="h-4 w-40 rounded bg-gray-200" />
          <div className="h-3 w-56 rounded bg-gray-200" />
          <div className="h-3 w-32 rounded bg-gray-200" />
        </div>
        <div className="flex flex-col items-start gap-3 sm:items-end">
          <div className="h-6 w-24 rounded-md bg-gray-200" />
          <div className="h-20 w-full rounded-lg bg-gray-100 sm:w-[220px]" />
        </div>
      </div>

      <div className="px-5 pb-6 sm:px-6 md:px-8 md:pb-8">
        <div className="flex gap-4 border-b-2 border-gray-200 py-3">
          <div className="h-3 flex-1 rounded bg-gray-200" />
          <div className="h-3 w-10 rounded bg-gray-200" />
          <div className="h-3 w-20 rounded bg-gray-200" />
          <div className="h-3 w-20 rounded bg-gray-200" />
        </div>
        <div className="space-y-4 py-4">
          <div className="h-14 rounded bg-gray-100" />
          <div className="h-14 rounded bg-gray-100" />
        </div>
        <div className="mt-4 flex flex-col items-end gap-2">
          <div className="h-4 w-48 rounded bg-gray-100" />
          <div className="h-4 w-48 rounded bg-gray-100" />
          <div className="mt-1 h-5 w-52 border-t border-gray-200 pt-3">
            <div className="h-4 w-full rounded bg-gray-200" />
          </div>
        </div>
      </div>

      <div className="border-t border-gray-100 bg-gray-50/60 p-5 sm:p-6 md:px-8 md:py-6">
        <div className="h-3 w-2/3 rounded bg-gray-200" />
        <div className="mt-3 h-3 w-full rounded bg-gray-200" />
      </div>
    </div>
  )
}
