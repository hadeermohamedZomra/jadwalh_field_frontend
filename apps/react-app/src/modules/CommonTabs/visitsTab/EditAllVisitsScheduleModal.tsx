import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useIntl } from "react-intl";
import { Controller, useForm, type FieldErrors } from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";
import { HiXMark, HiCheck } from "react-icons/hi2";
import {
  SyncfusionCheckbox,
  SyncfusionInput,
  SyncfusionSelect,
  FieldErrorMessage,
  Modal,
} from "@jadwalh-field/ui";
import { toast } from "react-toastify";
import {
  type AddJobFormData,
  JOB_FORM_DEFAULT_VALUES,
  visitEndAfterUnitToApi,
} from "@/modules/jobs/components/addJob/constants";
import {
  mapJobDetailApiToEditFormState,
  mapJobTeamReminderToApi,
  useUpdateJobVisits,
  type JobDetailApiResponse,
} from "@/services/jobs-service";
import { TEAM_REMINDER_OPTIONS } from "@/modules/requests/components/addRequest/constants";
import { getBackendErrorMessage } from "@/utils/form-errors";
import { useAppSelector } from "@/store/hooks";
import {
  JOB_REPEAT_TYPE_API,
  type JobRepeatTypeKey,
} from "@/modules/jobs/components/addJob/jobScheduleHelpers";
import {
  hasConfiguredCustomSchedule,
  normalizeCustomSchedule,
  serializeCustomSchedule,
} from "@/modules/jobs/components/addJob/customScheduleHelpers";
import { CustomRepeatScheduleModal } from "@/modules/jobs/components/addJob/CustomRepeatScheduleModal";
import { getLocalTodayYmd } from "@/modules/jobs/components/addJob/schedule/date";
import { useScheduleOptions } from "@/modules/jobs/components/addJob/schedule/useScheduleOptions";
import { useCustomScheduleDescription } from "@/modules/jobs/components/addJob/schedule/useCustomScheduleDescription";
import { useScheduleFieldEffects } from "@/modules/jobs/components/addJob/schedule/useScheduleFieldEffects";
import { RepeatTypeSelect } from "@/modules/jobs/components/addJob/schedule/RepeatTypeSelect";
import { DateTimeScheduleFields } from "@/modules/jobs/components/addJob/schedule/DateTimeScheduleFields";
import { RecurrenceEndFields } from "@/modules/jobs/components/addJob/schedule/RecurrenceEndFields";

const PAIR_W = "w-full max-w-full";
type EditAllVisitsFormData = AddJobFormData & {
  visit_title: string;
};

type ScheduleSnapshot = {
  visit_start_date: string;
  visit_is_schedule_later: boolean;
  visit_start_time: string;
  visit_end_time: string;
  visit_is_any_time: boolean;
  visit_repeat_type: string;
  visit_end_condition: string;
  visit_end_after: string;
  visit_end_after_unit: string;
  visit_end_date: string;
  visit_custom_schedule: string;
};

function toStr(v: unknown): string {
  return v == null ? "" : String(v).trim();
}

function extractVisitTitle(
  raw: JobDetailApiResponse | undefined,
): EditAllVisitsFormData["visit_title"] {
  if (!raw || typeof raw !== "object") return "";
  const rec = raw as unknown as Record<string, unknown>;
  const visitRecord = ["visit", "first_visit", "default_visit"]
    .map((key) => rec[key])
    .find((v) => v && typeof v === "object" && !Array.isArray(v)) as
    | Record<string, unknown>
    | undefined;
  if (!visitRecord) return "";
  return toStr(visitRecord.title ?? visitRecord.name ?? visitRecord.subject);
}

function createScheduleSnapshot(
  formData: Pick<
    EditAllVisitsFormData,
    | "visit_start_date"
    | "visit_is_schedule_later"
    | "visit_start_time"
    | "visit_end_time"
    | "visit_is_any_time"
    | "visit_repeat_type"
    | "visit_end_condition"
    | "visit_end_after"
    | "visit_end_after_unit"
    | "visit_end_date"
    | "visit_custom_schedule"
  >,
): ScheduleSnapshot {
  const isScheduleLater = !!formData.visit_is_schedule_later;
  const isAnyTime = !!formData.visit_is_any_time;
  const repeatType = toStr(formData.visit_repeat_type);
  const rawEndCondition = toStr(formData.visit_end_condition);
  const endCondition =
    isScheduleLater ||
    repeatType === "" ||
    repeatType === "does_not_repeat"
      ? ""
      : rawEndCondition;

  const endAfter = endCondition === "after" ? toStr(formData.visit_end_after) : "";
  const endAfterUnit =
    endCondition === "after" ? toStr(formData.visit_end_after_unit) : "";
  const endDate = endCondition === "at" ? toStr(formData.visit_end_date) : "";
  const customSchedule = serializeCustomSchedule(formData.visit_custom_schedule);
  const startTime =
    isScheduleLater || isAnyTime ? "" : toStr(formData.visit_start_time);
  const endTime =
    isScheduleLater || isAnyTime ? "" : toStr(formData.visit_end_time);

  return {
    visit_start_date: toStr(formData.visit_start_date),
    visit_is_schedule_later: isScheduleLater,
    visit_start_time: startTime,
    visit_end_time: endTime,
    visit_is_any_time: isAnyTime,
    visit_repeat_type: repeatType,
    visit_end_condition: endCondition,
    visit_end_after: endAfter,
    visit_end_after_unit: endAfterUnit,
    visit_end_date: endDate,
    visit_custom_schedule: customSchedule,
  };
}

function normalizeDisabledScheduleFields(
  formData: EditAllVisitsFormData,
): EditAllVisitsFormData {
  const normalized: EditAllVisitsFormData = {
    ...formData,
  };

  if (normalized.visit_is_schedule_later) {
    normalized.visit_start_date = "";
    normalized.visit_start_time = "";
    normalized.visit_end_time = "";
    return normalized;
  }

  if (normalized.visit_is_any_time) {
    normalized.visit_start_time = "";
    normalized.visit_end_time = "";
  }

  return normalized;
}

function areScheduleSnapshotsEqual(a: ScheduleSnapshot, b: ScheduleSnapshot) {
  return (
    a.visit_start_date === b.visit_start_date &&
    a.visit_is_schedule_later === b.visit_is_schedule_later &&
    a.visit_start_time === b.visit_start_time &&
    a.visit_end_time === b.visit_end_time &&
    a.visit_is_any_time === b.visit_is_any_time &&
    a.visit_repeat_type === b.visit_repeat_type &&
    a.visit_end_condition === b.visit_end_condition &&
    a.visit_end_after === b.visit_end_after &&
    a.visit_end_after_unit === b.visit_end_after_unit &&
    a.visit_end_date === b.visit_end_date &&
    a.visit_custom_schedule === b.visit_custom_schedule
  );
}

export interface EditAllVisitsScheduleModalProps {
  isOpen: boolean;
  onClose: () => void;
  jobId: string;
  jobDetailRaw: JobDetailApiResponse | undefined;
  teamMembers: { id: string; name: string }[];
}

/**
 * Reuses the job form schedule field rules (see `JobScheduleSection`) with job type
 * tabs hidden. `visit_job_type` is driven by current job data.
 */
export function EditAllVisitsScheduleModal({
  isOpen,
  onClose,
  jobId,
  jobDetailRaw,
  teamMembers,
}: EditAllVisitsScheduleModalProps) {
  const { formatMessage, locale } = useIntl();
  const isRtl = locale === "ar";
  const locTag = isRtl ? "ar-SA" : "en-US";

  const {
    control,
    handleSubmit,
    reset,
    setValue,
    getValues,
    clearErrors,
    trigger,
    watch,
    formState: { errors },
  } = useForm<EditAllVisitsFormData>({
    defaultValues: {
      ...JOB_FORM_DEFAULT_VALUES,
      visit_title: "",
    },
    shouldUnregister: false,
  });

  const scheduleLater = watch("visit_is_schedule_later");
  const scheduleAnytime = watch("visit_is_any_time");
  const userIds = watch("visit_user_ids") ?? [];
  const visitJobType = watch("visit_job_type");
  const repeatType = watch("visit_repeat_type");
  const startDate = watch("visit_start_date");
  const startTime = watch("visit_start_time");
  const endTime = watch("visit_end_time");
  const endCondition = watch("visit_end_condition");
  const endAfter = watch("visit_end_after");
  const endAfterUnit = watch("visit_end_after_unit");
  const endDate = watch("visit_end_date");
  const customSchedule = watch("visit_custom_schedule");
  const isRecurring = visitJobType === "2";
  const endConditionDisabled =
    !!scheduleLater ||
    repeatType === "does_not_repeat" ||
    repeatType === "";
  const endInputsApply =
    !endConditionDisabled && (endCondition === "after" || endCondition === "at");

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

  const [scheduleFormSubmitted, setScheduleFormSubmitted] = useState(false);
  const [rescheduleAcknowledged, setRescheduleAcknowledged] = useState(false);
  const [isCustomScheduleModalOpen, setIsCustomScheduleModalOpen] =
    useState(false);
  const [repeatSelectRenderKey, setRepeatSelectRenderKey] = useState(0);
  const previousRepeatBeforeCustomRef = useRef<JobRepeatTypeKey | "">("");
  const customScheduleSavedCloseRef = useRef(false);
  const hasSavedCustomScheduleRef = useRef(
    hasConfiguredCustomSchedule(customSchedule),
  );
  const initialScheduleSnapshotRef = useRef<ScheduleSnapshot | null>(null);
  const hadScheduleDiffRef = useRef(false);
  const lastResetKeyRef = useRef<string | null>(null);

  useEffect(() => {
    hasSavedCustomScheduleRef.current = hasConfiguredCustomSchedule(customSchedule);
  }, [customSchedule]);

  const updateVisits = useUpdateJobVisits(jobId, () => {
    toast.success(
      formatMessage({ id: "jobs.visits.editAllVisitsSuccess" }),
    );
    onClose();
  });

  const defaultForm = useMemo(() => {
    if (!jobDetailRaw) {
      return normalizeDisabledScheduleFields({
        ...JOB_FORM_DEFAULT_VALUES,
        visit_title: "",
      } as EditAllVisitsFormData);
    }
    return normalizeDisabledScheduleFields({
      ...mapJobDetailApiToEditFormState(jobDetailRaw).form,
      visit_title: extractVisitTitle(jobDetailRaw),
    } as EditAllVisitsFormData);
  }, [jobDetailRaw]);

  const resetKey = jobDetailRaw
    ? `job-${(jobDetailRaw as { id?: unknown }).id ?? jobId}-visit`
    : `empty-${jobId}`;

  useEffect(() => {
    if (!isOpen) {
      lastResetKeyRef.current = null;
      return;
    }
    if (lastResetKeyRef.current === resetKey) return;
    lastResetKeyRef.current = resetKey;
    setScheduleFormSubmitted(false);
    setRescheduleAcknowledged(false);
    hadScheduleDiffRef.current = false;
    reset(defaultForm);
    initialScheduleSnapshotRef.current = createScheduleSnapshot(defaultForm);
  }, [isOpen, resetKey, defaultForm, reset]);

  const revalidate = useCallback(
    (name: Parameters<typeof trigger>[0]) => {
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

  useEffect(() => {
    if (visitJobType !== "2" || !scheduleLater) return;
    setScheduleLaterChecked(false);
  }, [visitJobType, scheduleLater, setScheduleLaterChecked]);

  const {
    repeatTypeDataSource,
    recurringRepeatOptions,
    endUnitDataSource,
    fallbackEndUnitValues,
  } = useScheduleOptions({
    excludeDoesNotRepeat: isRecurring,
    startDate: String(startDate ?? ""),
    isRtl,
    locTag,
    formatMessage,
    visitEndAfterUnitEnum,
  });

  useScheduleFieldEffects({
    endConditionDisabled,
    getValues: (name) => getValues(name as keyof EditAllVisitsFormData),
    setValue: (name, value, options) =>
      setValue(name as keyof EditAllVisitsFormData, value as never, options),
    clearErrors: (name) => clearErrors(name as never),
    endUnitDataSource,
    visitEndAfterUnitEnum,
    fallbackEndUnitValues,
  });

  useEffect(() => {
    if (visitJobType !== "2") return;
    if (repeatType !== "does_not_repeat") return;
    setValue("visit_repeat_type", "daily", { shouldDirty: true });
  }, [visitJobType, repeatType, setValue]);

  const customScheduleDescription = useCustomScheduleDescription({
    repeatType: String(repeatType ?? ""),
    customSchedule,
    dayOfWeekEnums:
      (enums?.day_of_week_enums as Array<{ label: string; value: string }> | undefined) ??
      [],
    locale,
    formatMessage,
    labelMode: "compact",
  });

  const currentScheduleSnapshot = useMemo(
    () =>
      createScheduleSnapshot({
        visit_start_date: startDate ?? "",
        visit_is_schedule_later: !!scheduleLater,
        visit_start_time: startTime ?? "",
        visit_end_time: endTime ?? "",
        visit_is_any_time: !!scheduleAnytime,
        visit_repeat_type: repeatType ?? "",
        visit_end_condition: endCondition ?? "",
        visit_end_after: endAfter ?? "",
        visit_end_after_unit: endAfterUnit ?? "",
        visit_end_date: endDate ?? "",
        visit_custom_schedule: normalizeCustomSchedule(customSchedule),
      }),
    [
      customSchedule,
      endAfter,
      endAfterUnit,
      endCondition,
      endDate,
      endTime,
      repeatType,
      scheduleAnytime,
      scheduleLater,
      startDate,
      startTime,
    ],
  );

  const hasScheduleChanges = useMemo(() => {
    const initial = initialScheduleSnapshotRef.current;
    if (!initial) return false;
    return !areScheduleSnapshotsEqual(initial, currentScheduleSnapshot);
  }, [currentScheduleSnapshot]);

  useEffect(() => {
    if (!hasScheduleChanges) {
      setRescheduleAcknowledged(false);
      hadScheduleDiffRef.current = false;
      return;
    }
    if (!hadScheduleDiffRef.current) {
      setRescheduleAcknowledged(false);
    }
    hadScheduleDiffRef.current = true;
  }, [hasScheduleChanges]);

  useEffect(() => {
    if (!endInputsApply || endCondition !== "after") return;
    if (String(getValues("visit_end_after") ?? "").trim() === "") {
      setValue("visit_end_after", "1", { shouldDirty: true });
      clearErrors("visit_end_after");
    }
    if (String(getValues("visit_end_after_unit") ?? "").trim() === "") {
      const firstUnit = endUnitDataSource[0]?.value;
      if (firstUnit != null && String(firstUnit).trim() !== "") {
        setValue("visit_end_after_unit", String(firstUnit).trim(), {
          shouldDirty: true,
        });
        clearErrors("visit_end_after_unit");
      }
    }
  }, [
    clearErrors,
    endCondition,
    endInputsApply,
    endUnitDataSource,
    getValues,
    setValue,
  ]);

  const submitBlockedByAcknowledge =
    hasScheduleChanges && !rescheduleAcknowledged;

  const trySubmit = useCallback(() => {
    if (submitBlockedByAcknowledge) return;
    setScheduleFormSubmitted(true);
    void handleSubmit((data: EditAllVisitsFormData) => {
      const showEnd =
        data.visit_repeat_type !== "does_not_repeat" &&
        data.visit_end_condition === "at";
      const user_ids = (data.visit_user_ids ?? []).map((id) => Number(id));
      const body: Record<string, unknown> = {
        title: (data.visit_title ?? "").trim(),
        start_date: (data.visit_start_date ?? "").trim(),
        start_time: (data.visit_start_time ?? "").trim(),
        end_time: (data.visit_end_time ?? "").trim(),
        instructions: (data.visit_instructions ?? "").trim(),
        is_schedule_later: data.visit_is_schedule_later,
        is_any_time: data.visit_is_any_time,
        job_type: Number.parseInt(String(data.visit_job_type ?? "1"), 10) || 1,
        repeat_type:
          Number.parseInt(
            String(
              JOB_REPEAT_TYPE_API[data.visit_repeat_type] ??
                JOB_REPEAT_TYPE_API.does_not_repeat,
            ),
            10,
          ) || 1,
        is_send_email_for_users: data.visit_is_send_email_for_users,
        reminder: mapJobTeamReminderToApi(data.visit_team_reminder ?? "none"),
        user_ids,
      };
      if (data.visit_repeat_type !== "does_not_repeat") {
        if (data.visit_repeat_type === "custom") {
          body.custom_schedule = normalizeCustomSchedule(data.visit_custom_schedule);
        }
        if (data.visit_end_condition === "after") {
          body.end_after = (data.visit_end_after ?? "").trim();
          body.end_after_unit = visitEndAfterUnitToApi(
            data.visit_end_after_unit,
          );
        }
      }
      if (showEnd) {
        body.end_date = (data.visit_end_date ?? "").trim();
      }
      updateVisits.mutate(body, {
        onError: (err) => {
          const msg = getBackendErrorMessage(err);
          if (msg) toast.error(msg);
          else
            toast.error(
              formatMessage({ id: "jobs.visits.editAllVisitsError" }),
            );
        },
      });
    })();
  }, [formatMessage, handleSubmit, submitBlockedByAcknowledge, updateVisits]);

  const showEmailReminder =
    userIds.length > 0 ||
    !!errors.visit_is_send_email_for_users ||
    !!errors.visit_team_reminder;

  if (!isOpen) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={formatMessage({ id: "jobs.visits.editAllVisitsTitle" })}
      maxWidth="564px"
      closeOnBackdropClick={false}
      buttons={[
        {
          click: onClose,
          buttonModel: {
            content: formatMessage({ id: "settings.cancel" }),
            disabled: updateVisits.isPending,
          },
        },
        {
          click: trySubmit,
          buttonModel: {
            isPrimary: true,
            content: updateVisits.isPending
              ? formatMessage({ id: "loading" })
              : formatMessage({ id: "jobs.visits.updateIncompleteVisits" }),
            disabled: updateVisits.isPending || submitBlockedByAcknowledge,
          },
        },
      ]}
    >
      <div className="space-y-4">
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            trySubmit();
          }}
        >
          <div>
            <Controller
              name="visit_title"
              control={control}
              rules={{
                maxLength: {
                  value: 50,
                  message: formatMessage({
                    id: "jobs.visits.editAllVisitsTitleMax",
                  }),
                },
              }}
              render={({ field }) => (
                <SyncfusionInput
                  id="edit-all-visit-title"
                  maxLength={50}
                  label={formatMessage({ id: "jobs.visits.titlePlaceholder" })}
                  placeholder={formatMessage({
                    id: "jobs.visits.titlePlaceholder",
                  })}
                  value={field.value ?? ""}
                  change={(e: { value?: string }) =>
                    field.onChange((e?.value ?? "").slice(0, 50))
                  }
                  error={!!errors.visit_title}
                />
              )}
            />
            <ErrorMessage
              errors={errors}
              name="visit_title"
              render={({ message }) => (
                <FieldErrorMessage message={message} className="mt-1" />
              )}
            />
          </div>

          <DateTimeScheduleFields
            control={control}
            errors={errors}
            jobType={visitJobType}
            scheduleLater={!!scheduleLater}
            scheduleAnytime={!!scheduleAnytime}
            pairWidthClassName={PAIR_W}
            idPrefix="edit-all-visit"
            formatMessage={formatMessage}
            getValues={() => getValues()}
            getValueByName={(name) => getValues(name)}
            setValue={(name, value) =>
              setValue(name, value as never, { shouldDirty: true })
            }
            clearErrors={(name) => clearErrors(name as never)}
            revalidate={(names) => {
              void trigger(names as never);
            }}
            setScheduleLaterChecked={setScheduleLaterChecked}
          />

        <div className="w-full">
          <Controller
            name="visit_repeat_type"
            control={control}
            rules={{
              validate: (value) => {
                const isRecurringJob = getValues("visit_job_type") === "2";
                const v = String(value ?? "").trim();
                if (v === "") {
                  return formatMessage({
                    id: "jobs.form.validation.repeatRequired",
                  });
                }
                if (!isRecurringJob && v === "does_not_repeat") {
                  return true;
                }
                if (recurringRepeatOptions.includes(v as JobRepeatTypeKey)) {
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
                id="edit-all-visit-repeat-type"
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
          idPrefix="edit-all-visit"
          pairWidthClassName={PAIR_W}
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

        <div>
          <label
            htmlFor="edit-all-visit-instructions"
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
                id="edit-all-visit-instructions"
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

        <div className="flex flex-col gap-1">
          <h3 className="text-lg font-medium leading-7 text-[var(--color-text-primary)]">
            {formatMessage({ id: "addRequest.team" })}
          </h3>
          <label
            htmlFor="edit-all-visit-assign"
            className="block text-sm font-medium text-label"
          >
            {formatMessage({ id: "addRequest.assignTo" })}
          </label>
          <TeamPicker
            userIds={userIds}
            teamMembers={teamMembers}
            errors={errors}
            setValue={setValue}
            isRtl={isRtl}
            formatMessage={formatMessage}
          />
        </div>

        {showEmailReminder && (
          <div className="flex flex-col gap-3">
            <Controller
              name="visit_is_send_email_for_users"
              control={control}
              render={({ field }) => (
                <SyncfusionCheckbox
                  id="edit-all-visit-email-team"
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
                  id="edit-all-visit-team-reminder"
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

        {hasScheduleChanges && (
          <div className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-4">
            <SyncfusionCheckbox
              id="edit-all-visit-reschedule-ack"
              className="edit-all-visit-reschedule-checkbox"
              checked={rescheduleAcknowledged}
              change={(checked) => setRescheduleAcknowledged(checked)}
              label={formatMessage({
                id: "jobs.visits.rescheduleAcknowledgeMessage",
              })}
            />
          </div>
        )}
        </form>
      </div>
    </Modal>
  );
}

function TeamPicker({
  userIds,
  teamMembers,
  errors,
  setValue,
  isRtl,
  formatMessage,
}: {
  userIds: string[];
  teamMembers: { id: string; name: string }[];
  errors: FieldErrors<AddJobFormData>;
  setValue: (
    name: "visit_user_ids",
    value: string[],
    options?: { shouldDirty?: boolean },
  ) => void;
  isRtl: boolean;
  formatMessage: (desc: { id: string }) => string;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [searchText, setSearchText] = useState("");

  const focusPicker = useCallback(() => {
    setOpen(true);
    requestAnimationFrame(() => {
      wrapRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
      inputRef.current?.focus({ preventScroll: true });
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDoc, true);
    return () => document.removeEventListener("mousedown", onDoc, true);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    requestAnimationFrame(() => {
      wrapRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    });
  }, [open]);

  const selected = userIds
    .map((id) => teamMembers.find((m) => m.id === id))
    .filter(Boolean) as { id: string; name: string }[];

  const filtered = searchText.trim()
    ? teamMembers.filter((m) =>
        m.name.toLowerCase().includes(searchText.trim().toLowerCase()),
      )
    : teamMembers;

  return (
    <div className="flex flex-col gap-1" ref={wrapRef} dir={isRtl ? "rtl" : "ltr"}>
      <ErrorMessage
        errors={errors}
        name="visit_user_ids"
        render={({ message }) => (
          <FieldErrorMessage message={message} className="mb-0" />
        )}
      />
      <div
        role="combobox"
        aria-expanded={open}
        className={`flex min-h-[38px] min-w-0 flex-wrap items-center gap-2 rounded border bg-[#F3F4F6] px-3 py-0 shadow-[0_1px_2px_0_rgba(0,0,0,0.05)] ${
          errors.visit_user_ids
            ? "border-red-400"
            : "border-[#D1D5DB] focus-within:border-[#060606]"
        }`}
        onClick={focusPicker}
        onKeyDown={focusPicker}
      >
        {selected.map((m) => (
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
          id="edit-all-visit-assign"
          ref={inputRef}
          type="text"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          onFocus={focusPicker}
          placeholder={
            selected.length === 0
              ? formatMessage({ id: "addRequest.assignToPlaceholder" })
              : ""
          }
          className="min-w-[120px] flex-1 border-0 bg-transparent py-0.5 text-sm outline-none"
        />
      </div>
      {open && (
        <div className="z-20 max-h-[240px] min-w-[200px] overflow-auto rounded-lg border border-[#E5E7EB] bg-white py-1 shadow-lg [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          {userIds.length > 0 && (
            <button
              type="button"
              className="flex w-full items-center gap-2 px-4 py-2 text-start text-sm text-[var(--color-text-secondary)] hover:bg-[#F3F4F6]"
              onClick={() => {
                setValue("visit_user_ids", [], { shouldDirty: true });
                setSearchText("");
                setOpen(false);
              }}
            >
              {formatMessage({ id: "addRequest.clearSelection" })}
            </button>
          )}
          {filtered.length === 0 ? (
            <div className="px-4 py-3 text-sm text-[var(--color-text-secondary)]">
              {formatMessage({ id: "settings.noResults" })}
            </div>
          ) : (
            filtered.map((m) => {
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
  );
}
