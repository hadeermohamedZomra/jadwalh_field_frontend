export function NewQuoteModalSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-hidden>
      <div className="overflow-hidden rounded-lg border border-[#E5E7EB]">
        <div className="border-b border-[#E5E7EB] px-4 py-3">
          <div className="h-4 w-28 animate-pulse rounded bg-gray-200" />
        </div>
        <div className="space-y-0">
          {Array.from({ length: 3 }, (_, index) => (
            <div
              key={index}
              className={`px-4 py-3 ${
                index < 2 ? "border-b border-[#E5E7EB]" : ""
              }`}
            >
              <div className="h-4 w-40 animate-pulse rounded bg-gray-200" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
