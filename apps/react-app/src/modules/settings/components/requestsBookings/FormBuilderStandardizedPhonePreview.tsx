import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useIntl } from "react-intl";
import { PhoneInput, mapCountriesToPhoneOptions } from "@jadwalh-field/ui";
import { getBrowserDialCode } from "@jadwalh-field/utils";
import { useCountries } from "@/services/auth-service";

export function FormBuilderStandardizedPhonePreview({
  disabled,
  required = false,
  showRequiredIndicator = false,
  label,
  labelEndAdornment,
}: {
  disabled: boolean;
  required?: boolean;
  /** When true (live preview), append required asterisk to the field label. */
  showRequiredIndicator?: boolean;
  /** Backend question `title` (preferred over frontend palette copy). */
  label?: string;
  labelEndAdornment?: ReactNode;
}) {
  const intl = useIntl();
  const { data: countriesList } = useCountries();
  const [countryCode, setCountryCode] = useState(() => getBrowserDialCode());
  const [phoneNumber, setPhoneNumber] = useState("");

  const countryOptions = useMemo(
    () => mapCountriesToPhoneOptions(countriesList ?? []),
    [countriesList],
  );

  const phoneLabel =
    label?.trim() ||
    intl.formatMessage({
      id: "settings.requestsBookings.palette.phoneNumber",
    });

  return (
    <PhoneInput
      fullWidth
      disabled={disabled}
      label={
        showRequiredIndicator && required ? (
          <>
            {phoneLabel}
            <span className="text-red-500 ms-0.5" aria-hidden>
              *
            </span>
          </>
        ) : (
          phoneLabel
        )
      }
      labelEndAdornment={labelEndAdornment}
      countryCode={countryCode}
      onCountryCodeChange={setCountryCode}
      phoneNumber={phoneNumber}
      onPhoneNumberChange={setPhoneNumber}
      countryOptions={countryOptions}
      numberPlaceholder={intl.formatMessage({
        id: "settings.requestsBookings.preview.phonePlaceholder",
      })}
    />
  );
}
