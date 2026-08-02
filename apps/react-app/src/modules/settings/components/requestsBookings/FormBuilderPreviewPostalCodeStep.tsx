import { useState } from "react";
import { useIntl } from "react-intl";
import { SyncfusionInput } from "@jadwalh-field/ui";

export function FormBuilderPreviewPostalCodeStep() {
  const intl = useIntl();
  const [postalCode, setPostalCode] = useState("");

  return (
    <div className="rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-sm w-full min-w-0">
      <h2 className="text-base font-semibold text-[#1E3A5F] mb-4 m-0">
        {intl.formatMessage({
          id: "settings.requestsBookings.preview.postalIntroTitle",
        })}
      </h2>
      <SyncfusionInput
        fullWidth
        value={postalCode}
        change={(e: { value?: string }) => setPostalCode(String(e.value ?? ""))}
        placeholder={intl.formatMessage({
          id: "settings.requestsBookings.preview.postalZipPlaceholder",
        })}
      />
    </div>
  );
}
