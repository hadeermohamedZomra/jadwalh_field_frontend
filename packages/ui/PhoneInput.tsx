import { SyncfusionInput } from "./SyncfusionInput";
import { SyncfusionSelect, type SelectOption } from "./SyncfusionSelect";
import { FormLabel } from "./FormLabel";
import { useCountries } from "@/services/auth-service";
import { getBrowserDialCode } from "@jadwalh-field/utils";
import ReactCountryFlag from 'react-country-flag';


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
  function toPlusCode(raw: string | number | null | undefined): string {
    const s = raw != null ? String(raw) : "";
    if (!s) return "+20";
    return s.startsWith("+") ? s : `+${s}`;
  }
  const countryOptions =
    countriesList?.map((c) => ({
      value: toPlusCode(c.country_phone_code_label ?? c.phone_code),
      text: `${toPlusCode(c.phone_code)} ${c.name}`,
      code_alpha_2: c.code_alpha_2 ?? '',
      name: c.name,
      phone_code: c.phone_code,
    })) ?? [];

  const effectiveCountryCode = countryCode?.trim() || getBrowserDialCode();

  const countryItemTemplate = (data: { value: string; text: string; code_alpha_2: string; name: string; phone_code: string }) => (
    <div className="flex items-center gap-2 mt-2 ml-1 min-w-0">
      <ReactCountryFlag countryCode={data.code_alpha_2 || 'XX'} svg style={{ width: '1.25em', height: '1em', flexShrink: 0 }} />
      <span className="text-sm leading-none truncate">{data.text}</span>
    </div>
  );
  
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
            value={effectiveCountryCode}
            dataSource={countryOptions}
            itemTemplate={countryItemTemplate}
            valueTemplate={countryItemTemplate}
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
