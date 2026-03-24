import { useIntl } from "react-intl";
import { Controller } from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";
import {
  SyncfusionDatePicker,
  SyncfusionTimePicker,
  SyncfusionCheckbox,
  FieldErrorMessage,
} from "@jadwalh-field/ui";
import type { Control, FieldErrors } from "react-hook-form";
import type { AddRequestFormData } from "./constants";

export interface ScheduleFieldsProps {
  control: Control<AddRequestFormData>;
  errors: FieldErrors<AddRequestFormData>;
  scheduleLater: boolean;
  scheduleAnytime: boolean;
}

export function ScheduleFields({
  control,
  errors,
  scheduleLater,
  scheduleAnytime,
}: ScheduleFieldsProps) {
  const { formatMessage } = useIntl();

  return (
    <div className="grid gap-4 w-full grid-cols-1 md:grid-cols-[minmax(200px,1fr)_minmax(200px,1fr)_auto]">
      <div className="min-w-0 flex flex-col gap-1">
        <Controller
          name="schedule_start_date"
          control={control}
          render={({ field }) => (
            <SyncfusionDatePicker
              id="schedule-start-date"
              label={formatMessage({ id: "addRequest.startDate" })}
              value={field.value}
              change={(value) => field.onChange(value)}
              disabled={scheduleLater}
            />
          )}
        />
        <ErrorMessage
          errors={errors}
          name="schedule_start_date"
          render={({ message }) => (
            <FieldErrorMessage message={message} className="mt-0" />
          )}
        />
      </div>
      <div className="min-w-0 flex flex-col gap-1">
        <Controller
          name="schedule_start_time"
          control={control}
          render={({ field }) => (
            <SyncfusionTimePicker
              id="schedule-start-time"
              label={formatMessage({ id: "addRequest.startTime" })}
              value={field.value}
              change={(value) => field.onChange(value)}
              disabled={scheduleLater}
            />
          )}
        />
        <ErrorMessage
          errors={errors}
          name="schedule_start_time"
          render={({ message }) => (
            <FieldErrorMessage message={message} className="mt-0" />
          )}
        />
      </div>
      <div className="flex items-end pb-2">
        <Controller
          name="schedule_later"
          control={control}
          render={({ field }) => (
            <SyncfusionCheckbox
              id="schedule-later"
              checked={field.value}
              change={(checked) => field.onChange(checked)}
              label={formatMessage({ id: "addRequest.scheduleLater" })}
            />
          )}
        />
      </div>
      <div className="min-w-0 flex flex-col gap-1">
        <Controller
          name="schedule_end_date"
          control={control}
          render={({ field }) => (
            <SyncfusionDatePicker
              id="schedule-end-date"
              label={formatMessage({ id: "addRequest.endDate" })}
              value={field.value}
              change={(value) => field.onChange(value)}
              disabled={scheduleAnytime}
            />
          )}
        />
        <ErrorMessage
          errors={errors}
          name="schedule_end_date"
          render={({ message }) => (
            <FieldErrorMessage message={message} className="mt-0" />
          )}
        />
      </div>
      <div className="min-w-0 flex flex-col gap-1">
        <Controller
          name="schedule_end_time"
          control={control}
          render={({ field }) => (
            <SyncfusionTimePicker
              id="schedule-end-time"
              label={formatMessage({ id: "addRequest.endTime" })}
              value={field.value}
              change={(value) => field.onChange(value)}
              disabled={scheduleAnytime}
            />
          )}
        />
        <ErrorMessage
          errors={errors}
          name="schedule_end_time"
          render={({ message }) => (
            <FieldErrorMessage message={message} className="mt-0" />
          )}
        />
      </div>
      <div className="flex items-end pb-2">
        <Controller
          name="schedule_anytime"
          control={control}
          render={({ field }) => (
            <SyncfusionCheckbox
              id="schedule-anytime"
              checked={field.value}
              change={(checked) => field.onChange(checked)}
              label={formatMessage({ id: "addRequest.anytime" })}
            />
          )}
        />
      </div>
      <div className="col-span-full flex flex-col gap-1">
        <ErrorMessage
          errors={errors}
          name="schedule_later"
          render={({ message }) => (
            <FieldErrorMessage message={message} className="mt-0" />
          )}
        />
        <ErrorMessage
          errors={errors}
          name="schedule_anytime"
          render={({ message }) => (
            <FieldErrorMessage message={message} className="mt-0" />
          )}
        />
      </div>
    </div>
  );
}
