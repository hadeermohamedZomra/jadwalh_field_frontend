export function AppointmentDetailSkeleton() {
  return (
    <>
      <div className="flex items-center gap-3 bg-white p-4 rounded-lg animate-pulse">
        <span className="flex w-10 h-10 shrink-0 rounded-[10px] bg-gray-200" />
        <div className="flex flex-col gap-2">
          <div className="h-4 w-48 rounded bg-gray-200" />
          <div className="h-3 w-32 rounded bg-gray-200" />
        </div>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-5 animate-pulse">
        <div className="mb-4 flex gap-3">
          <div className="h-6 w-20 rounded-full bg-gray-200" />
          <div className="h-6 w-16 rounded-full bg-gray-200" />
        </div>

        <div className="mb-5 grid grid-cols-2 gap-4">
          <div className="flex flex-col gap-2">
            <div className="h-3 w-16 rounded bg-gray-200" />
            <div className="h-4 w-32 rounded bg-gray-200" />
          </div>
        </div>

        <div className="h-px bg-gray-200" />

        <div className="mt-5 flex flex-col gap-4">
          <div className="h-3 w-32 rounded bg-gray-200" />
          <div className="flex gap-4">
            {[1, 2].map((i) => (
              <div key={i} className="flex flex-col items-center gap-2">
                <div className="size-14 rounded-full bg-gray-200" />
                <div className="h-3 w-16 rounded bg-gray-200" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  )
}
