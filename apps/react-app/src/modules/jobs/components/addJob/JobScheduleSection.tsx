import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useIntl } from "react-intl";
import { Controller } from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";
import { HiXMark, HiCheck } from "react-icons/hi2";
import {
  SyncfusionCheckbox,
  SyncfusionDatePicker,
  SyncfusionTimePicker,
  SyncfusionSelect,
  SyncfusionInput,
  SyncfusionFieldRadio,
  FieldErrorMessage,
  BlackTooltip,
} from "@jadwalh-field/ui";
import { IoInformationCircle } from "react-icons/io5";
import type {
  Control,
  FieldErrors,
  UseFormClearErrors,
  UseFormGetValues,
  UseFormSetValue,
  UseFormTrigger,
  UseFormWatch,
} from "react-hook-form";
import type { AddJobFormData } from "./constants";
import { TEAM_REMINDER_OPTIONS } from "@/modules/requests/components/addRequest/constants";
import { parseTimeToMinutes } from "@/utils/date";
import { useAppSelector } from "@/store/hooks";
import {
  JOB_END_AFTER_UNIT_API,
  JOB_REPEAT_TYPE_KEYS,
  endAfterUnitKeyFromApi,
  formatMonthlyOrdinalLabel,
  parseYmdToDate,
} from "./jobScheduleHelpers";
import {
  countCustomScheduleOccurrences,
  formatCustomScheduleDescription,
  hasConfiguredCustomSchedule,
  normalizeCustomSchedule,
} from "./customScheduleHelpers";
import type {
  JobEndAfterUnitKey,
  JobRepeatTypeKey,
} from "./jobScheduleHelpers";
import { CustomRepeatScheduleModal } from "./CustomRepeatScheduleModal";
import { getProfileData } from "@/store/profile.slice";
import { useSelector } from "react-redux";

const SCHEDULE_FIELD_PAIR_W = "w-full max-w-full";

const FALLBACK_END_UNIT_VALUES: string[] = [
  JOB_END_AFTER_UNIT_API.day,
  JOB_END_AFTER_UNIT_API.week,
  JOB_END_AFTER_UNIT_API.month,
  JOB_END_AFTER_UNIT_API.year,
];

function ScheduleFieldErrorSlot({
  errors,
  name,
}: {
  errors: FieldErrors<AddJobFormData>;
  name: keyof FieldErrors<AddJobFormData>;
}) {
  return (
    <div className="mt-1">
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

function addDays(d: Date, n: number): Date {
  const x = new Date(d.getTime());
  x.setDate(x.getDate() + n);
  return x;
}

function toYmd(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function getLocalTodayYmd(): string {
  return toYmd(new Date());
}

function countStepOccurrences(
  start: Date,
  end: Date,
  stepDays: number,
): number {
  if (end < start) return 0;
  let count = 0;
  const d = new Date(start.getTime());
  while (d <= end) {
    count += 1;
    d.setDate(d.getDate() + stepDays);
  }
  return count;
}

function countOccurrencesBetween(
  start: Date,
  end: Date,
  repeat: JobRepeatTypeKey,
  customSchedule: AddJobFormData["visit_custom_schedule"],
): number {
  if (end < start) return 0;
  const dayMs = 86400000;
  const diffDays = Math.floor((end.getTime() - start.getTime()) / dayMs) + 1;
  switch (repeat) {
    case "does_not_repeat":
    case "as_needed":
      return 1;
    case "daily":
      return diffDays;
    case "weekly":
      return countStepOccurrences(start, end, 7);
    case "biweekly":
      return countStepOccurrences(start, end, 14);
    case "monthly": {
      let count = 0;
      const d = new Date(start.getTime());
      while (d <= end) {
        count += 1;
        d.setMonth(d.getMonth() + 1);
      }
      return count;
    }
    case "custom":
      return countCustomScheduleOccurrences(customSchedule, start, end);
    default:
      return Math.max(1, diffDays);
  }
}

function computeEndYmdFromDuration(
  startYmd: string,
  amount: number,
  unitRaw: string,
): string | null {
  if (amount < 1) return null;
  const start = parseYmdToDate(startYmd);
  if (!start) return null;
  const unit = endAfterUnitKeyFromApi(unitRaw) as JobEndAfterUnitKey;

  switch (unit) {
    case "day":
      return toYmd(addDays(start, amount - 1));
    case "week":
      return toYmd(addDays(start, amount * 7 - 1));
    case "month": {
      const end = new Date(start.getTime());
      end.setMonth(end.getMonth() + amount);
      end.setDate(end.getDate() - 1);
      return toYmd(end);
    }
    case "year": {
      const end = new Date(start.getTime());
      end.setFullYear(end.getFullYear() + amount);
      end.setDate(end.getDate() - 1);
      return toYmd(end);
    }
    default:
      return startYmd;
  }
}

function ScheduleSummaryItem({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <span className="inline-flex items-baseline gap-1">
      <span className="font-normal text-[var(--color-text-secondary)]">
        {label}
      </span>
      <span className="font-normal text-[var(--color-text-primary)]">
        {value}
      </span>
    </span>
  );
}

export interface JobScheduleSectionProps {
  containerWidth: string;
  control: Control<AddJobFormData>;
  errors: FieldErrors<AddJobFormData>;
  setValue: UseFormSetValue<AddJobFormData>;
  getValues: UseFormGetValues<AddJobFormData>;
  clearErrors: UseFormClearErrors<AddJobFormData>;
  trigger: UseFormTrigger<AddJobFormData>;
  watch: UseFormWatch<AddJobFormData>;
  scheduleFormSubmitted: boolean;
  teamMembers: { id: string; name: string }[];
}

export function JobScheduleSection({
  containerWidth,
  control,
  errors,
  setValue,
  getValues,
  clearErrors,
  trigger,
  watch,
  scheduleFormSubmitted,
  teamMembers,
}: JobScheduleSectionProps) {
  const { formatMessage, locale } = useIntl();
  const isRtl = locale === "ar";
  const locTag = isRtl ? "ar-SA" : "en-US";
  const profile = useSelector(getProfileData);

  const scheduleLater = watch("visit_is_schedule_later");
  const scheduleAnytime = watch("visit_is_any_time");
  const repeatType = watch("visit_repeat_type");
  const startDate = watch("visit_start_date");
  const endCondition = watch("visit_end_condition");
  const endAfter = watch("visit_end_after");
  const endAfterUnit = watch("visit_end_after_unit");
  const customSchedule = watch("visit_custom_schedule");
  /** Recurrence end date when "Ends on" is selected; maps to `visit[end_date]` on submit. */
  const recurrenceEndDate = watch("visit_end_date");
  const jobType = watch("visit_job_type");
  const userIds = watch("visit_user_ids") ?? [];

  const enums = useAppSelector((state) => state.enumsData.enums);
  const visitEndAfterUnitEnum = (
    (enums?.visit_end_after_unit_enum as
      | { label: string; value: string }[]
      | undefined) ?? []
  ).filter(
    (e) =>
      e &&
      typeof e === "object" &&
      e.value != null &&
      String(e.value).trim() !== "",
  );

  const revalidate = (name: Parameters<UseFormTrigger<AddJobFormData>>[0]) => {
    if (!scheduleFormSubmitted) return;
    queueMicrotask(() => {
      void trigger(name);
    });
  };

  const setScheduleLaterChecked = useCallback(
    (checked: boolean) => {
      setValue("visit_is_schedule_later", checked, { shouldDirty: true });
      clearErrors(["visit_start_date", "visit_end_date"]);

      if (!checked) {
        const today = getLocalTodayYmd();
        setValue("visit_start_date", today, { shouldDirty: true });
      } else {
        setValue("visit_is_any_time", true, { shouldDirty: true });
        setValue("visit_start_date", "", { shouldDirty: true });
        setValue("visit_end_date", "", { shouldDirty: true });
        setValue("visit_start_time", "", { shouldDirty: true });
        setValue("visit_end_time", "", { shouldDirty: true });
        clearErrors([
          "visit_start_date",
          "visit_end_date",
          "visit_start_time",
          "visit_end_time",
        ]);
      }

      revalidate("visit_start_date");
    },
    [clearErrors, revalidate, setValue],
  );

  const repeatTypeDataSource = useMemo(() => {
    return JOB_REPEAT_TYPE_KEYS.filter(
      (key) => !(jobType === "2" && key === "does_not_repeat"),
    ).map((key) => {
      let text: string;
      const d0 = parseYmdToDate(String(startDate ?? ""));
      const weekdayLong = d0
        ? d0.toLocaleDateString(locTag, { weekday: "long" })
        : "";

      switch (key) {
        case "does_not_repeat":
          text = formatMessage({ id: "jobs.form.repeat.doesNotRepeat" });
          break;
        case "daily":
          text = formatMessage({ id: "jobs.form.repeat.daily" });
          break;
        case "weekly":
          text = weekdayLong
            ? formatMessage(
                { id: "jobs.form.repeat.weeklyOnDay" },
                { day: weekdayLong },
              )
            : formatMessage({ id: "jobs.form.repeat.weekly" });
          break;
        case "biweekly":
          text = weekdayLong
            ? formatMessage(
                { id: "jobs.form.repeat.biweeklyOnDay" },
                { day: weekdayLong },
              )
            : formatMessage({ id: "jobs.form.repeat.biweekly" });
          break;
        case "monthly": {
          const dM = d0;
          if (dM) {
            const dom = dM.getDate();
            const dayLabel = isRtl
              ? String(dom)
              : formatMonthlyOrdinalLabel(dom, "en");
            text = formatMessage(
              { id: "jobs.form.repeat.monthlyOnDay" },
              { day: dayLabel },
            );
          } else {
            text = formatMessage({ id: "jobs.form.repeat.monthly" });
          }
          break;
        }
        case "as_needed":
          text = formatMessage({ id: "jobs.form.repeat.asNeeded" });
          break;
        case "custom":
          text = formatMessage({ id: "jobs.form.repeat.custom" });
          break;
        default:
          text = key;
      }

      return {
        value: key,
        text,
      };
    });
  }, [jobType, startDate, formatMessage, locTag, isRtl]);

  const endUnitDataSource = useMemo(() => {
    if (visitEndAfterUnitEnum.length > 0) {
      return visitEndAfterUnitEnum.map((e) => ({
        value: String(e.value).trim(),
        text: (e.label ?? String(e.value)).trim(),
      }));
    }
    return FALLBACK_END_UNIT_VALUES.map((v) => ({
      value: v,
      text:
        v === JOB_END_AFTER_UNIT_API.day
          ? formatMessage({ id: "jobs.form.endAfterUnit.day" })
          : v === JOB_END_AFTER_UNIT_API.week
            ? formatMessage({ id: "jobs.form.endAfterUnit.week" })
            : v === JOB_END_AFTER_UNIT_API.month
              ? formatMessage({ id: "jobs.form.endAfterUnit.month" })
              : formatMessage({ id: "jobs.form.endAfterUnit.year" }),
    }));
  }, [visitEndAfterUnitEnum, formatMessage]);

  const recurringRepeatOptions = useMemo(
    () => JOB_REPEAT_TYPE_KEYS.filter((key) => key !== "does_not_repeat"),
    [],
  );
  const [isCustomScheduleModalOpen, setIsCustomScheduleModalOpen] =
    useState(false);
  const previousRepeatBeforeCustomRef = useRef<JobRepeatTypeKey | "">("");
  const hasSavedCustomScheduleRef = useRef(
    hasConfiguredCustomSchedule(customSchedule),
  );
  const endConditionDisabled =
    !!scheduleLater ||
    repeatType === "does_not_repeat" ||
    repeatType === "";
  const endInputsApply =
    !endConditionDisabled && (endCondition === "after" || endCondition === "at");

  useEffect(() => {
    hasSavedCustomScheduleRef.current = hasConfiguredCustomSchedule(customSchedule);
  }, [customSchedule]);

  useEffect(() => {
    if (!endConditionDisabled) return;
    if (getValues("visit_end_condition") !== "") {
      setValue("visit_end_condition", "", { shouldDirty: true });
    }
    setValue("visit_end_after", "", { shouldDirty: true });
    setValue("visit_end_after_unit", "", { shouldDirty: true });
    setValue("visit_end_date", "", { shouldDirty: true });
    clearErrors([
      "visit_end_condition",
      "visit_end_after",
      "visit_end_after_unit",
      "visit_end_date",
    ]);
  }, [endConditionDisabled, setValue, clearErrors, getValues]);

  useEffect(() => {
    if (endConditionDisabled) return;
    const currentEndCondition = getValues("visit_end_condition");
    if (currentEndCondition === "after" || currentEndCondition === "at") return;

    setValue("visit_end_condition", "after", { shouldDirty: true });
    if (String(getValues("visit_end_after") ?? "").trim() === "") {
      setValue("visit_end_after", "1", { shouldDirty: true });
    }
    if (String(getValues("visit_end_after_unit") ?? "").trim() === "") {
      const firstUnit = endUnitDataSource[0]?.value;
      if (firstUnit != null && String(firstUnit).trim() !== "") {
        setValue("visit_end_after_unit", String(firstUnit).trim(), {
          shouldDirty: true,
        });
      }
    }
    clearErrors(["visit_end_condition", "visit_end_after", "visit_end_after_unit"]);
  }, [endConditionDisabled, getValues, setValue, clearErrors, endUnitDataSource]);

  useEffect(() => {
    const current = getValues("visit_end_after_unit")?.trim() ?? "";
    if (current !== "") return;
    const first =
      visitEndAfterUnitEnum[0]?.value ?? FALLBACK_END_UNIT_VALUES[0];
    if (first != null && String(first).trim() !== "") {
      setValue("visit_end_after_unit", String(first).trim(), {
        shouldDirty: false,
      });
    }
  }, [getValues, setValue, visitEndAfterUnitEnum]);

  const previousJobTypeRef = useRef<AddJobFormData["visit_job_type"] | null>(
    null,
  );
  useEffect(() => {
    const prev = previousJobTypeRef.current;
    previousJobTypeRef.current = jobType;
    if (prev == null || prev === jobType || jobType !== "2") return;

    const currentRepeat = getValues("visit_repeat_type");
    if (currentRepeat === "does_not_repeat") {
      setValue("visit_repeat_type", "", { shouldDirty: true });
      clearErrors("visit_repeat_type");
      return;
    }
    if (currentRepeat === "") return;
    if (
      !recurringRepeatOptions.includes(currentRepeat as JobRepeatTypeKey)
    ) {
      setValue("visit_repeat_type", "", { shouldDirty: true });
      clearErrors("visit_repeat_type");
    }
  }, [jobType, getValues, setValue, clearErrors, recurringRepeatOptions]);

  useEffect(() => {
    if (jobType !== "2" || !scheduleLater) return;
    setScheduleLaterChecked(false);
  }, [jobType, scheduleLater, setScheduleLaterChecked]);

  const showEmailReminder =
    userIds.length > 0 ||
    !!errors.visit_is_send_email_for_users ||
    !!errors.visit_team_reminder;

  const jobTypeTabIndex = jobType === "2" ? 1 : 0;

  const scheduleSummaryContent = useMemo(() => {
    const startYmd = String(startDate ?? "").trim();
    if (scheduleLater || startYmd === "") return null;

    const formattedStart = new Intl.DateTimeFormat(locTag, {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(parseYmdToDate(startYmd) ?? new Date(`${startYmd}T12:00:00`));

    let scheduleEndYmd: string | null = null;
    if (endCondition === "at") {
      scheduleEndYmd = String(recurrenceEndDate ?? "").trim() || null;
    } else if (endCondition === "after") {
      const amount = parseInt(String(endAfter ?? "").trim(), 10);
      if (Number.isFinite(amount) && amount > 0) {
        scheduleEndYmd = computeEndYmdFromDuration(
          startYmd,
          amount,
          endAfterUnit ?? "",
        );
      }
    }

    if (!scheduleEndYmd) return null;

    const start = parseYmdToDate(startYmd);
    const end = parseYmdToDate(scheduleEndYmd);
    if (!start || !end) return null;

    const totalVisits = Math.max(
      1,
      countOccurrencesBetween(
        start,
        end,
        repeatType === "" ? "does_not_repeat" : repeatType,
        normalizeCustomSchedule(customSchedule),
      ),
    );

    const formattedEnd = new Intl.DateTimeFormat(locTag, {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(end);

    if (totalVisits === 1) {
      return (
        <>
          <ScheduleSummaryItem
            label={formatMessage({
              id: "jobs.detail.scheduleSummaryVisitCountLabel",
            })}
            value={String(totalVisits)}
          />
          <span className="font-normal text-[var(--color-text-secondary)]">
            |
          </span>
          <ScheduleSummaryItem
            label={formatMessage({ id: "jobs.detail.scheduleSummaryOnLabel" })}
            value={formattedStart}
          />
        </>
      );
    }

    return (
      <>
        <ScheduleSummaryItem
          label={formatMessage({
            id: "jobs.detail.scheduleSummaryVisitCountLabel",
          })}
          value={String(totalVisits)}
        />
        <span className="font-normal text-[var(--color-text-secondary)]">
          |
        </span>
        <ScheduleSummaryItem
          label={formatMessage({
            id: "jobs.detail.scheduleSummaryStartsLabel",
          })}
          value={formattedStart}
        />
        <span className="font-normal text-[var(--color-text-secondary)]">
          |
        </span>
        <ScheduleSummaryItem
          label={formatMessage({ id: "jobs.detail.scheduleSummaryEndsLabel" })}
          value={formattedEnd}
        />
      </>
    );
  }, [
    endAfter,
    endAfterUnit,
    endCondition,
    recurrenceEndDate,
    formatMessage,
    locTag,
    repeatType,
    scheduleLater,
    startDate,
    customSchedule,
  ]);

  const customScheduleDescription = useMemo(() => {
    if (repeatType !== "custom") return "";
    const normalized = normalizeCustomSchedule(customSchedule);
    if (!hasConfiguredCustomSchedule(normalized)) return "";

    const compactDayLabelByValue: Record<string, string> = locale === "ar"
      ? {
          "1": "أحد",
          "2": "إثن",
          "3": "ثلا",
          "4": "أرب",
          "5": "خمي",
          "6": "جمع",
          "7": "سبت",
        }
      : {
          "1": "Sun",
          "2": "Mon",
          "3": "Tue",
          "4": "Wed",
          "5": "Thu",
          "6": "Fri",
          "7": "Sat",
        };

    const dayLabels = (
      (enums?.day_of_week_enums as Array<{ label: string; value: string }> | undefined) ??
      []
    ).reduce<Record<string, string>>((acc, entry) => {
      const value = String(entry.value ?? "").trim();
      if (!value) return acc;
      acc[value] =
        compactDayLabelByValue[value] ?? String(entry.label ?? "").trim();
      return acc;
    }, {});

    return formatCustomScheduleDescription(normalized, {
      locale,
      dayLabels,
      getUnitLabel: (unit, interval) => {
        if (unit === JOB_END_AFTER_UNIT_API.day) {
          return formatMessage({
            id:
              interval === 1
                ? "jobs.form.customSchedule.unit.day"
                : "jobs.form.customSchedule.unit.days",
          });
        }
        if (unit === JOB_END_AFTER_UNIT_API.week) {
          return formatMessage({
            id:
              interval === 1
                ? "jobs.form.customSchedule.unit.week"
                : "jobs.form.customSchedule.unit.weeks",
          });
        }
        if (unit === JOB_END_AFTER_UNIT_API.month) {
          return formatMessage({
            id:
              interval === 1
                ? "jobs.form.customSchedule.unit.month"
                : "jobs.form.customSchedule.unit.months",
          });
        }
        return formatMessage({
          id:
            interval === 1
              ? "jobs.form.customSchedule.unit.year"
              : "jobs.form.customSchedule.unit.years",
        });
      },
      words: {
        repeatsEvery: formatMessage({ id: "jobs.form.customSchedule.repeatsEvery" }),
        on: formatMessage({ id: "jobs.form.customSchedule.on" }),
        dayOfMonth: formatMessage({ id: "jobs.form.customSchedule.dayWord" }),
        lastDay: formatMessage({ id: "jobs.form.customSchedule.lastDay" }),
      },
    });
  }, [customSchedule, repeatType, enums?.day_of_week_enums, locale, formatMessage]);

  const [teamOpen, setTeamOpen] = useState(false);
  const teamRef = useRef<HTMLDivElement>(null);
  const teamInputRef = useRef<HTMLInputElement>(null);
  const [searchText, setSearchText] = useState("");

  useEffect(() => {
    if (!teamOpen) return;
    function onDocMouseDown(e: MouseEvent) {
      if (teamRef.current && !teamRef.current.contains(e.target as Node)) {
        setTeamOpen(false);
      }
    }
    document.addEventListener("mousedown", onDocMouseDown, true);
    return () =>
      document.removeEventListener("mousedown", onDocMouseDown, true);
  }, [teamOpen]);

  const selectedMembers = userIds
    .map((id) => teamMembers.find((m) => m.id === id))
    .filter(Boolean) as { id: string; name: string }[];

  const filteredMembers = searchText.trim()
    ? teamMembers.filter((m) =>
        m.name.toLowerCase().includes(searchText.trim().toLowerCase()),
      )
    : teamMembers;

  const setJobTab = (idx: number) => {
    setValue("visit_job_type", idx === 1 ? "2" : "1", {
      shouldDirty: true,
    });
  };

  return (
    <div
      className={`${containerWidth} bg-white rounded-lg border-[0.5px] border-[#3C3C434A]`}
    >
      <div className="flex flex-col gap-0 rounded-t-lg border-b-[0.5px] border-[var(--color-border-subtle)] bg-[var(--color-bg-input)] px-4 md:px-6">
        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1 py-3">
          <div className="flex items-center justify-start gap-2">
            <h2 className="text-lg font-medium leading-7 text-[var(--color-text-primary)]">
              {formatMessage({ id: "jobs.form.scheduleCardTitle" })}
            </h2>
            <BlackTooltip
              text={formatMessage(
                { id: "addRequest.timezone" },
                { timezone: profile?.regional_settings?.timezone ?? "" },
              )}
            >
              <IoInformationCircle className="w-4 h-4 text-[#111827]" />
            </BlackTooltip>
          </div>
          {scheduleSummaryContent ? (
            <div className="flex max-w-full flex-wrap items-center justify-end gap-x-2 gap-y-1 text-[13px] leading-snug sm:text-sm">
              {scheduleSummaryContent}
            </div>
          ) : null}
        </div>
        <div
          className="flex h-12 min-w-0 items-stretch bg-[#F9FAFB] -mx-4 md:-mx-6 px-4 md:px-6"
          role="tablist"
        >
          <button
            type="button"
            role="tab"
            aria-selected={jobTypeTabIndex === 0}
            className={`shrink-0 px-0 h-full inline-flex items-center me-6 text-sm font-medium border-b-2 -mb-px transition-colors bg-transparent ${
              jobTypeTabIndex === 0
                ? "border-b-[#4F46E5] text-[#4F46E5]"
                : "border-b-transparent text-muted"
            }`}
            onClick={() => setJobTab(0)}
          >
            {formatMessage({ id: "jobs.form.jobTypeOneOff" })}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={jobTypeTabIndex === 1}
            className={`shrink-0 px-0 h-full inline-flex items-center text-sm font-medium border-b-2 -mb-px transition-colors bg-transparent ${
              jobTypeTabIndex === 1
                ? "border-b-[#4F46E5] text-[#4F46E5]"
                : "border-b-transparent text-muted"
            }`}
            onClick={() => setJobTab(1)}
          >
            {formatMessage({ id: "jobs.form.jobTypeRecurring" })}
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-5 p-6">
        {/* Schedule later + dates */}
        <div className="flex w-full flex-col gap-4">
          {jobType !== "2" && (
            <Controller
              name="visit_is_schedule_later"
              control={control}
              render={({ field }) => (
                <SyncfusionCheckbox
                  id="job-visit-schedule-later"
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
                htmlFor="job-visit-start-date"
                className="mb-1 block text-sm font-medium text-[#374151]"
              >
                {formatMessage({ id: "addRequest.startDate" })}
              </label>
              <Controller
                name="visit_start_date"
                control={control}
                rules={{
                  validate: (value) => {
                    if (getValues("visit_is_schedule_later")) return true;
                    const v = value == null ? "" : String(value).trim();
                    if (v !== "") return true;
                    return formatMessage({
                      id: "addRequest.validation.scheduleStartDateRequired",
                    });
                  },
                }}
                render={({ field }) => (
                  <SyncfusionDatePicker
                    id="job-visit-start-date"
                    className={SCHEDULE_FIELD_PAIR_W}
                    placeholder={formatMessage({ id: "addRequest.startDate" })}
                    value={field.value}
                    change={(val) => {
                      field.onChange(val ?? "");
                      if (
                        (val ?? "") !== "" &&
                        getValues("visit_is_schedule_later")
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
              <ScheduleFieldErrorSlot errors={errors} name="visit_start_date" />
            </div>
          </div>
        </div>

        {/* Anytime + times */}
        <div className="flex w-full flex-col gap-4">
          <Controller
            name="visit_is_any_time"
            control={control}
            render={({ field }) => (
              <SyncfusionCheckbox
                id="job-visit-anytime"
                disabled={!!scheduleLater}
                checked={field.value}
                change={(checked) => {
                  field.onChange(checked);
                  if (!checked) {
                    setValue("visit_start_time", "09:00", {
                      shouldDirty: true,
                    });
                    setValue("visit_end_time", "10:00", { shouldDirty: true });
                  } else {
                    setValue("visit_start_time", "", { shouldDirty: true });
                    setValue("visit_end_time", "", { shouldDirty: true });
                  }
                }}
                label={formatMessage({ id: "addRequest.anytime" })}
              />
            )}
          />

          <div className="flex w-full flex-col gap-4 sm:flex-row sm:items-start sm:gap-4">
            <div className="flex min-w-0 flex-1 flex-col">
              <label
                htmlFor="job-visit-start-time"
                className="mb-1 block text-sm font-medium text-[#374151]"
              >
                {formatMessage({ id: "addRequest.startTime" })}
              </label>
              <Controller
                name="visit_start_time"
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
                    id="job-visit-start-time"
                    className={SCHEDULE_FIELD_PAIR_W}
                    placeholder={formatMessage({ id: "addRequest.startTime" })}
                    value={field.value}
                    change={(val) => {
                      field.onChange(val ?? "");
                      if (
                        (val ?? "") !== "" &&
                        (scheduleAnytime || scheduleLater)
                      ) {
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
              <ScheduleFieldErrorSlot errors={errors} name="visit_start_time" />
            </div>
            <div className="flex min-w-0 flex-1 flex-col">
              <label
                htmlFor="job-visit-end-time"
                className="mb-1 block text-sm font-medium text-[#374151]"
              >
                {formatMessage({ id: "addRequest.endTime" })}
              </label>
              <Controller
                name="visit_end_time"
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
                    if (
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
                    id="job-visit-end-time"
                    className={SCHEDULE_FIELD_PAIR_W}
                    placeholder={formatMessage({ id: "addRequest.endTime" })}
                    value={field.value}
                    change={(val) => {
                      field.onChange(val ?? "");
                      if (
                        (val ?? "") !== "" &&
                        (scheduleAnytime || scheduleLater)
                      ) {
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
              <ScheduleFieldErrorSlot errors={errors} name="visit_end_time" />
            </div>
          </div>
        </div>

        {/* Repeat every */}
        <div className="w-full">
          <Controller
            name="visit_repeat_type"
            control={control}
            rules={{
              validate: (value) => {
                if (getValues("visit_job_type") !== "2") return true;
                const v = String(value ?? "").trim();
                if (v === "") {
                  return formatMessage({
                    id: "jobs.form.validation.repeatRequired",
                  });
                }
                if (
                  recurringRepeatOptions.includes(v as JobRepeatTypeKey)
                ) {
                  if (
                    v === "custom" &&
                    !hasConfiguredCustomSchedule(getValues("visit_custom_schedule"))
                  ) {
                    return formatMessage({
                      id: "jobs.form.customSchedule.validation.required",
                    });
                  }
                  return true;
                }
                return formatMessage({
                  id: "jobs.form.validation.repeatRequired",
                });
              },
            }}
            render={({ field }) => (
              <SyncfusionSelect
                id="job-visit-repeat-type"
                label={formatMessage({ id: "jobs.form.repeatEvery" })}
                placeholder={formatMessage({
                  id: "jobs.visits.selectDuration",
                })}
                value={field.value}
                open={() => {
                  if (field.value !== "custom") return;
                  window.setTimeout(() => {
                    const popup = document.getElementById(
                      "job-visit-repeat-type_popup",
                    );
                    const customItem = popup?.querySelector<HTMLElement>(
                      '.e-list-item[data-value="custom"]',
                    );
                    if (!customItem) return;
                    const reopenCustomModal = (event: Event) => {
                      event.preventDefault();
                      previousRepeatBeforeCustomRef.current =
                        field.value === "custom" ? "daily" : (field.value ?? "");
                      field.onChange("custom");
                      setIsCustomScheduleModalOpen(true);
                    };
                    customItem.addEventListener("mousedown", reopenCustomModal, {
                      once: true,
                    });
                    customItem.addEventListener("click", reopenCustomModal, {
                      once: true,
                    });
                  }, 0);
                }}
                select={(e: {
                  itemData?: { value?: string; [key: string]: unknown };
                }) => {
                  const selectedValue = String(
                    (e?.itemData?.value ??
                      (e?.itemData as { value?: string } | undefined)?.value ??
                      "") as string,
                  ).trim();
                  if (selectedValue !== "custom") return;
                  previousRepeatBeforeCustomRef.current =
                    field.value === "custom" ? "daily" : (field.value ?? "");
                  field.onChange("custom");
                  setIsCustomScheduleModalOpen(true);
                }}
                change={(e: { value?: string }) => {
                  const v = (e as { value?: string })?.value;
                  if (v === "custom") {
                    previousRepeatBeforeCustomRef.current =
                      field.value === "custom" ? "daily" : (field.value ?? "");
                    field.onChange("custom");
                    setIsCustomScheduleModalOpen(true);
                    return;
                  }
                  field.onChange(v ?? "");
                }}
                dataSource={repeatTypeDataSource}
                fields={{ value: "value", text: "text", disabled: "disabled" }}
                error={!!errors.visit_repeat_type}
              />
            )}
          />
          <ErrorMessage
            errors={errors}
            name="visit_repeat_type"
            render={({ message }) => (
              <FieldErrorMessage message={message} className="mt-1" />
            )}
          />
          {customScheduleDescription !== "" && (
            <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
              {customScheduleDescription}
            </p>
          )}
        </div>

        <CustomRepeatScheduleModal
          isOpen={isCustomScheduleModalOpen}
          value={normalizeCustomSchedule(customSchedule)}
          onClose={() => {
            setIsCustomScheduleModalOpen(false);
            if (
              repeatType === "custom" &&
              !hasSavedCustomScheduleRef.current &&
              previousRepeatBeforeCustomRef.current !== ""
            ) {
              setValue("visit_repeat_type", previousRepeatBeforeCustomRef.current, {
                shouldDirty: true,
              });
            }
          }}
          onSave={(nextCustomSchedule) => {
            setValue(
              "visit_custom_schedule",
              normalizeCustomSchedule(nextCustomSchedule),
              {
                shouldDirty: true,
              },
            );
            setValue("visit_repeat_type", "custom", { shouldDirty: true });
            setIsCustomScheduleModalOpen(false);
          }}
        />

        {/* End conditions — always visible; sub-fields when repeat is set and an option is chosen */}
        <div className="flex min-w-0 flex-col gap-4">
          <Controller
            name="visit_end_condition"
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
                  id="job-visit-end-condition-after"
                  name="visit_end_condition"
                  value="after"
                  label={formatMessage({ id: "jobs.form.endsAfter" })}
                  checked={field.value === "after"}
                  disabled={endConditionDisabled}
                  enableRtl={isRtl}
                  change={() => {
                    if (endConditionDisabled) return;
                    field.onChange("after");
                    setValue("visit_end_date", "", { shouldDirty: true });
                    if (String(getValues("visit_end_after") ?? "").trim() === "") {
                      setValue("visit_end_after", "1", { shouldDirty: true });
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
                        name="visit_end_after"
                        control={control}
                        rules={{
                          validate: (value) => {
                            if (!endInputsApply) return true;
                            if (getValues("visit_end_condition") !== "after") {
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
                            id="job-visit-end-after"
                            type="number"
                            min={1}
                            max={999}
                            value={f2.value ?? ""}
                            change={(e: { value?: string }) =>
                              f2.onChange(
                                (e as { value?: string })?.value ?? "",
                              )
                            }
                            error={!!errors.visit_end_after}
                          />
                        )}
                      />
                      <ErrorMessage
                        errors={errors}
                        name="visit_end_after"
                        render={({ message }) => (
                          <FieldErrorMessage
                            message={message}
                            className="mt-1"
                          />
                        )}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <Controller
                        name="visit_end_after_unit"
                        control={control}
                        rules={{
                          validate: (value) => {
                            if (!endInputsApply) return true;
                            if (getValues("visit_end_condition") !== "after") {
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
                            id="job-visit-end-after-unit"
                            htmlAttributes={{
                              "aria-label": formatMessage({
                                id: "jobs.form.timeScale",
                              }),
                            }}
                            placeholder={formatMessage({
                              id: "jobs.form.timeScale",
                            })}
                            value={f2.value}
                            change={(e: { value?: string }) => {
                              const u = (e as { value?: string })?.value;
                              f2.onChange(
                                u != null && String(u).trim() !== ""
                                  ? String(u)
                                  : "",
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
                          <FieldErrorMessage
                            message={message}
                            className="mt-1"
                          />
                        )}
                      />
                    </div>
                  </div>
                )}

                <SyncfusionFieldRadio
                  id="job-visit-end-condition-at"
                  name="visit_end_condition"
                  value="at"
                  label={formatMessage({ id: "jobs.form.endsAt" })}
                  checked={field.value === "at"}
                  disabled={endConditionDisabled}
                  enableRtl={isRtl}
                  change={() => {
                    if (endConditionDisabled) return;
                    field.onChange("at");
                    setValue("visit_end_after", "1", { shouldDirty: true });
                    if (String(getValues("visit_end_date") ?? "").trim() === "") {
                      setValue("visit_end_date", getLocalTodayYmd(), {
                        shouldDirty: true,
                      });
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
                      htmlFor="job-visit-recurrence-end-date"
                      className="mb-1 block text-sm text-[#374151]"
                    >
                      {formatMessage({ id: "addRequest.endDate" })}
                    </label>
                    <Controller
                      name="visit_end_date"
                      control={control}
                      rules={{
                        validate: (value) => {
                          if (!endInputsApply) return true;
                          if (getValues("visit_end_condition") !== "at") {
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
                          id="job-visit-recurrence-end-date"
                          className={`${SCHEDULE_FIELD_PAIR_W} min-w-0`}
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

        {/* Visit instructions */}
        <div>
          <label
            htmlFor="job-visit-instructions"
            className="mb-1 block text-sm text-[#374151]"
          >
            {formatMessage({ id: "jobs.form.visitInstructions" })}
          </label>
          <Controller
            name="visit_instructions"
            control={control}
            rules={{
              maxLength: {
                value: 500,
                message: formatMessage({
                  id: "jobs.form.validation.instructionsMax",
                }),
              },
            }}
            render={({ field }) => (
              <textarea
                id="job-visit-instructions"
                {...field}
                value={field.value ?? ""}
                onChange={(e) => field.onChange(e.target.value)}
                rows={4}
                maxLength={500}
                aria-invalid={!!errors.visit_instructions}
                className={`min-h-[114px] w-full resize-y rounded-lg border bg-[#F9FAFB] px-3 py-3 text-sm text-[var(--color-text-primary)] shadow-[0_1px_2px_0_rgba(0,0,0,0.05)] outline-none focus:ring-0 ${
                  errors.visit_instructions
                    ? "border-red-400 focus:border-red-500"
                    : "border-[#D1D5DB] focus:border-[#060606] focus:bg-[#F9FAFB]"
                }`}
              />
            )}
          />
          <ErrorMessage
            errors={errors}
            name="visit_instructions"
            render={({ message }) => (
              <FieldErrorMessage message={message} className="mt-1" />
            )}
          />
        </div>

        {/* Assign to */}
        <div className="flex flex-col gap-1" ref={teamRef}>
          <h3 className="text-lg font-medium leading-7 text-[var(--color-text-primary)]">
            {formatMessage({ id: "addRequest.team" })}
          </h3>
          <label
            htmlFor="job-visit-assign-input"
            className="block text-sm font-medium text-label"
          >
            {formatMessage({ id: "addRequest.assignTo" })}
          </label>
          <div
            role="combobox"
            aria-expanded={teamOpen}
            className={`flex min-h-[38px] min-w-0 flex-wrap items-center gap-2 rounded border bg-[#F3F4F6] px-3 py-0 shadow-[0_1px_2px_0_rgba(0,0,0,0.05)] ${
              errors.visit_user_ids
                ? "border-red-400"
                : "border-[#D1D5DB] focus-within:border-[#060606]"
            }`}
            onClick={() => {
              setTeamOpen(true);
              teamInputRef.current?.focus();
            }}
            onKeyDown={() => {
              setTeamOpen(true);
            }}
          >
            {selectedMembers.map((m) => (
              <span
                key={m.id}
                className="inline-flex h-[38px] min-h-[38px] items-center gap-1.5 rounded border border-[#E5E7EB] bg-white pl-2.5 pr-1 text-base text-label shadow-sm"
              >
                {m.name}
                <button
                  type="button"
                  className="flex h-5 w-5 shrink-0 items-center justify-center rounded text-[var(--color-text-secondary)] hover:bg-[#E5E7EB]"
                  onClick={(e) => {
                    e.stopPropagation();
                    setValue(
                      "visit_user_ids",
                      userIds.filter((id) => id !== m.id),
                      { shouldDirty: true },
                    );
                  }}
                >
                  <HiXMark className="h-3.5 w-3.5" />
                </button>
              </span>
            ))}
            <input
              id="job-visit-assign-input"
              ref={teamInputRef}
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              onFocus={() => {
                setTeamOpen(true);
              }}
              placeholder={
                selectedMembers.length === 0
                  ? formatMessage({ id: "addRequest.assignToPlaceholder" })
                  : ""
              }
              className="min-w-[120px] flex-1 border-0 bg-transparent py-0.5 text-sm outline-none"
            />
          </div>
          {teamOpen && (
            <div className="z-10 max-h-[240px] min-w-[200px] overflow-auto rounded-lg border border-[#E5E7EB] bg-white py-1 shadow-lg">
              {userIds.length > 0 && (
                <button
                  type="button"
                  className="flex w-full items-center gap-2 px-4 py-2 text-start text-sm text-[var(--color-text-secondary)] hover:bg-[#F3F4F6]"
                  onClick={() => {
                    setValue("visit_user_ids", [], { shouldDirty: true });
                    setSearchText("");
                    setTeamOpen(false);
                  }}
                >
                  {formatMessage({ id: "addRequest.clearSelection" })}
                </button>
              )}
              {filteredMembers.length === 0 ? (
                <div className="px-4 py-3 text-sm text-[var(--color-text-secondary)]">
                  {formatMessage({ id: "settings.noResults" })}
                </div>
              ) : (
                filteredMembers.map((m) => {
                  const isSelected = userIds.includes(m.id);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      className="flex w-full items-center gap-2 px-4 py-2 text-start text-sm hover:bg-[#F3F4F6]"
                      onClick={() => {
                        const next = isSelected
                          ? userIds.filter((id) => id !== m.id)
                          : [...userIds, m.id];
                        setValue("visit_user_ids", next, { shouldDirty: true });
                      }}
                    >
                      {isSelected ? (
                        <HiCheck className="h-4 w-4 shrink-0" />
                      ) : (
                        <span className="h-4 w-4 shrink-0" aria-hidden />
                      )}
                      {m.name}
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>

        {showEmailReminder && (
          <div className="flex flex-col gap-3">
            <Controller
              name="visit_is_send_email_for_users"
              control={control}
              render={({ field }) => (
                <SyncfusionCheckbox
                  id="job-visit-email-team"
                  checked={field.value}
                  change={(checked) => field.onChange(checked)}
                  label={formatMessage({
                    id: "addRequest.emailTeamWhenAssigned",
                  })}
                />
              )}
            />
            <Controller
              name="visit_team_reminder"
              control={control}
              render={({ field }) => (
                <SyncfusionSelect
                  id="job-visit-team-reminder"
                  label={formatMessage({ id: "addRequest.teamReminder" })}
                  placeholder={formatMessage({
                    id: "addRequest.teamReminder.none",
                  })}
                  value={field.value}
                  change={(e: { value?: string | number }) =>
                    field.onChange(
                      (e as { value?: string | number })?.value ?? "none",
                    )
                  }
                  dataSource={TEAM_REMINDER_OPTIONS.map((opt) => ({
                    value: opt.value,
                    text: formatMessage({ id: opt.textKey }),
                  }))}
                  fields={{ value: "value", text: "text" }}
                />
              )}
            />
          </div>
        )}
      </div>
    </div>
  );
}
