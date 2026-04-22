import type { ReactNode } from "react";
import { FiPlus } from "react-icons/fi";
import { SyncfusionButton } from "./SyncfusionButton";

export interface ListPagePrimaryActionButtonProps {
  label: ReactNode;
  onClick?: (e: unknown) => void;
  disabled?: boolean;
  className?: string;
  showIcon?: boolean;
}

export function ListPagePrimaryActionButton({
  label,
  onClick,
  disabled = false,
  className = "",
  showIcon = true,
}: ListPagePrimaryActionButtonProps) {
  return (
    <SyncfusionButton
      variant="primary"
      onClick={onClick}
      disabled={disabled}
      className={`${className} border-1 border-[#4F46E5] rounded-lg`}
      style={{ boxShadow: "none" }}
    >
      <span className="flex items-center justify-center gap-2 whitespace-nowrap">
        {showIcon && <FiPlus className="h-[18px] w-[18px] shrink-0 text-current" />}
        <span>{label}</span>
      </span>
    </SyncfusionButton>
  );
}
