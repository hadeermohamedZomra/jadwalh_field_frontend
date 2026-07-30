"use client";

export type StatusPillVariant =
  | "warning"
  | "success"
  | "danger"
  | "info"
  | "neutral"
  | "default";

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
      className="inline-flex max-w-full items-center gap-1.5 rounded-md px-1.5 py-1 text-[11px] font-medium leading-tight sm:text-xs sm:leading-none"
      style={{
        color: s.dot,
        backgroundColor: s.bg,
        minHeight: 24,
      }}
      role="status"
      title={label}
    >
      <span
        className="size-1.5 shrink-0 rounded-full sm:size-2 capitalize"
        style={{ backgroundColor: s.dot }}
        aria-hidden
      />
      <span className="relative top-[-2px] capitalize">{label}</span>
    </span>
  );
}
