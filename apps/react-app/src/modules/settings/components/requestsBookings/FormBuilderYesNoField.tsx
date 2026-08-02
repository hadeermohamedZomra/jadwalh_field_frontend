import { useState } from "react";
import { useIntl } from "react-intl";
import { SyncfusionSwitch } from "@jadwalh-field/ui";

export function FormBuilderYesNoField({
  disabled,
  previewOnly,
}: {
  disabled: boolean;
  /** Public form preview: switch only, no Yes/No text. */
  previewOnly: boolean;
}) {
  const intl = useIntl();
  const [checked, setChecked] = useState(false);

  const toggle = () => {
    if (disabled) return;
    setChecked((v) => !v);
  };

  if (previewOnly) {
    return (
      <SyncfusionSwitch
        checked={checked}
        disabled={disabled}
        change={toggle}
      />
    );
  }

  const stateLabel = checked
    ? intl.formatMessage({ id: "settings.requestsBookings.preview.yes" })
    : intl.formatMessage({ id: "settings.requestsBookings.preview.no" });

  return (
    <div className="flex items-center gap-3">
      <SyncfusionSwitch
        checked={checked}
        disabled={disabled}
        change={toggle}
      />
      <span className="text-sm font-medium text-[#374151]">{stateLabel}</span>
    </div>
  );
}
