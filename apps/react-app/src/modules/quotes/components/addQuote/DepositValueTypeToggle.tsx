import { useIntl } from "react-intl";
import type { ChipRadioOption } from "@jadwalh-field/ui";

export interface DepositValueTypeToggleProps {
  valueType: number;
  options: ChipRadioOption[];
  onValueTypeChange: (value: string) => void;
  /** Accessible label for the % / currency group. */
  ariaLabel?: string;
}

/** Segmented % / currency toggle — buttons share one border, text centered in each segment. */
export function DepositValueTypeToggle({
  valueType,
  options,
  onValueTypeChange,
  ariaLabel,
}: DepositValueTypeToggleProps) {
  const { formatMessage } = useIntl();

  return (
    <div
      className="deposit-value-type-toggle inline-flex shrink-0 overflow-hidden rounded-full border border-[#E5E7EB] bg-[#F3F4F6] p-0.5"
      role="radiogroup"
      aria-label={
        ariaLabel ??
        formatMessage({ id: "quotes.form.depositSchedule.splitPaymentsBy" })
      }
    >
      {options.map((option) => {
        const selected = String(valueType) === option.value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            className={`flex h-9 min-w-[2.75rem] items-center justify-center px-3 text-sm font-medium leading-none transition-colors ${
              selected
                ? "rounded-full bg-[#060606] text-white"
                : "rounded-full bg-transparent text-[#374151] hover:text-[#111827]"
            }`}
            onClick={() => onValueTypeChange(option.value)}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
