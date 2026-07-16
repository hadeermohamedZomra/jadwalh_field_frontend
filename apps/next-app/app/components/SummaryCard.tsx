'use client'

import type { ReactNode } from 'react'
import { MapPin } from 'lucide-react'

export interface SummaryCardProps {
  /** Primary title (e.g. client name, property name). */
  title: string
  /** Secondary lines under the title (address, email, etc.). Empty values are skipped. */
  lines?: Array<string | null | undefined>
  /** Icon shown in the purple tile. Defaults to MapPin. */
  icon?: ReactNode
  className?: string
}

/**
 * Reusable summary strip used at the top of Client Hub detail pages
 * (quotes, requests, etc.): icon tile + title + optional secondary lines.
 */
export function SummaryCard({
  title,
  lines = [],
  icon,
  className = '',
}: SummaryCardProps) {
  const visibleLines = lines.map((l) => l?.trim()).filter(Boolean) as string[]

  return (
    <div
      className={`flex items-start gap-3 rounded-lg border border-gray-200 bg-white p-4 ${className}`}
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#efeeff]">
        {icon ?? <MapPin size={18} color="#4f46e5" strokeWidth={1.6} />}
      </span>
      <div className="min-w-0">
        <div className="text-sm font-semibold text-gray-900">{title}</div>
        {visibleLines.map((line) => (
          <div key={line} className="mt-0.5 break-words text-[13px] text-gray-500">
            {line}
          </div>
        ))}
      </div>
    </div>
  )
}
