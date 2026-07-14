export function RequestDetailSkeleton() {
  return (
    <>
      <div className="flex items-center gap-3 bg-white p-4 rounded-lg animate-pulse">
        <span className="flex w-10 h-10 shrink-0 rounded-[10px] bg-gray-200" />
        <div className="flex flex-col gap-2">
          <div className="h-4 w-32 rounded bg-gray-200" />
          <div className="h-3 w-48 rounded bg-gray-200" />
        </div>
      </div>

      <div className="rounded-lg border border-gray-200 bg-white p-5 animate-pulse">
        <div className="mb-5 h-6 w-20 rounded-full bg-gray-200" />

        <div className="mb-5 grid grid-cols-2 gap-4">
          <div className="flex flex-col gap-2">
            <div className="h-3 w-12 rounded bg-gray-200" />
            <div className="h-4 w-24 rounded bg-gray-200" />
          </div>
        </div>

        <div className="h-px bg-gray-200" />

        <div className="mt-5 h-3 w-20 rounded bg-gray-200" />
        <div className="mt-2 space-y-2">
          <div className="h-3 w-full rounded bg-gray-200" />
          <div className="h-3 w-5/6 rounded bg-gray-200" />
          <div className="h-3 w-2/3 rounded bg-gray-200" />
        </div>

        <div className="mt-5 h-px bg-gray-200" />

        <div className="mt-5 h-3 w-28 rounded bg-gray-200" />
        <div className="mt-3 flex gap-2">
          <div className="size-20 rounded-lg bg-gray-200" />
          <div className="size-20 rounded-lg bg-gray-200" />
        </div>
      </div>
    </>
  )
}
