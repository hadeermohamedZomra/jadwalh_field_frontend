function SkeletonBar({ className = "" }: { className?: string }) {
  return (
    <div
      className={`rounded bg-gray-200 animate-pulse ${className}`}
      aria-hidden
    />
  );
}

function FieldSkeleton({ labelWidth }: { labelWidth: string }) {
  return (
    <div className="flex flex-col gap-1">
      <SkeletonBar className={`h-3.5 ${labelWidth}`} />
      <SkeletonBar className="h-[38px] w-full rounded-lg" />
    </div>
  );
}

/**
 * Placeholder layout while edit payload is loading (matches AddProductServiceModal form spacing).
 */
export function AddProductServiceModalSkeleton() {
  return (
    <div className="flex flex-col gap-4 px-[7px]" aria-hidden>
      <FieldSkeleton labelWidth="w-24" />
      <FieldSkeleton labelWidth="w-20" />
      <FieldSkeleton labelWidth="w-28" />
      <SkeletonBar className="h-[118px] w-full rounded-lg" />
      <hr className="border-[#E5E7EB]" />
      <SkeletonBar className="h-4 w-32" />
      <div className="grid grid-cols-3 gap-2">
        <FieldSkeleton labelWidth="w-16" />
        <FieldSkeleton labelWidth="w-20" />
        <FieldSkeleton labelWidth="w-24" />
      </div>
      <SkeletonBar className="h-5 w-52 rounded" />
      <hr className="border-[#E5E7EB]" />
      <div className="flex items-center gap-3 pt-0.5">
        <SkeletonBar className="h-7 w-11 shrink-0 rounded-full" />
        <SkeletonBar className="h-4 flex-1 max-w-[200px]" />
      </div>
    </div>
  );
}
