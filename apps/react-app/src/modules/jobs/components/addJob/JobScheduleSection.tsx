import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useIntl } from "react-intl";
import { Controller } from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";
import { HiXMark, HiCheck } from "react-icons/hi2";
import {
  SyncfusionCheckbox,
  SyncfusionSelect,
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
import { useAppSelector } from "@/store/hooks";
import {
  hasConfiguredCustomSchedule,
  normalizeCustomSchedule,
} from "./customScheduleHelpers";
import type { JobRepeatTypeKey } from "./jobScheduleHelpers";
import { CustomRepeatScheduleModal } from "./CustomRepeatScheduleModal";
import { getProfileData } from "@/store/profile.slice";
import { useSelector } from "react-redux";
import { calculateVisitSchedule, VISIT_REPEAT_TYPE_API } from "@/lib/visit-scheduler";
import { getLocalTodayYmd } from "./schedule/date";
import { useScheduleOptions } from "./schedule/useScheduleOptions";
import { useCustomScheduleDescription } from "./schedule/useCustomScheduleDescription";
import { useScheduleFieldEffects } from "./schedule/useScheduleFieldEffects";
import { RepeatTypeSelect } from "./schedule/RepeatTypeSelect";
import { DateTimeScheduleFields } from "./schedule/DateTimeScheduleFields";
import { RecurrenceEndFields } from "./schedule/RecurrenceEndFields";
import { JobBillingTypeSection } from "./JobBillingTypeSection";

const SCHEDULE_FIELD_PAIR_W = "w-full max-w-full";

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
  const visitEndAfterUnitEnum = useMemo(
    () =>
      (
        (enums?.visit_end_after_unit_enum as
          | { label: string; value: string }[]
          | undefined) ?? []
      ).filter(
        (e) =>
          e &&
          typeof e === "object" &&
          e.value != null &&
          String(e.value).trim() !== "",
      ),
    [enums?.visit_end_after_unit_enum],
  );

  const revalidate = useCallback(
    (name: Parameters<UseFormTrigger<AddJobFormData>>[0]) => {
      if (!scheduleFormSubmitted) return;
      queueMicrotask(() => {
        void trigger(name);
      });
    },
    [scheduleFormSubmitted, trigger],
  );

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

  const {
    repeatTypeDataSource,
    recurringRepeatOptions,
    endUnitDataSource,
    fallbackEndUnitValues,
  } = useScheduleOptions({
    excludeDoesNotRepeat: jobType === "2",
    startDate: String(startDate ?? ""),
    isRtl,
    locTag,
    formatMessage,
    visitEndAfterUnitEnum,
  });
  const [isCustomScheduleModalOpen, setIsCustomScheduleModalOpen] =
    useState(false);
  const [repeatSelectRenderKey, setRepeatSelectRenderKey] = useState(0);
  const previousRepeatBeforeCustomRef = useRef<JobRepeatTypeKey | "">("");
  const customScheduleSavedCloseRef = useRef(false);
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

  useScheduleFieldEffects({
    endConditionDisabled,
    getValues: (name) => getValues(name as keyof AddJobFormData) as string | undefined,
    setValue: (name, value, options) =>
      setValue(name as keyof AddJobFormData, value as never, options),
    clearErrors: (name) => clearErrors(name as never),
    endUnitDataSource,
    visitEndAfterUnitEnum,
    fallbackEndUnitValues,
  });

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
    if (repeatType === "as_needed") return null;

    const effectiveRepeatType: JobRepeatTypeKey =
      repeatType === "" ? "does_not_repeat" : repeatType;
    const schedule = calculateVisitSchedule({
      start_date: startYmd,
      end_date:
        endCondition === "at" ? String(recurrenceEndDate ?? "").trim() || null : null,
      end_after: endCondition === "after" ? String(endAfter ?? "").trim() : null,
      end_after_unit:
        endCondition === "after" ? String(endAfterUnit ?? "").trim() : null,
      is_schedule_later: Boolean(scheduleLater),
      repeat_type: VISIT_REPEAT_TYPE_API[effectiveRepeatType],
      custom_schedule: normalizeCustomSchedule(customSchedule),
    });
    if (schedule.totalVisits < 1 || !schedule.firstDate) return null;

    const totalVisits = schedule.totalVisits;

    const formattedSummaryStart = new Intl.DateTimeFormat(locTag, {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(schedule.firstDate.toDate());

    const lastVisitDate = schedule.dates[schedule.dates.length - 1] ?? null;
    const formattedEnd = lastVisitDate
      ? new Intl.DateTimeFormat(locTag, {
          day: "numeric",
          month: "short",
          year: "numeric",
        }).format(lastVisitDate.toDate())
      : null;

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
            value={formattedSummaryStart}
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
          value={formattedSummaryStart}
        />
        {formattedEnd ? (
          <>
            <span className="font-normal text-[var(--color-text-secondary)]">
              |
            </span>
            <ScheduleSummaryItem
              label={formatMessage({ id: "jobs.detail.scheduleSummaryEndsLabel" })}
              value={formattedEnd}
            />
          </>
        ) : null}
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

  const customScheduleDescription = useCustomScheduleDescription({
    repeatType: String(repeatType ?? ""),
    customSchedule,
    dayOfWeekEnums:
      (enums?.day_of_week_enums as Array<{ label: string; value: string }> | undefined) ??
      [],
    locale,
    formatMessage,
    labelMode: "full",
  });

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
        <DateTimeScheduleFields
          control={control}
          errors={errors}
          jobType={jobType}
          scheduleLater={!!scheduleLater}
          scheduleAnytime={!!scheduleAnytime}
          pairWidthClassName={SCHEDULE_FIELD_PAIR_W}
          idPrefix="job-visit"
          formatMessage={formatMessage}
          getValues={() => getValues()}
          getValueByName={(name) => getValues(name) as string | undefined}
          setValue={(name, value) =>
            setValue(name, value as never, { shouldDirty: true })
          }
          clearErrors={(name) => clearErrors(name as never)}
          revalidate={(names) => {
            void trigger(names as never);
          }}
          setScheduleLaterChecked={setScheduleLaterChecked}
        />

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
              <RepeatTypeSelect
                id="job-visit-repeat-type"
                renderKey={repeatSelectRenderKey}
                label={formatMessage({ id: "jobs.form.repeatEvery" })}
                placeholder={formatMessage({ id: "jobs.visits.selectDuration" })}
                value={field.value}
                dataSource={repeatTypeDataSource}
                error={!!errors.visit_repeat_type}
                getCurrentRepeatType={() =>
                  getValues("visit_repeat_type") as JobRepeatTypeKey | ""
                }
                setRepeatType={(nextValue) => field.onChange(nextValue)}
                clearRepeatTypeError={() => clearErrors("visit_repeat_type")}
                setPreviousRepeatBeforeCustom={(previousValue) => {
                  previousRepeatBeforeCustomRef.current = previousValue;
                }}
                openCustomModal={() => setIsCustomScheduleModalOpen(true)}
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
            if (customScheduleSavedCloseRef.current) {
              customScheduleSavedCloseRef.current = false;
              return;
            }
            if (repeatType === "custom" && !hasSavedCustomScheduleRef.current) {
              setValue("visit_repeat_type", previousRepeatBeforeCustomRef.current, {
                shouldDirty: true,
              });
              clearErrors("visit_repeat_type");
              setRepeatSelectRenderKey((key) => key + 1);
            }
          }}
          onSave={(nextCustomSchedule) => {
            customScheduleSavedCloseRef.current = true;
            setValue(
              "visit_custom_schedule",
              normalizeCustomSchedule(nextCustomSchedule),
              {
                shouldDirty: true,
              },
            );
            setValue("visit_repeat_type", "custom", { shouldDirty: true });
            setIsCustomScheduleModalOpen(false);
            setRepeatSelectRenderKey((key) => key + 1);
          }}
        />

        <RecurrenceEndFields
          control={control}
          errors={errors}
          endCondition={String(endCondition ?? "")}
          endInputsApply={endInputsApply}
          endConditionDisabled={endConditionDisabled}
          isRtl={isRtl}
          idPrefix="job-visit"
          pairWidthClassName={SCHEDULE_FIELD_PAIR_W}
          formatMessage={formatMessage}
          getValueByName={(name) => {
            const value = getValues(name);
            return value == null ? "" : String(value);
          }}
          setValue={(name, value) =>
            setValue(name, value as never, { shouldDirty: true })
          }
          clearErrors={(name) => clearErrors(name as never)}
          revalidate={(names) => {
            void trigger(names as never);
          }}
          endUnitDataSource={endUnitDataSource}
        />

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

        {jobType === "2" ? (
          <div className="-mx-6 border-t border-[#E5E7EB] px-6 pt-5">
            <JobBillingTypeSection control={control} errors={errors} />
          </div>
        ) : null}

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
