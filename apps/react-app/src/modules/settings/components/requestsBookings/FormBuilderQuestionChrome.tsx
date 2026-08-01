import { useIntl } from "react-intl";
import { SyncfusionInput } from "@jadwalh-field/ui";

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

export function QuestionTitleHeading({ title }: { title: string }) {
  return <p className="text-sm font-medium text-[#374151] mb-3">{title}</p>;
}

export function QuestionTitleEditor({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const intl = useIntl();
  return (
    <SyncfusionInput
      fullWidth
      label={intl.formatMessage({ id: "settings.requestsBookings.questionTitleLabel" })}
      value={value}
      change={(e: { value?: string }) => onChange(String(e.value ?? ""))}
    />
  );
}
