import { Controller, type Control, type FieldErrors } from "react-hook-form";
import {
  SyncfusionCheckbox,
  SyncfusionDatePicker,
  SyncfusionTimePicker,
} from "@jadwalh-field/ui";
import type { AddJobFormData } from "../constants";
import { parseTimeToMinutes } from "@/utils/date";
import { ScheduleFieldErrorSlot } from "./ScheduleFieldErrorSlot";

type MessageFormatter = (
  descriptor: { id: string },
  values?: Record<string, string>,
) => string;

interface DateTimeScheduleFieldsProps<T extends AddJobFormData> {
  control: Control<T>;
  errors: FieldErrors<T>;
  jobType: string;
  scheduleLater: boolean;
  scheduleAnytime: boolean;
  pairWidthClassName: string;
  idPrefix: string;
  formatMessage: MessageFormatter;
  getValues: () => T;
  getValueByName: (name: keyof AddJobFormData) => string | boolean | undefined;
  setValue: (name: keyof AddJobFormData, value: string | boolean) => void;
  clearErrors: (name: keyof AddJobFormData | (keyof AddJobFormData)[]) => void;
  revalidate: (
    names?: keyof AddJobFormData | readonly (keyof AddJobFormData)[],
  ) => void;
  setScheduleLaterChecked: (checked: boolean) => void;
}

export function DateTimeScheduleFields<T extends AddJobFormData>({
  control,
  errors,
  jobType,
  scheduleLater,
  scheduleAnytime,
  pairWidthClassName,
  idPrefix,
  formatMessage,
  getValues,
  getValueByName,
  setValue,
  clearErrors,
  revalidate,
  setScheduleLaterChecked,
}: DateTimeScheduleFieldsProps<T>) {
  return (
    <>
      <div className="flex w-full flex-col gap-4">
        {jobType !== "2" && (
          <Controller
            name={"visit_is_schedule_later" as never}
            control={control}
            render={({ field }) => (
              <SyncfusionCheckbox
                id={`${idPrefix}-schedule-later`}
                checked={field.value}
                change={setScheduleLaterChecked}
                label={formatMessage({ id: "addRequest.scheduleLater" })}
              />
            )}
          />
        )}

        <div className="flex w-full flex-col gap-4">
          <div className="flex min-w-0 w-full flex-col">
            <label
              htmlFor={`${idPrefix}-start-date`}
              className="mb-1 block text-sm font-medium text-[#374151]"
            >
              {formatMessage({ id: "addRequest.startDate" })}
            </label>
            <Controller
              name={"visit_start_date" as never}
              control={control}
              rules={{
                validate: (value) => {
                  if (getValueByName("visit_is_schedule_later")) return true;
                  const v = value == null ? "" : String(value).trim();
                  if (v !== "") return true;
                  return formatMessage({
                    id: "addRequest.validation.scheduleStartDateRequired",
                  });
                },
              }}
              render={({ field }) => (
                <SyncfusionDatePicker
                  id={`${idPrefix}-start-date`}
                  className={pairWidthClassName}
                  placeholder={formatMessage({ id: "addRequest.startDate" })}
                  value={field.value}
                  change={(val) => {
                    field.onChange(val ?? "");
                    if (
                      (val ?? "") !== "" &&
                      getValueByName("visit_is_schedule_later")
                    ) {
                      return;
                    }
                    clearErrors("visit_start_date");
                    revalidate("visit_start_date");
                    revalidate("visit_end_time");
                  }}
                  disabled={!!scheduleLater}
                  error={!!errors.visit_start_date}
                />
              )}
            />
            <ScheduleFieldErrorSlot
              errors={errors as FieldErrors<AddJobFormData>}
              name="visit_start_date"
            />
          </div>
        </div>
      </div>

      <div className="flex w-full flex-col gap-4">
        <Controller
          name={"visit_is_any_time" as never}
          control={control}
          render={({ field }) => (
            <SyncfusionCheckbox
              id={`${idPrefix}-anytime`}
              disabled={!!scheduleLater}
              checked={field.value}
              change={(checked) => {
                field.onChange(checked);
                if (!checked) {
                  setValue("visit_start_time", "09:00");
                  setValue("visit_end_time", "10:00");
                } else {
                  setValue("visit_start_time", "");
                  setValue("visit_end_time", "");
                }
              }}
              label={formatMessage({ id: "addRequest.anytime" })}
            />
          )}
        />

        <div className="flex w-full flex-col gap-4 sm:flex-row sm:items-start sm:gap-4">
          <div className="flex min-w-0 flex-1 flex-col">
            <label
              htmlFor={`${idPrefix}-start-time`}
              className="mb-1 block text-sm font-medium text-[#374151]"
            >
              {formatMessage({ id: "addRequest.startTime" })}
            </label>
            <Controller
              name={"visit_start_time" as never}
              control={control}
              rules={{
                validate: (value) => {
                  if (scheduleAnytime || scheduleLater) return true;
                  const v = value == null ? "" : String(value).trim();
                  if (v !== "") return true;
                  return formatMessage({
                    id: "addRequest.validation.scheduleStartTimeRequired",
                  });
                },
              }}
              render={({ field }) => (
                <SyncfusionTimePicker
                  id={`${idPrefix}-start-time`}
                  className={pairWidthClassName}
                  placeholder={formatMessage({ id: "addRequest.startTime" })}
                  value={field.value}
                  change={(val) => {
                    field.onChange(val ?? "");
                    if ((val ?? "") !== "" && (scheduleAnytime || scheduleLater)) {
                      return;
                    }
                    clearErrors("visit_start_time");
                    revalidate("visit_start_time");
                    revalidate("visit_end_time");
                  }}
                  disabled={scheduleAnytime || !!scheduleLater}
                  error={!!errors.visit_start_time}
                />
              )}
            />
            <ScheduleFieldErrorSlot
              errors={errors as FieldErrors<AddJobFormData>}
              name="visit_start_time"
            />
          </div>
          <div className="flex min-w-0 flex-1 flex-col">
            <label
              htmlFor={`${idPrefix}-end-time`}
              className="mb-1 block text-sm font-medium text-[#374151]"
            >
              {formatMessage({ id: "addRequest.endTime" })}
            </label>
            <Controller
              name={"visit_end_time" as never}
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
                  const startT =
                    all.visit_start_time == null
                      ? ""
                      : String(all.visit_start_time).trim();
                  const startM = parseTimeToMinutes(startT);
                  const endM = parseTimeToMinutes(v);
                  if (startT && startM != null && endM != null && endM <= startM) {
                    return formatMessage({
                      id: "addRequest.validation.endTimeMustBeAfterStartTime",
                    });
                  }
                  return true;
                },
              }}
              render={({ field }) => (
                <SyncfusionTimePicker
                  id={`${idPrefix}-end-time`}
                  className={pairWidthClassName}
                  placeholder={formatMessage({ id: "addRequest.endTime" })}
                  value={field.value}
                  change={(val) => {
                    field.onChange(val ?? "");
                    if ((val ?? "") !== "" && (scheduleAnytime || scheduleLater)) {
                      return;
                    }
                    clearErrors("visit_end_time");
                    revalidate("visit_end_time");
                  }}
                  disabled={scheduleAnytime || !!scheduleLater}
                  error={!!errors.visit_end_time}
                />
              )}
            />
            <ScheduleFieldErrorSlot
              errors={errors as FieldErrors<AddJobFormData>}
              name="visit_end_time"
            />
          </div>
        </div>
      </div>
    </>
  );
}
