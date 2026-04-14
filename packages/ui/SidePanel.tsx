import type { ReactNode } from "react";
import { AddActionPlusIcon } from "./AddActionPlusIcon";
import { FiPlus } from "react-icons/fi";

export interface SidePanelProps {
  title: string;
  addLabel?: string;
  onAdd?: () => void;
  children: ReactNode;
  showPlusIcon?: boolean;
}

export function SidePanel({
  title,
  addLabel,
  onAdd,
  children,
  showPlusIcon = false,
}: SidePanelProps) {
  return (
    <div className="w-full bg-white rounded-lg border-[0.5px] border-[#3C3C434A]">
      <div className="flex items-center justify-between px-4 py-2 rounded-t-lg bg-[#F9FAFB] border-b-[0.5px] border-[#3C3C434A] min-h-[48px]">
        <h3 className="text-foreground text-sm font-semibold">{title}</h3>
        {onAdd && (
          <button
            type="button"
            onClick={onAdd}
            className="box-border flex h-[34px] min-h-[34px] min-w-[80px] shrink-0 cursor-pointer items-center justify-center gap-[8px] rounded-lg border-[0.5px] border-[#3C3C434A] bg-white px-2 text-sm font-medium text-label transition-colors hover:bg-gray-100"
          >
            {
              showPlusIcon ? (
                <FiPlus className="block shrink-0 text-[#0D2B46] w-4 h-4" />
              ) : (
                <AddActionPlusIcon className="text-current" />
              )
            }
            {addLabel}
          </button>
        )}
      </div>
      <div className="flex flex-col gap-2 p-3">{children}</div>
    </div>
  );
}
