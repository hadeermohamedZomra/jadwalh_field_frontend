import { forwardRef, type ButtonHTMLAttributes } from "react";

const BASE_CLASS =
  "flex h-[34px] cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-3 text-[14px] font-medium shadow-sm transition-colors";

export const calendarToolbarButtonClass = {
  default: `${BASE_CLASS} border-[#D1D5DB] bg-white text-[#374151] hover:bg-[#F9FAFB]`,
  activeFilter: `${BASE_CLASS} border-[#E0E7FF] bg-[#E0E7FF] text-[#4F46E5] hover:bg-[#C7D2FE]`,
  menuItem:
    "flex w-full cursor-pointer items-center gap-3 border-0 bg-transparent px-4 py-2 text-left text-base text-[#111827] transition hover:bg-[#F3F4F6]",
} as const;

interface CalendarToolbarButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof Pick<typeof calendarToolbarButtonClass, "default" | "activeFilter">;
}

export const CalendarToolbarButton = forwardRef<
  HTMLButtonElement,
  CalendarToolbarButtonProps
>(function CalendarToolbarButton(
  { variant = "default", className = "", type = "button", ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={`${calendarToolbarButtonClass[variant]} ${className}`.trim()}
      {...props}
    />
  );
});
