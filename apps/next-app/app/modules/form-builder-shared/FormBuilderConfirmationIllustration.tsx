/** Success illustration for the confirmation message card (builder + live preview). */
export function FormBuilderConfirmationIllustration() {
  return (
    <div
      className="relative flex items-center justify-center py-8 px-6"
      aria-hidden
    >
      <span className="absolute z-2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-[#22C55E] shadow-sm">
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
          <path
            d="M5 10.5L8.5 14L15 7"
            stroke="white"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <div className="relative ms-6 flex items-end gap-0">
        <div className="h-[52px] w-[44px] rounded-md bg-[#374151] shadow-md translate-x-2 translate-y-1 rotate-[-6deg]" />
        <div className="relative z-[1] h-[60px] w-[48px] rounded-md border border-[#E5E7EB] bg-white shadow-md">
          <div className="flex flex-col gap-1.5 p-2.5 pt-3">
            <div className="h-1 w-full rounded bg-[#E5E7EB]" />
            <div className="h-1 w-[85%] rounded bg-[#E5E7EB]" />
            <div className="h-1 w-[70%] rounded bg-[#E5E7EB]" />
          </div>
        </div>
      </div>
      <span className="absolute right-[20%] top-[28%] text-[#FBBF24] text-lg leading-none">
        ✦
      </span>
      <span className="absolute right-[14%] top-[48%] text-[#F59E0B] text-sm leading-none">
        ✦
      </span>
    </div>
  );
}
