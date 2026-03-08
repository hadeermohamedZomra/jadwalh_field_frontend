import { useIntl } from "react-intl";
import { Controller } from "react-hook-form";
import {
  SyncfusionDatePicker,
  SyncfusionTimePicker,
  SyncfusionCheckbox,
} from "@jadwalh-field/ui";
import type { Control } from "react-hook-form";
import type { AddRequestFormData } from "./constants";

export interface ScheduleFieldsProps {
  control: Control<AddRequestFormData>;
  scheduleLater: boolean;
  scheduleAnytime: boolean;
}

export function ScheduleFields({
  control,
  scheduleLater,
  scheduleAnytime,
}: ScheduleFieldsProps) {
  const { formatMessage } = useIntl();

  return (
    <div className="grid gap-x-4 gap-y-4 w-max max-w-full grid-cols-[minmax(240px,240px)_minmax(240px,240px)_auto]">
      <div className="min-w-0">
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
      </div>
      <div className="min-w-0">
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
      <div className="min-w-0">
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
      </div>
      <div className="min-w-0">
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
    </div>
  );
}
