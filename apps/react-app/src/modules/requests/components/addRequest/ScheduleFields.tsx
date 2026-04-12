import { useIntl } from "react-intl";
import { Controller } from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";
import {
  SyncfusionDatePicker,
  SyncfusionTimePicker,
  SyncfusionCheckbox,
  FieldErrorMessage,
} from "@jadwalh-field/ui";
import type {
  Control,
  FieldErrors,
  Path,
  UseFormClearErrors,
  UseFormGetValues,
  UseFormTrigger,
} from "react-hook-form";
import type { AddRequestFormData } from "./constants";
import {
  isSameScheduleDate,
  parseTimeToMinutes,
} from "@/utils/date";

/** Full width of parent when date/time fields sit in a shared row */
const SCHEDULE_FIELD_PAIR_W = "w-full max-w-full";

export interface ScheduleFieldsProps {
  control: Control<AddRequestFormData>;
  errors: FieldErrors<AddRequestFormData>;
  scheduleLater: boolean;
  scheduleAnytime: boolean;
  clearErrors: UseFormClearErrors<AddRequestFormData>;
  trigger: UseFormTrigger<AddRequestFormData>;
  /** True after at least one submit attempt — re-validates schedule fields on change. */
  scheduleFormSubmitted: boolean;
  getValues: UseFormGetValues<AddRequestFormData>;
  setValue: (
    name: keyof AddRequestFormData,
    value: string | boolean | string[],
  ) => void;
}

function ScheduleFieldErrorSlot({
  errors,
  name,
}: {
  errors: FieldErrors<AddRequestFormData>;
  name: Path<AddRequestFormData>;
}) {
  return (
    <div className={`mt-1`}>
      <ErrorMessage
        errors={errors}
        name={name}
        render={({ message }) => (
          <FieldErrorMessage message={message} className="mt-0" />
        )}
      />
    </div>
  );
}

export function ScheduleFields({
  control,
  errors,
  scheduleLater,
  scheduleAnytime,
  clearErrors,
  trigger,
  scheduleFormSubmitted,
  getValues,
  setValue,
}: ScheduleFieldsProps) {
  const { formatMessage } = useIntl();

  const revalidateAfterChange = (name: Path<AddRequestFormData>) => {
    if (!scheduleFormSubmitted) return;
    queueMicrotask(() => {
      void trigger(name);
    });
  };

  const onStartDateChange = (
    field: { onChange: (v: string) => void },
    value: string,
  ) => {
    field.onChange(value ?? "");
    const v = value == null ? "" : String(value).trim();
    if (scheduleLater || v !== "") clearErrors("start_date");
    revalidateAfterChange("start_date");
    if (scheduleFormSubmitted) {
      queueMicrotask(() => {
        void trigger("end_time");
      });
    }
  };

  const onStartTimeChange = (
    field: { onChange: (v: string) => void },
    value: string,
  ) => {
    field.onChange(value ?? "");
    const v = value == null ? "" : String(value).trim();
    if (scheduleAnytime || v !== "") clearErrors("start_time");
    revalidateAfterChange("start_time");
    if (scheduleFormSubmitted) {
      queueMicrotask(() => {
        void trigger("end_time");
      });
    }
  };

  const onEndDateChange = (
    field: { onChange: (v: string) => void },
    value: string,
  ) => {
    field.onChange(value ?? "");
    const v = value == null ? "" : String(value).trim();
    if (scheduleLater || v !== "") clearErrors("end_date");
    revalidateAfterChange("end_date");
    if (scheduleFormSubmitted) {
      queueMicrotask(() => {
        void trigger("end_time");
      });
    }
  };

  const onEndTimeChange = (
    field: { onChange: (v: string) => void },
    value: string,
  ) => {
    field.onChange(value ?? "");
    const v = value == null ? "" : String(value).trim();
    if (scheduleAnytime || v !== "") clearErrors("end_time");
    revalidateAfterChange("end_time");
  };

  return (
    <div className="flex flex-col gap-[20px]">
      {/* Dates: checkbox full width, then start + end sharing row */}
      <div className="flex w-full flex-col gap-4">
        <div className="w-full">
          <Controller
            name="schedule_later"
            control={control}
            render={({ field }) => (
              <SyncfusionCheckbox
                id="schedule-later"
                checked={field.value}
                change={(checked) => {
                  field.onChange(checked);
                  clearErrors(["start_date", "end_date"]);
                  if (!checked) {
                    setValue(
                      "start_date",
                      new Date().toISOString().split("T")[0],
                    );
                    setValue(
                      "end_date",
                      new Date().toISOString().split("T")[0],
                    );
                  } else {
                    setValue("schedule_anytime", true);
                    setValue("start_date", "");
                    setValue("end_date", "");
                    setValue("start_time", "");
                    setValue("end_time", "");
                    clearErrors([
                      "start_date",
                      "end_date",
                      "start_time",
                      "end_time",
                    ]);
                  }
                }}
                label={formatMessage({ id: "addRequest.scheduleLater" })}
              />
            )}
          />
        </div>
        <div className="flex w-full flex-col gap-4 sm:flex-row sm:items-start sm:gap-4">
          <div className="flex min-w-0 flex-1 flex-col">
            <Controller
              name="start_date"
              control={control}
              rules={{
                validate: (value) => {
                  if (scheduleLater) return true;
                  const v = value == null ? "" : String(value).trim();
                  if (v !== "") return true;
                  return formatMessage({
                    id: "addRequest.validation.scheduleStartDateRequired",
                  });
                },
              }}
              render={({ field }) => (
                <SyncfusionDatePicker
                  id="schedule-start-date"
                  className={SCHEDULE_FIELD_PAIR_W}
                  placeholder={formatMessage({ id: "addRequest.startDate" })}
                  value={field.value}
                  change={(value) => onStartDateChange(field, value)}
                  disabled={scheduleLater}
                  error={!!errors.start_date}
                />
              )}
            />
            <ScheduleFieldErrorSlot errors={errors} name="start_date" />
          </div>
          <div className="flex min-w-0 flex-1 flex-col">
            <Controller
              name="end_date"
              control={control}
              rules={{
                validate: (value) => {
                  if (scheduleLater) return true;
                  const v = value == null ? "" : String(value).trim();
                  if (v !== "") return true;
                  return formatMessage({
                    id: "addRequest.validation.scheduleEndDateRequired",
                  });
                },
              }}
              render={({ field }) => (
                <SyncfusionDatePicker
                  id="schedule-end-date"
                  className={SCHEDULE_FIELD_PAIR_W}
                  placeholder={formatMessage({ id: "addRequest.endDate" })}
                  value={field.value}
                  change={(value) => onEndDateChange(field, value)}
                  disabled={scheduleLater}
                  error={!!errors.end_date}
                />
              )}
            />
            <ScheduleFieldErrorSlot errors={errors} name="end_date" />
          </div>
        </div>
      </div>

      {/* Times: checkbox full width, then start + end sharing row */}
      <div className="flex w-full flex-col gap-4">
        <div className="w-full">
          <Controller
            name="schedule_anytime"
            control={control}
            render={({ field }) => (
              <SyncfusionCheckbox
                id="schedule-anytime"
                disabled={scheduleLater}
                checked={field.value}
                change={(checked) => {
                  field.onChange(checked);
                  if (!checked) {
                    setValue("start_time", "09:00");
                    setValue("end_time", "10:00");
                  } else {
                    setValue("start_time", "");
                    setValue("end_time", "");
                  }
                }}
                label={formatMessage({ id: "addRequest.anytime" })}
              />
            )}
          />
        </div>
        <div className="flex w-full flex-col gap-4 sm:flex-row sm:items-start sm:gap-4">
          <div className="flex min-w-0 flex-1 flex-col">
            <Controller
              name="start_time"
              control={control}
              rules={{
                validate: (value) => {
                  if (scheduleAnytime) return true;
                  const v = value == null ? "" : String(value).trim();
                  if (v !== "") return true;
                  return formatMessage({
                    id: "addRequest.validation.scheduleStartTimeRequired",
                  });
                },
              }}
              render={({ field }) => (
                <SyncfusionTimePicker
                  id="schedule-start-time"
                  className={SCHEDULE_FIELD_PAIR_W}
                  placeholder={formatMessage({ id: "addRequest.startTime" })}
                  value={field.value}
                  change={(value) => onStartTimeChange(field, value)}
                  disabled={scheduleAnytime || scheduleLater}
                  error={!!errors.start_time}
                />
              )}
            />
            <ScheduleFieldErrorSlot errors={errors} name="start_time" />
          </div>
          <div className="flex min-w-0 flex-1 flex-col">
            <Controller
              name="end_time"
              control={control}
              rules={{
                validate: (value) => {
                  if (scheduleAnytime || scheduleLater) return true;
                  const v = value == null ? "" : String(value).trim();
                  if (v === "") {
                    return formatMessage({
                      id: "addRequest.validation.scheduleEndTimeRequired",
                    });
                  }
                  const all = getValues();
                  const startD = all.start_date?.trim() ?? "";
                  const endD = all.end_date?.trim() ?? "";
                  const startT =
                    all.start_time == null
                      ? ""
                      : String(all.start_time).trim();
                  const startM = parseTimeToMinutes(startT);
                  const endM = parseTimeToMinutes(v);
                  if (
                    startD &&
                    endD &&
                    isSameScheduleDate(startD, endD) &&
                    startT &&
                    startM != null &&
                    endM != null &&
                    endM <= startM
                  ) {
                    return formatMessage({
                      id: "addRequest.validation.endTimeMustBeAfterStartTime",
                    });
                  }
                  return true;
                },
              }}
              render={({ field }) => (
                <SyncfusionTimePicker
                  id="schedule-end-time"
                  className={SCHEDULE_FIELD_PAIR_W}
                  placeholder={formatMessage({ id: "addRequest.endTime" })}
                  value={field.value}
                  change={(value) => onEndTimeChange(field, value)}
                  disabled={scheduleAnytime || scheduleLater}
                  error={!!errors.end_time}
                />
              )}
            />
            <ScheduleFieldErrorSlot errors={errors} name="end_time" />
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-1">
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
