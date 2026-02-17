import { SyncfusionInput } from "./SyncfusionInput";
import { SyncfusionSelect } from "./SyncfusionSelect";
import { FormLabel } from "./FormLabel";
import type { SelectOption } from "./SyncfusionSelect";
import { FORM_REGEX_VALIDATORS } from "@/constants/FormConstants";
import { useCountries } from "@/services/auth-service";

export interface PhoneInputProps {
  /** Selected country code (e.g. "+20") */
  countryCode: string;
  /** Called when country code changes */
  onCountryCodeChange: (code: string) => void;
  /** Phone number without code */
  phoneNumber: string;
  /** Called when phone number changes */
  onPhoneNumberChange: (value: string) => void;
  /** List of { value: code, text: label } */
  countryOptions?: SelectOption[];
  /** Placeholder for the number input */
  numberPlaceholder?: string;
  /** Full width layout */
  fullWidth?: boolean;
  /** Disabled state */
  disabled?: boolean;
  /** Optional class name */
  className?: string;
  /** Label for the group (optional) */
  label?: string;
  /** When true, shows error border on the number input. Use for phone_number validation. */
  error?: boolean;
  /** When true, shows error border on the country code select. Use for phone_code validation if needed. */
  countryCodeError?: boolean;
  /** Called when the number input receives focus (e.g. to clear field error). */
  onNumberFocus?: () => void;
}

const DEFAULT_COUNTRY_OPTIONS: SelectOption[] = [
  { value: "+20", text: "Egypt (+20)" },
  { value: "+966", text: "Saudi Arabia (+966)" },
  { value: "+971", text: "UAE (+971)" },
  { value: "+965", text: "Kuwait (+965)" },
  { value: "+962", text: "Jordan (+962)" },
];

/**
 * Phone input: country code dropdown + number field.
 * Use with react-hook-form Controller for countryCode and phone_number.
 *
 * Usage:
 * ```tsx
 * <PhoneInput
 *   countryCode={watch('phone_code')}
 *   onCountryCodeChange={(v) => setValue('phone_code', v)}
 *   phoneNumber={watch('phone_number')}
 *   onPhoneNumberChange={(v) => setValue('phone_number', v)}
 * />
 * ```
 */
export function PhoneInput({
  countryCode,
  onCountryCodeChange,
  phoneNumber,
  onPhoneNumberChange,
  numberPlaceholder = "Phone number",
  fullWidth = true,
  disabled = false,
  className = "",
  label,
  error = false,
  countryCodeError = false,
  onNumberFocus,
}: PhoneInputProps) {
  const { data: countriesList } = useCountries();
  function toPlusCode(raw: string): string {
    if (!raw) return "+20";
    return raw.startsWith("+") ? raw : `+${raw}`;
  }
  const countryOptions =
    countriesList?.map((c) => ({
      value: toPlusCode(c.country_phone_code_label ?? c.phone_code),
      text: `${c.name} (${toPlusCode(c.country_phone_code_label ?? c.phone_code)})`,
    })) ?? [];
  return (
    <div className={className}>
      {label && <FormLabel>{label}</FormLabel>}
      {/* Inputs always LTR: phone code on the left, phone number on the right */}
      <div
        className="flex gap-2"
        dir="ltr"
        style={{ direction: "ltr", flexDirection: "row" }}
      >
        <div style={{ width: 140, minWidth: 140 }}>
          <SyncfusionSelect
            value={countryCode}
            dataSource={countryOptions}
            change={(e: { value?: string }) =>
              onCountryCodeChange((e as { value?: string })?.value ?? "")
            }
            placeholder=""
            fullWidth
            enabled={!disabled}
            error={countryCodeError}
          />
        </div>
        <div className={fullWidth ? "flex-1 min-w-0" : ""}>
          <SyncfusionInput
            value={phoneNumber}
            placeholder={numberPlaceholder}
            change={(e: { value?: string }) =>
              onPhoneNumberChange((e as { value?: string })?.value ?? "")
            }
            focus={onNumberFocus}
            fullWidth
            disabled={disabled}
            error={error}
            type="tel"
          />
        </div>
      </div>
    </div>
  );
}
