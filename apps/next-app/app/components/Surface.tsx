import type { ReactNode } from "react";

interface SurfaceProps {
  title: string;
  leftSideContent?: ReactNode;
  children: ReactNode;
}

export function Surface({ title, leftSideContent, children }: SurfaceProps) {
  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-gray-200 bg-gray-50 px-4 py-3">
        <div className="text-[14px] font-semibold text-gray-900">
          {title}
        </div>
        {leftSideContent && <div>{leftSideContent}</div>}
      </div>
      <div className="p-4">{children}</div>
    </div>
  );
}
