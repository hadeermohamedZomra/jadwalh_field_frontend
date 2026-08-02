import { useMemo, useState } from "react";
import { useIntl } from "react-intl";
import { PhoneInput, mapCountriesToPhoneOptions } from "@jadwalh-field/ui";
import { getBrowserDialCode } from "@jadwalh-field/utils";
import { useCountries } from "@/services/auth-service";

export function FormBuilderStandardizedPhonePreview({
  disabled,
}: {
  disabled: boolean;
}) {
  const intl = useIntl();
  const { data: countriesList } = useCountries();
  const [countryCode, setCountryCode] = useState(() => getBrowserDialCode());
  const [phoneNumber, setPhoneNumber] = useState("");

  const countryOptions = useMemo(
    () => mapCountriesToPhoneOptions(countriesList ?? []),
    [countriesList],
  );

  return (
    <PhoneInput
      fullWidth
      disabled={disabled}
      label={intl.formatMessage({
        id: "settings.requestsBookings.palette.phoneNumber",
      })}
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
