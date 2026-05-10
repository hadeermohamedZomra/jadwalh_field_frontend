import { Controller, type Control, type FieldErrors } from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";
import {
  FieldErrorMessage,
  SyncfusionDatePicker,
  SyncfusionFieldRadio,
  SyncfusionInput,
  SyncfusionSelect,
} from "@jadwalh-field/ui";
import type { AddJobFormData } from "../constants";
import { getLocalTodayYmd } from "./date";

type MessageFormatter = (
  descriptor: { id: string },
  values?: Record<string, string>,
) => string;

interface RecurrenceEndFieldsProps<T extends AddJobFormData> {
  control: Control<T>;
  errors: FieldErrors<T>;
  endCondition: string;
  endInputsApply: boolean;
  endConditionDisabled: boolean;
  isRtl: boolean;
  idPrefix: string;
  pairWidthClassName: string;
  formatMessage: MessageFormatter;
  getValueByName: (name: keyof AddJobFormData) => string | undefined;
  setValue: (name: keyof AddJobFormData, value: string) => void;
  clearErrors: (name: keyof AddJobFormData | (keyof AddJobFormData)[]) => void;
  revalidate: (
    names?: keyof AddJobFormData | readonly (keyof AddJobFormData)[],
  ) => void;
  endUnitDataSource: Array<{ value: string; text: string }>;
}

export function RecurrenceEndFields<T extends AddJobFormData>({
  control,
  errors,
  endCondition,
  endInputsApply,
  endConditionDisabled,
  isRtl,
  idPrefix,
  pairWidthClassName,
  formatMessage,
  getValueByName,
  setValue,
  clearErrors,
  revalidate,
  endUnitDataSource,
}: RecurrenceEndFieldsProps<T>) {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Controller
        name={"visit_end_condition" as never}
        control={control}
        rules={{
          validate: (value) => {
            if (endConditionDisabled) return true;
            if (value === "after" || value === "at") return true;
            return formatMessage({
              id: "jobs.form.validation.endConditionRequired",
            });
          },
        }}
        render={({ field }) => (
          <div
            className="flex min-w-0 flex-col gap-3"
            role="radiogroup"
            aria-label={formatMessage({
              id: "jobs.form.endConditionGroupLabel",
            })}
          >
            <SyncfusionFieldRadio
              id={`${idPrefix}-end-condition-after`}
              name="visit_end_condition"
              value="after"
              label={formatMessage({ id: "jobs.form.endsAfter" })}
              checked={field.value === "after"}
              disabled={endConditionDisabled}
              enableRtl={isRtl}
              change={() => {
                if (endConditionDisabled) return;
                field.onChange("after");
                setValue("visit_end_date", "");
                if (String(getValueByName("visit_end_after") ?? "").trim() === "") {
                  setValue("visit_end_after", "1");
                }
                clearErrors("visit_end_date");
                revalidate("visit_end_after");
                revalidate("visit_end_after_unit");
                revalidate("visit_end_date");
              }}
            />
            {endCondition === "after" && endInputsApply && (
              <div className="flex w-full min-w-0 flex-col gap-3 sm:flex-row sm:items-start sm:gap-3">
                <div className="min-w-0 flex-1">
                  <Controller
                    name={"visit_end_after" as never}
                    control={control}
                    rules={{
                      validate: (value) => {
                        if (!endInputsApply) return true;
                        if (getValueByName("visit_end_condition") !== "after") {
                          return true;
                        }
                        const s = value == null ? "" : String(value).trim();
                        const n = parseInt(s, 10);
                        if (!/^\d+$/.test(s) || !Number.isFinite(n)) {
                          return formatMessage({
                            id: "jobs.form.validation.endAfterNumber",
                          });
                        }
                        if (n < 1 || n > 999) {
                          return formatMessage({
                            id: "jobs.form.validation.endAfterRange",
                          });
                        }
                        return true;
                      },
                    }}
                    render={({ field: f2 }) => (
                      <SyncfusionInput
                        id={`${idPrefix}-end-after`}
                        type="number"
                        min={1}
                        max={999}
                        value={f2.value ?? ""}
                        change={(e: { value?: string }) =>
                          f2.onChange((e as { value?: string })?.value ?? "")
                        }
                        error={!!errors.visit_end_after}
                      />
                    )}
                  />
                  <ErrorMessage
                    errors={errors}
                    name="visit_end_after"
                    render={({ message }) => (
                      <FieldErrorMessage message={message} className="mt-1" />
                    )}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <Controller
                    name={"visit_end_after_unit" as never}
                    control={control}
                    rules={{
                      validate: (value) => {
                        if (!endInputsApply) return true;
                        if (getValueByName("visit_end_condition") !== "after") {
                          return true;
                        }
                        const v = value == null ? "" : String(value).trim();
                        if (v !== "") return true;
                        return formatMessage({
                          id: "jobs.form.validation.endAfterUnitRequired",
                        });
                      },
                    }}
                    render={({ field: f2 }) => (
                      <SyncfusionSelect
                        id={`${idPrefix}-end-after-unit`}
                        htmlAttributes={{
                          "aria-label": formatMessage({ id: "jobs.form.timeScale" }),
                        }}
                        placeholder={formatMessage({ id: "jobs.form.timeScale" })}
                        value={f2.value}
                        change={(e: { value?: string }) => {
                          const u = (e as { value?: string })?.value;
                          f2.onChange(
                            u != null && String(u).trim() !== "" ? String(u) : "",
                          );
                          revalidate("visit_end_after_unit");
                        }}
                        dataSource={endUnitDataSource}
                        fields={{ value: "value", text: "text" }}
                      />
                    )}
                  />
                  <ErrorMessage
                    errors={errors}
                    name="visit_end_after_unit"
                    render={({ message }) => (
                      <FieldErrorMessage message={message} className="mt-1" />
                    )}
                  />
                </div>
              </div>
            )}

            <SyncfusionFieldRadio
              id={`${idPrefix}-end-condition-at`}
              name="visit_end_condition"
              value="at"
              label={formatMessage({ id: "jobs.form.endsAt" })}
              checked={field.value === "at"}
              disabled={endConditionDisabled}
              enableRtl={isRtl}
              change={() => {
                if (endConditionDisabled) return;
                field.onChange("at");
                setValue("visit_end_after", "1");
                if (String(getValueByName("visit_end_date") ?? "").trim() === "") {
                  setValue("visit_end_date", getLocalTodayYmd());
                }
                revalidate("visit_end_date");
                revalidate("visit_end_after");
              }}
            />
            <div
              className={
                endCondition === "at" && endInputsApply
                  ? "flex w-full min-w-0 flex-col"
                  : "hidden"
              }
            >
              <div className="min-w-0 w-full">
                <label
                  htmlFor={`${idPrefix}-recurrence-end-date`}
                  className="mb-1 block text-sm text-[#374151]"
                >
                  {formatMessage({ id: "addRequest.endDate" })}
                </label>
                <Controller
                  name={"visit_end_date" as never}
                  control={control}
                  rules={{
                    validate: (value) => {
                      if (!endInputsApply) return true;
                      if (getValueByName("visit_end_condition") !== "at") {
                        return true;
                      }
                      const v = value == null ? "" : String(value).trim();
                      if (v !== "") return true;
                      return formatMessage({
                        id: "jobs.form.validation.endsOnRequired",
                      });
                    },
                  }}
                  render={({ field: f2 }) => (
                    <SyncfusionDatePicker
                      id={`${idPrefix}-recurrence-end-date`}
                      className={`${pairWidthClassName} min-w-0`}
                      placeholder={formatMessage({
                        id: "jobs.form.selectRecurrenceEndDate",
                      })}
                      value={f2.value}
                      change={(val) => {
                        f2.onChange(val ?? "");
                        revalidate("visit_end_date");
                      }}
                      error={!!errors.visit_end_date}
                    />
                  )}
                />
                <ErrorMessage
                  errors={errors}
                  name="visit_end_date"
                  render={({ message }) => (
                    <FieldErrorMessage message={message} className="mt-1" />
                  )}
                />
              </div>
            </div>
          </div>
        )}
      />
      <ErrorMessage
        errors={errors}
        name="visit_end_condition"
        render={({ message }) => (
          <FieldErrorMessage message={message} className="mt-1" />
        )}
      />
    </div>
  );
}
