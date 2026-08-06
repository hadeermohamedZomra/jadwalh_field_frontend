import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  type ReactNode,
} from "react";
import { SyncfusionInput } from "./SyncfusionInput";
import { SyncfusionSelect } from "./SyncfusionSelect";
import { FormLabel } from "./FormLabel";
import { getBrowserDialCode, getBrowserRegion } from "@jadwalh-field/utils";
import ReactCountryFlag from "react-country-flag";

function toPlusCode(raw: string | number | null | undefined): string {
  const s = raw != null ? String(raw) : "";
  if (!s) return "+20";
  return s.startsWith("+") ? s : `+${s}`;
}

/** Country option for PhoneInput dropdown. Build from API countries via mapCountriesToPhoneOptions. */
export interface PhoneInputCountryOption {
  value: string;
  text: string;
  code_alpha_2: string;
  name: string;
  phone_code: string;
  country_phone_code_label?: string;
}

/**
 * Map API country list to PhoneInputCountryOption[].
 * Use with useCountries: mapCountriesToPhoneOptions(countriesList ?? [])
 */
export function mapCountriesToPhoneOptions(
  countries: Array<{
    id?: number;
    name: string;
    phone_code: string;
    code_alpha_2?: string;
    country_phone_code_label?: string;
  }>,
): PhoneInputCountryOption[] {
  return countries.map((c) => {
    const alpha2 = c.code_alpha_2 ?? String(c.id ?? "");
    const dial = toPlusCode(c.country_phone_code_label ?? c.phone_code);
    return {
      value: alpha2,
      text: `${dial} ${c.name}`,
      code_alpha_2: alpha2,
      name: c.name,
      phone_code: dial,
      country_phone_code_label: c.country_phone_code_label,
    };
  });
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
  /** List of country options (use mapCountriesToPhoneOptions with useCountries data) */
  countryOptions: PhoneInputCountryOption[];
  /** Placeholder for the number input */
  numberPlaceholder?: string;
  /** Full width layout */
  fullWidth?: boolean;
  /** Disabled state */
  disabled?: boolean;
  /** Optional class name */
  className?: string;
  /** Label for the group (optional) */
  label?: ReactNode;
  /** Optional control rendered on the same row as the label (e.g. drag handle). */
  labelEndAdornment?: ReactNode;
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
  countryOptions,
  numberPlaceholder = "Phone number",
  fullWidth = true,
  disabled = false,
  className = "",
  label,
  labelEndAdornment,
  error = false,
  countryCodeError = false,
  onNumberFocus,
}: PhoneInputProps) {
  const effectiveCountryCode = countryCode?.trim() || getBrowserDialCode();
  const popupRef = useRef<HTMLElement | null>(null);

  const markPopupForScrollbar = useCallback(() => {
    requestAnimationFrame(() => {
      const popup = document.querySelector(
        ".e-ddl.e-popup:not([style*='display: none'])",
      ) as HTMLElement | null;
      if (popup) {
        popupRef.current = popup;
        popup.classList.add("phone-code-dropdown-popup");
      }
    });
  }, []);

  const unmarkPopup = useCallback(() => {
    popupRef.current?.classList?.remove("phone-code-dropdown-popup");
    popupRef.current = null;
  }, []);

  // Track the selected country by alpha-2 internally.
  // A ref mirrors state so the effect can read the latest value without
  // adding it to deps (which would cause re-sync after every user selection).
  const browserAlpha2 = getBrowserRegion("").toUpperCase();
  const [selectedAlpha2, setSelectedAlpha2] = useState<string>(browserAlpha2);
  const selectedAlpha2Ref = useRef(browserAlpha2);

  useEffect(() => {
    if (!countryOptions.length) return;

    // If the current internal selection already produces the same dial code,
    // the phone code hasn't changed externally — keep the user's choice.
    const currentCountry = countryOptions.find(
      (c) => c.code_alpha_2 === selectedAlpha2Ref.current,
    );
    const currentPhone = currentCountry
      ? toPlusCode(
          currentCountry.country_phone_code_label ?? currentCountry.phone_code,
        )
      : "";

    if (currentPhone === effectiveCountryCode && selectedAlpha2Ref.current)
      return;

    // Phone code changed externally (or first load) — sync to first match.
    const match = countryOptions.find(
      (c) =>
        toPlusCode(c.country_phone_code_label ?? c.phone_code) ===
        effectiveCountryCode,
    );
    if (match) {
      const newAlpha2 = match.code_alpha_2;
      selectedAlpha2Ref.current = newAlpha2;
      setSelectedAlpha2(newAlpha2);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveCountryCode, countryOptions]);

  type CountryItemData = {
    value: string;
    text: string;
    code_alpha_2: string;
    name: string;
    phone_code: string;
    country_phone_code_label?: string;
  };

  const renderCountryContent = (
    data: CountryItemData,
    showCodeOnly = false,
  ) => {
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
    const displayText = showCodeOnly ? dial : data.text;
    return (
      <div
        className={`flex items-center gap-2 min-w-0 ${showCodeOnly ? "" : "mt-2 ml-1"}`}
      >
        {!showCodeOnly &&
          (specialFlagSrc ? (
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
          ))}
        <span className="text-sm leading-tight truncate">{displayText}</span>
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
      {label != null && labelEndAdornment != null ? (
        <div className="mb-1 flex flex-row items-center gap-2">
          <FormLabel className="mb-0 flex-1">{label}</FormLabel>
          {labelEndAdornment}
        </div>
      ) : label ? (
        <FormLabel>{label}</FormLabel>
      ) : null}
      {/* Inputs always LTR: code + number. Stack on narrow screens so the number field is full width. */}
      <div
        className="flex flex-col gap-2 sm:flex-row"
        dir="ltr"
        style={{ direction: "ltr" }}
      >
        <div
          style={{ width: 140, minWidth: 140 }}
          className="phone-code-dropdown-wrapper shrink-0"
        >
          <SyncfusionSelect
            cssClass="phone-code-select"
            value={selectedAlpha2}
            dataSource={countryOptions}
            itemTemplate={countryItemTemplate}
            valueTemplate={countryValueTemplate}
            open={markPopupForScrollbar}
            close={unmarkPopup}
            repositionPopupOnOpen
            zIndex={1_000_000}
            change={(e: { value?: string }) => {
              const alpha2 = (e as { value?: string })?.value ?? "";
              const country = countryOptions.find(
                (c) => c.code_alpha_2 === alpha2,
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
        <div
          className={
            fullWidth ? "w-full min-w-0 sm:flex-1" : "w-full min-w-0 sm:w-auto"
          }
        >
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
