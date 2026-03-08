import type { ReactNode } from 'react'
import { HiPlus } from 'react-icons/hi2'

export interface SidePanelProps {
  title: string
  addLabel?: string
  onAdd?: () => void
  children: ReactNode
}

export function SidePanel({ title, addLabel, onAdd, children }: SidePanelProps) {
  return (
    <div className="w-full bg-white rounded-lg border-[0.5px] border-[#3C3C434A]/29">
      <div className="flex items-center justify-between px-4 py-2 rounded-t-lg bg-[#F9FAFB] border-b-[0.5px] border-[#3C3C434A]/29 min-h-[48px]">
        <h3 className="text-foreground text-sm">{title}</h3>
        {onAdd && (
          <button
            type="button"
            onClick={onAdd}
            className="flex items-center gap-1.5 px-3 h-[34px] w-[80px] justify-center text-xs font-medium text-foreground border-[0.5px] border-[#3C3C434A]/29 rounded-lg hover:bg-gray-100 transition-colors bg-white cursor-pointer shrink-0"
          >
            <HiPlus className="w-4 h-4" />
            {addLabel}
          </button>
        )}
      </div>
      <div className="flex flex-col gap-2 p-3">{children}</div>
    </div>
  )
}
