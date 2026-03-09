import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { SyncfusionInput } from "./SyncfusionInput";
import { SyncfusionSelect, type SelectOption } from "./SyncfusionSelect";
import { FormLabel } from "./FormLabel";
import { useCountries } from "@/services/auth-service";
import { getBrowserDialCode, getBrowserRegion } from "@jadwalh-field/utils";
import ReactCountryFlag from "react-country-flag";

function toPlusCode(raw: string | number | null | undefined): string {
  const s = raw != null ? String(raw) : "";
  if (!s) return "+20";
  return s.startsWith("+") ? s : `+${s}`;
}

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

  // Stable options array: value = code_alpha_2 (unique per country) so that
  // countries sharing a dial code (e.g. US "+1" and CA "+1") are distinct items.
  const countryOptions = useMemo(
    () =>
      countriesList?.map((c) => ({
        value: c.code_alpha_2 ?? String(c.id),
        text: `${toPlusCode(c.phone_code)} ${c.name}`,
        code_alpha_2: c.code_alpha_2 ?? "",
        name: c.name,
        phone_code: c.phone_code,
      })) ?? [],
    [countriesList],
  );

  const effectiveCountryCode = countryCode?.trim() || getBrowserDialCode();

  // Track the selected country by alpha-2 internally.
  // A ref mirrors state so the effect can read the latest value without
  // adding it to deps (which would cause re-sync after every user selection).
  const browserAlpha2 = getBrowserRegion("").toUpperCase();
  const [selectedAlpha2, setSelectedAlpha2] = useState<string>(browserAlpha2);
  const selectedAlpha2Ref = useRef(browserAlpha2);

  useEffect(() => {
    if (!countriesList?.length) return;

    // If the current internal selection already produces the same dial code,
    // the phone code hasn't changed externally — keep the user's choice.
    const currentCountry = countriesList.find(
      (c) => (c.code_alpha_2 ?? String(c.id)) === selectedAlpha2Ref.current,
    );
    const currentPhone = currentCountry
      ? toPlusCode(
          currentCountry.country_phone_code_label ?? currentCountry.phone_code,
        )
      : "";

    if (currentPhone === effectiveCountryCode && selectedAlpha2Ref.current)
      return;

    // Phone code changed externally (or first load) — sync to first match.
    const match = countriesList.find(
      (c) =>
        toPlusCode(c.country_phone_code_label ?? c.phone_code) ===
        effectiveCountryCode,
    );
    if (match) {
      const newAlpha2 = match.code_alpha_2 ?? String(match.id);
      selectedAlpha2Ref.current = newAlpha2;
      setSelectedAlpha2(newAlpha2);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveCountryCode, countriesList]);

  type CountryItemData = {
    value: string;
    text: string;
    code_alpha_2: string;
    name: string;
    phone_code: string;
    country_phone_code_label?: string;
  };

  const renderCountryContent = (data: CountryItemData, forValue = false) => {
    const dial = toPlusCode(data.country_phone_code_label ?? data.phone_code);
    const specialFlagSrc =
      dial === "+590"
        ? "https://commons.wikimedia.org/wiki/Special:FilePath/Flag_of_Guadeloupe_(UPLG).svg"
        : dial === "+594"
          ? "https://commons.wikimedia.org/wiki/Special:FilePath/Flag_of_French_Guiana.svg"
          : dial === "+262"
            ? "https://commons.wikimedia.org/wiki/Special:FilePath/Unofficial_flag_of_Reunion_(MLK).svg"
            : null;
    const flagCode = data.code_alpha_2 || "XX";
    return (
      <div className={`flex items-center gap-2 min-w-0 ${forValue ? "" : "mt-2 ml-1"}`}>
        {specialFlagSrc ? (
          <img
            src={specialFlagSrc}
            alt={data.name}
            style={{ width: "1.25em", height: "1em", flexShrink: 0 }}
          />
        ) : (
          <ReactCountryFlag
            countryCode={flagCode}
            svg
            style={{ width: "1.25em", height: "1em", flexShrink: 0 }}
          />
        )}
        <span className="text-sm leading-none truncate">{data.text}</span>
      </div>
    );
  };

  const countryItemTemplate = useCallback(
    (data: CountryItemData) => renderCountryContent(data, false),
    [],
  );

  const countryValueTemplate = useCallback(
    (data: CountryItemData) => renderCountryContent(data, true),
    [],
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
            value={selectedAlpha2}
            dataSource={countryOptions}
            itemTemplate={countryItemTemplate}
            valueTemplate={countryValueTemplate}
            change={(e: { value?: string }) => {
              const alpha2 = (e as { value?: string })?.value ?? "";
              const country = countriesList?.find(
                (c) => (c.code_alpha_2 ?? String(c.id)) === alpha2,
              );
              if (country) {
                // Update ref immediately so the effect guard sees the new value
                // before the next re-render.
                selectedAlpha2Ref.current = alpha2;
                setSelectedAlpha2(alpha2);
                onCountryCodeChange(
                  toPlusCode(
                    country.country_phone_code_label ?? country.phone_code,
                  ),
                );
              }
            }}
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
