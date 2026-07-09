import type { ReactNode } from "react";

interface SurfaceProps {
  title: string;
  children: ReactNode;
}

export function Surface({ title, children }: SurfaceProps) {
  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
      <div className="border-b border-gray-200 bg-gray-50 px-4 py-3 text-[14px] font-semibold text-gray-900">
        {title}
      </div>
      <div className="p-4">{children}</div>
    </div>
  );
}
