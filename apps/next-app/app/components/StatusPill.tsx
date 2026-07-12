'use client'

export type StatusPillVariant = "warning" | "success" | "danger" | "info" | "neutral" | "default";

const variantStyles: Record<StatusPillVariant, { bg: string; dot: string }> = {
  warning: { bg: "#fff7ed", dot: "#c2410c" },
  success: { bg: "#f0fdf4", dot: "#15803d" },
  danger: { bg: "#fef2f2", dot: "#dc2626" },
  info: { bg: "#efeeff", dot: "#4f46e5" },
  neutral: { bg: "#f3f4f6", dot: "#9ca3af" },
  default: { bg: "#f3f4f6", dot: "#6b7280" },
};

export interface StatusPillProps {
  label: string;
  variant: StatusPillVariant;
}

export function StatusPill({ label, variant }: StatusPillProps) {
  const s = variantStyles[variant];
  return (
    <span
      className="inline-flex items-center gap-2 rounded-full pl-[8px] pr-[10px] py-0.5 text-xs leading-normal"
      style={{ color: "#374151", backgroundColor: s.bg }}
    >
      <span
        className="size-2 shrink-0 rounded-full"
        style={{ backgroundColor: s.dot }}
        aria-hidden
      />
      {label}
    </span>
  );
}
