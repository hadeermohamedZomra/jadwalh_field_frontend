import { useMediaQuery } from 'usehooks-ts'

function SkeletonLine({ className = '' }: { className?: string }) {
  return (
    <div
      className={`h-4 bg-gray-200 rounded animate-pulse ${className}`}
      aria-hidden
    />
  )
}

export function BusinessHoursTabSkeleton() {
  const isMobile = useMediaQuery('(max-width: 1000px)')

  return (
    <div
      className={`${isMobile ? 'w-full' : 'w-[630px] max-w-[630px]'} bg-white rounded-lg ring-[0.5px] ring-[#3C3C434A]`}
    >
      <div className="flex items-center px-4 gap-4 relative rounded-t-lg bg-[#F9FAFB] border-b-[0.5px] border-[#3C3C434A]">
        <SkeletonLine className="w-28 h-5 py-[12px]" />
      </div>
      <div className="p-4 flex flex-col gap-5">
        <SkeletonLine className="w-full max-w-md h-3" />
        <div className="bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
          {[1, 2, 3, 4, 5, 6, 7].map((i) => (
            <div
              key={i}
              className={`flex items-center h-[44px] justify-between px-3 py-[10px] ${i < 7 ? 'border-b border-[#E5E7EB]' : ''}`}
            >
              <SkeletonLine className="w-16 h-3" />
              <SkeletonLine className="w-20 h-3" />
            </div>
          ))}
        </div>
        <div className="h-[30px] w-full bg-gray-200 rounded-md animate-pulse" aria-hidden />
      </div>
    </div>
  )
}
