import { useIntl } from "react-intl";
import { Controller, useFormContext } from "react-hook-form";
import { SyncfusionSelect } from "@jadwalh-field/ui";
import type { CompanyFormData, FormErrors } from "../../types";
import { ErrorMessage } from "@hookform/error-message";
import { FieldErrorMessage } from "@jadwalh-field/ui";
import { useMediaQuery } from "usehooks-ts";

const countryOptions = [
  { value: "eg", text: "Egypt" },
  { value: "sa", text: "Saudi Arabia" },
  { value: "ae", text: "United Arab Emirates" },
  { value: "us", text: "United States" },
  { value: "uk", text: "United Kingdom" },
];

const timezoneOptions = [
  { value: "Africa/Cairo", text: "(GMT+02:00) Africa/Cairo" },
  { value: "Asia/Riyadh", text: "(GMT+03:00) Asia/Riyadh" },
  { value: "Asia/Dubai", text: "(GMT+04:00) Asia/Dubai" },
  { value: "America/New_York", text: "(GMT-05:00) America/New_York" },
  { value: "Europe/London", text: "(GMT+00:00) Europe/London" },
];

const dateFormatOptions = [
  { value: "MMM D, YYYY", text: "Jan 31, 2026" },
  { value: "DD/MM/YYYY", text: "31/01/2026" },
  { value: "YYYY-MM-DD", text: "2026-01-31" },
  { value: "MM/DD/YYYY", text: "01/31/2026" },
];

const timeFormatOptions = [
  { value: "12", text: "12 Hour (1:30PM)" },
  { value: "24", text: "24 Hour (13:30)" },
];

const firstDayOptions = [
  { value: "0", text: "Sunday" },
  { value: "1", text: "Monday" },
  { value: "6", text: "Saturday" },
];

interface RegionalDetailsProps {
  formErrors: FormErrors;
}

type CompanyProfileFormData = CompanyFormData;

export function RegionalDetails({
  formErrors: _formErrors,
}: RegionalDetailsProps) {
  const { formatMessage } = useIntl();
  const isMobile = useMediaQuery("(max-width: 1000px)");
  const {
    control,
    formState: { errors: formErrors },
  } = useFormContext<CompanyProfileFormData>();

  return (
    <div
      className={`${isMobile ? "w-full" : "w-[630px] max-w-[630px]"} bg-white  rounded-lg border-[0.5px] border-[#3C3C434A]`}
    >
      <div className="flex items-center px-4 gap-4 relative rounded-t-lg bg-[#F9FAFB] border-b-[0.5px] border-[#3C3C434A]">
        <h2 className="text-lg font-medium text-[#111827] py-[12px]">
          {formatMessage({ id: "settings.regionalSettings" })}
        </h2>
      </div>

      <div className="p-4 flex flex-col gap-5">
        <div>
          <Controller
            name="country"
            control={control}
            rules={{ required: formatMessage({ id: "requiredField" }) }}
            render={({ field }) => (
              <SyncfusionSelect
                dataSource={countryOptions}
                label={formatMessage({ id: "settings.country" })}
                id="country"
                fields={{ text: "text", value: "value" }}
                value={field.value}
                change={(e) => {
                  field.onChange((e as { value?: string })?.value ?? "");
                }}
                error={!!formErrors.country}
              />
            )}
          />
          <ErrorMessage
            errors={formErrors}
            name="country"
            render={({ message }) => (
              <FieldErrorMessage message={message} className="mt-1" />
            )}
          />
        </div>

        <div>
          <Controller
            name="timezone"
            control={control}
            rules={{ required: formatMessage({ id: "requiredField" }) }}
            render={({ field }) => (
              <SyncfusionSelect
                dataSource={timezoneOptions}
                label={formatMessage({ id: "settings.timezone" })}
                id="timezone"
                fields={{ text: "text", value: "value" }}
                value={field.value}
                change={(e) => {
                  field.onChange((e as { value?: string })?.value ?? "");
                }}
                error={!!formErrors.timezone}
              />
            )}
          />
          <ErrorMessage
            errors={formErrors}
            name="timezone"
            render={({ message }) => (
              <FieldErrorMessage message={message} className="mt-1" />
            )}
          />
        </div>

        <div>
          <Controller
            name="date_format"
            rules={{ required: formatMessage({ id: "requiredField" }) }}
            control={control}
            render={({ field }) => (
              <SyncfusionSelect
                dataSource={dateFormatOptions}
                fields={{ text: "text", value: "value" }}
                value={field.value}
                id="date_format"
                label={formatMessage({ id: "settings.dateFormat" })}
                change={(e) => {
                  field.onChange((e as { value?: string })?.value ?? "");
                }}
                error={!!formErrors.date_format}
              />
            )}
          />
          <ErrorMessage
            errors={formErrors}
            name="date_format"
            render={({ message }) => (
              <FieldErrorMessage message={message} className="mt-1" />
            )}
          />
        </div>

        <div>
          <Controller
            name="time_format"
            control={control}
            render={({ field }) => (
              <SyncfusionSelect
                dataSource={timeFormatOptions}
                id="time_format"
                label={formatMessage({ id: "settings.timeFormat" })}
                fields={{ text: "text", value: "value" }}
                value={field.value}
                change={(e) => {
                  field.onChange((e as { value?: string })?.value ?? "");
                }}
              />
            )}
          />
          <ErrorMessage
            errors={formErrors}
            name="time_format"
            render={({ message }) => (
              <FieldErrorMessage message={message} className="mt-1" />
            )}
          />
        </div>

        <div>
          <Controller
            name="first_day_of_week"
            control={control}
            render={({ field }) => (
              <SyncfusionSelect
                dataSource={firstDayOptions}
                id="first_day_of_week"
                label={formatMessage({ id: "settings.firstDayOfWeek" })}
                fields={{ text: "text", value: "value" }}
                value={field.value}
                change={(e) => {
                  field.onChange((e as { value?: string })?.value ?? "");
                }}
              />
            )}
          />
          <ErrorMessage
            errors={formErrors}
            name="first_day_of_week"
            render={({ message }) => (
              <FieldErrorMessage message={message} className="mt-1" />
            )}
          />
        </div>
      </div>
    </div>
  );
}
