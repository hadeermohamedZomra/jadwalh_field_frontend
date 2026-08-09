import { useIntl } from "react-intl";
import { FormLabel, SyncfusionInput } from "@jadwalh-field/ui";
import {
  AddressFieldKey,
  resolveAddressFieldEntries,
  type AddressFieldKeyValue,
} from "./form-builder-address-settings";

export function AreaDimensionFields({
  inputDisabled,
  unitPlaceholder,
}: {
  inputDisabled: boolean;
  unitPlaceholder?: string;
}) {
  const intl = useIntl();
  const ph = (id: string) => intl.formatMessage({ id });

  return (
    <>
      <SyncfusionInput
        fullWidth
        disabled={inputDisabled}
        type="number"
        label={intl.formatMessage({ id: "settings.requestsBookings.preview.areaLength" })}
        placeholder="0"
      />
      <SyncfusionInput
        fullWidth
        disabled={inputDisabled}
        type="number"
        label={intl.formatMessage({ id: "settings.requestsBookings.preview.areaWidth" })}
        placeholder="0"
      />
      <SyncfusionInput
        fullWidth
        disabled={inputDisabled}
        label={intl.formatMessage({ id: "settings.requestsBookings.preview.areaUnit" })}
        placeholder={
          unitPlaceholder ?? ph("settings.requestsBookings.preview.areaUnitPlaceholder")
        }
      />
    </>
  );
}

export function FormBuilderAddressPreviewFields({
  inputDisabled,
  settings,
}: {
  inputDisabled: boolean;
  settings?: unknown;
}) {
  const intl = useIntl();
  const placeholder = (id: string) => intl.formatMessage({ id });
  const fieldEntries = resolveAddressFieldEntries(settings);

  const placeholderKeyByField: Record<AddressFieldKeyValue, string> = {
    [AddressFieldKey.ShortAddress]:
      "settings.requestsBookings.preview.shortAddressPlaceholder",
    [AddressFieldKey.Street]:
      "settings.requestsBookings.preview.streetPlaceholder",
    [AddressFieldKey.Unit]:
      "settings.requestsBookings.preview.addressUnitPlaceholder",
    [AddressFieldKey.City]:
      "settings.requestsBookings.preview.cityPlaceholder",
    [AddressFieldKey.Province]:
      "settings.requestsBookings.preview.provincePlaceholder",
    [AddressFieldKey.PostalCode]:
      "settings.requestsBookings.preview.postalPlaceholder",
  };

  const fieldKeys = fieldEntries.map((entry) => entry.key);

  const renderField = (key: AddressFieldKeyValue) => {
    const entry = fieldEntries.find((item) => item.key === key);
    // Labels come from API field data / field slug — never frontend palette copy.
    const inputTitle = entry?.label?.trim() || key;
    return (
      <SyncfusionInput
        key={key}
        fullWidth
        disabled={inputDisabled}
        label={inputTitle}
        placeholder={placeholder(placeholderKeyByField[key])}
      />
    );
  };

  const blockKeys = fieldKeys.filter(
    (k) =>
      k !== AddressFieldKey.City &&
      k !== AddressFieldKey.Province &&
      k !== AddressFieldKey.PostalCode,
  );
  const cityKey = fieldKeys.includes(AddressFieldKey.City);
  const provinceKey = fieldKeys.includes(AddressFieldKey.Province);
  const postalKey = fieldKeys.includes(AddressFieldKey.PostalCode);

  return (
    <div className="flex flex-col gap-3">
      {blockKeys.map(renderField)}
      {cityKey || provinceKey ? (
        <div
          className={`grid grid-cols-1 gap-3 ${
            cityKey && provinceKey ? "@sm:grid-cols-2" : ""
          }`}
        >
          {cityKey ? renderField(AddressFieldKey.City) : null}
          {provinceKey ? renderField(AddressFieldKey.Province) : null}
        </div>
      ) : null}
      {postalKey ? renderField(AddressFieldKey.PostalCode) : null}
    </div>
  );
}

export function QuestionTitleHeading({ title }: { title: string }) {
  if (!title) return null;
  return <p className="text-sm font-medium text-[#374151] mb-3">{title}</p>;
}

export function QuestionTitleEditor({
  value,
  onChange,
  endAdornment,
}: {
  value: string;
  onChange: (value: string) => void;
  endAdornment?: React.ReactNode;
}) {
  const intl = useIntl();
  const label = intl.formatMessage({
    id: "settings.requestsBookings.questionTitleLabel",
  });

  if (endAdornment) {
    return (
      <div className="flex w-full flex-row items-center gap-2">
        <FormLabel className="shrink-0">{label}</FormLabel>
        <div className="min-w-0 flex-1">
          <SyncfusionInput
            fullWidth
            value={value}
            change={(e: { value?: string }) => onChange(String(e.value ?? ""))}
          />
        </div>
        {endAdornment}
      </div>
    );
  }

  return (
    <SyncfusionInput
      fullWidth
      label={label}
      value={value}
      change={(e: { value?: string }) => onChange(String(e.value ?? ""))}
    />
  );
}
