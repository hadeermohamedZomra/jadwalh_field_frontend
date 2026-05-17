import type { ReactNode } from "react";
import { useIntl } from "react-intl";

/** Selected radio: black fill + white dot (product neutral palette). */
const RADIO_SELECTED = "#111827";
const RADIO_BORDER = "#D1D5DB";

export function VisualRadioSubsection({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h4 className="text-sm font-semibold text-[#111827]">{title}</h4>
        {description ? (
          <p className="text-sm leading-relaxed text-[#6B7280]">{description}</p>
        ) : null}
      </div>
      {children}
    </div>
  );
}

export function VisualRadioRow({
  ariaLabel,
  children,
  isRTL,
}: {
  ariaLabel: string;
  children: ReactNode;
  isRTL?: boolean;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      dir={isRTL ? "rtl" : "ltr"}
      className="flex flex-wrap gap-6 sm:gap-8"
    >
      {children}
    </div>
  );
}

export function VisualRadioOption<V extends string>({
  name: _name,
  value,
  selected,
  onSelect,
  label,
  illustration,
}: {
  name: string;
  value: V;
  selected: boolean;
  onSelect: (v: V) => void;
  label: string;
  illustration: ReactNode;
}) {
  void _name;
  const intl = useIntl();
  const localeRTL = intl.locale === "ar";

  return (
    <div className="flex w-[138px] shrink-0 flex-col items-center">
      <button
        type="button"
        role="radio"
        aria-checked={selected}
        onClick={() => onSelect(value)}
        className={`cursor-pointer flex w-full flex-col items-stretch rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111827]/20 focus-visible:ring-offset-2 ${
          localeRTL ? "text-right" : "text-left"
        }`}
      >
        <div className="overflow-hidden rounded-lg border border-[#E2E5EB] bg-[#FDFDFE] shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="aspect-[120/80] w-full">{illustration}</div>
        </div>
          <span
            className={`mt-3 flex w-full flex-row flex-wrap items-center gap-2.5 text-sm font-medium text-[#374151] ${
              localeRTL ? "flex-row-reverse justify-end" : "justify-start"
            }`}
          >
            <span
              className="relative isolate flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border-2"
              style={{
                borderColor: selected ? RADIO_SELECTED : RADIO_BORDER,
                backgroundColor: selected ? RADIO_SELECTED : "#FFFFFF",
              }}
            >
            {selected ? (
              <span className="h-2 w-2 rounded-full bg-white" />
            ) : null}
          </span>
          <span>{label}</span>
        </span>
      </button>
    </div>
  );
}
