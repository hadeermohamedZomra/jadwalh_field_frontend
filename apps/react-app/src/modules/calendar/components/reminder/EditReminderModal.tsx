import { useEffect, useMemo, useState, useCallback, useRef } from "react";
import { useForm, Controller } from "react-hook-form";
import { useIntl } from "react-intl";
import { useNavigate } from "react-router-dom";
import { HiCheck, HiXMark } from "react-icons/hi2";
import {
  Modal,
  SyncfusionDatePicker,
  SyncfusionTimePicker,
  SyncfusionCheckbox,
} from "@jadwalh-field/ui";
import { useGetAllTeamMembers } from "@/services/team-service";
import { useUpdateReminder, useGetReminderView, type SavedReminderUpdate } from "@/services/reminders-service";
import { formatPropertyAddressCardLine } from "@/utils/propertyAddressSelect";
import type { CalendarReminder } from "../../types";

// ─── Form shape ───────────────────────────────────────────────────────────────

interface EditReminderForm {
  details: string;
  startDate: string;
  endDate: string;
  scheduleLater: boolean;
  anytime: boolean;
  startTime: string;
  endTime: string;
  userIds: number[];
}

// ─── Props ────────────────────────────────────────────────────────────────────

interface EditReminderModalProps {
  reminderId: number | null;
  reminder: CalendarReminder | null;
  isOpen: boolean;
  onClose: () => void;
  onSaved?: (saved: SavedReminderUpdate) => void;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const DEFAULT_START_TIME = "09:00";
const DEFAULT_END_TIME = "10:00";

function clampTime(time: string | null | undefined): string {
  if (!time) return "";
  return time.slice(0, 5);
}

// ─── Component ───────────────────────────────────────────────────────────────

export function EditReminderModal({
  reminderId,
  reminder,
  isOpen,
  onClose,
  onSaved,
}: EditReminderModalProps) {
  const { formatMessage, locale } = useIntl();
  const navigate = useNavigate();
  const isRtl = locale.toLowerCase().startsWith("ar");

  const updateReminder = useUpdateReminder();
  const { data: allMembers = [] } = useGetAllTeamMembers({ enabled: isOpen });
  const { data: view } = useGetReminderView(reminderId, {
    enabled: isOpen && reminderId != null && reminderId > 0,
  });

  const [teamDropdownOpen, setTeamDropdownOpen] = useState(false);
  const [teamSearch, setTeamSearch] = useState("");
  const teamContainerRef = useRef<HTMLDivElement>(null);
  const teamSearchRef = useRef<HTMLInputElement>(null);
  const userTouchedAssigneesRef = useRef(false);

  // Close dropdown on outside click
  useEffect(() => {
    if (!teamDropdownOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (!teamContainerRef.current?.contains(e.target as Node)) {
        setTeamDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [teamDropdownOpen]);

  const {
    control,
    handleSubmit,
    watch,
    setValue,
    getValues,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<EditReminderForm>({
    defaultValues: {
      details: "",
      startDate: "",
      endDate: "",
      scheduleLater: false,
      anytime: true,
      startTime: DEFAULT_START_TIME,
      endTime: DEFAULT_END_TIME,
      userIds: [],
    },
  });

  // Prefill when reminder changes or modal opens
  useEffect(() => {
    if (!isOpen || !reminder) return;
    userTouchedAssigneesRef.current = false;
    const startDate = reminder.startDate ?? "";
    const endDate = reminder.endDate ?? startDate;
    const isScheduleLater = reminder.isScheduleLater ?? false;
    const isAnytime = isScheduleLater ? true : reminder.isAnytime;
    const startTime = clampTime(reminder.startTime) || DEFAULT_START_TIME;
    const endTime = clampTime(reminder.endTime) || DEFAULT_END_TIME;

    reset({
      details: reminder.details ?? reminder.description ?? "",
      startDate,
      endDate,
      scheduleLater: isScheduleLater,
      anytime: isAnytime,
      startTime,
      endTime,
      userIds: reminder.assigneeIds ?? [],
    });
    setTeamSearch("");
    setTeamDropdownOpen(false);
  }, [isOpen, reminder, reset]);

  // Prefer view assignees once loaded without clobbering in-progress edits
  useEffect(() => {
    if (!isOpen || userTouchedAssigneesRef.current || !view?.assignees) {
      return;
    }

    setValue(
      "userIds",
      view.assignees.map((assignee) => assignee.id),
      { shouldValidate: false },
    );
  }, [isOpen, view, setValue]);

  const scheduleLater = watch("scheduleLater");
  const anytime = watch("anytime");
  const watchedStartDate = watch("startDate");
  const watchedUserIds = watch("userIds");

  // When Schedule later is toggled on, also force anytime
  useEffect(() => {
    if (scheduleLater) {
      setValue("anytime", true, { shouldValidate: false });
    }
  }, [scheduleLater, setValue]);

  // When Anytime is unchecked, default times if blank
  useEffect(() => {
    if (!anytime) {
      const st = watch("startTime");
      const et = watch("endTime");
      if (!st) setValue("startTime", DEFAULT_START_TIME);
      if (!et) setValue("endTime", DEFAULT_END_TIME);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anytime]);

  // Keep endDate ≥ startDate when startDate changes
  useEffect(() => {
    if (!watchedStartDate) return;
    const ed = watch("endDate");
    if (!ed || ed < watchedStartDate) {
      setValue("endDate", watchedStartDate, { shouldValidate: false });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [watchedStartDate]);

  // Team member filtering
  const filteredMembers = useMemo(() => {
    const q = teamSearch.trim().toLowerCase();
    if (!q) return allMembers;
    return allMembers.filter((m) => m.name.toLowerCase().includes(q));
  }, [allMembers, teamSearch]);

  const toggleMember = useCallback(
    (id: number) => {
      userTouchedAssigneesRef.current = true;
      const current = getValues("userIds");
      setValue(
        "userIds",
        current.includes(id) ? current.filter((x) => x !== id) : [...current, id],
        { shouldValidate: false },
      );
    },
    [getValues, setValue],
  );

  const selectedMembers = useMemo(
    () => allMembers.filter((m) => watchedUserIds.includes(m.id)),
    [allMembers, watchedUserIds],
  );

  const onSubmit = handleSubmit(async (values) => {
    if (!reminderId) return;

    const payload = {
      details: values.details.trim() || null,
      start_date: values.scheduleLater ? null : values.startDate || null,
      end_date: values.scheduleLater ? null : values.endDate || null,
      start_time: values.scheduleLater || values.anytime ? null : values.startTime || null,
      end_time: values.scheduleLater || values.anytime ? null : values.endTime || null,
      is_any_time: values.scheduleLater ? true : values.anytime,
      is_schedule_later: values.scheduleLater,
      user_ids: values.userIds,
    };

    updateReminder.mutate(
      { id: reminderId, payload },
      {
        onSuccess: () => {
          onSaved?.({ reminderId, payload });
          onClose();
        },
      },
    );
  });

  const isServiceRequest = reminder?.moduleType === "service_request";
  const jobNavId = reminder?.jobId || reminder?.moduleId || 0;
  const clientNavId = reminder?.clientId || 0;
  const firstAddress = view?.client?.addresses?.[0];
  const addressText =
    (firstAddress ? formatPropertyAddressCardLine(firstAddress) : "") ||
    reminder?.location?.trim() ||
    "—";
  const moduleDisplayLabel =
    reminder?.moduleTitle ||
    reminder?.jobNumber ||
    (jobNavId > 0 ? String(jobNavId) : "—");

  const footer = (
    <div className="flex items-center justify-end gap-3">
      <button
        type="button"
        onClick={onClose}
        className="inline-flex min-h-10 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white px-4 py-2 text-sm font-medium text-[#111827] transition-colors hover:bg-[#F9FAFB]"
      >
        {formatMessage({ id: "calendar.reminder.cancel" })}
      </button>
      <button
        type="submit"
        form="edit-reminder-form"
        disabled={isSubmitting || updateReminder.isPending}
        className="inline-flex min-h-10 items-center justify-center rounded-lg border border-black bg-black px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#111827] disabled:opacity-60"
      >
        {isSubmitting || updateReminder.isPending
          ? formatMessage({ id: "loading" })
          : formatMessage({ id: "calendar.reminder.save" })}
      </button>
    </div>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={formatMessage({ id: "calendar.reminder.editTitle" })}
      maxWidth="580px"
      className="edit-reminder-modal"
      closeOnBackdropClick={false}
      closeButtonLabel={formatMessage({ id: "calendar.reminder.close" })}
      footer={footer}
    >
      <form id="edit-reminder-form" onSubmit={onSubmit} noValidate>
        <div className="space-y-5">
          {/* ── Details textarea ───────────────────────────────────────── */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="edit-reminder-details"
              className="text-sm font-medium text-foreground"
            >
              {formatMessage({ id: "calendar.reminder.detailsLabel" })}
            </label>
            <Controller
              name="details"
              control={control}
              rules={{ maxLength: { value: 500, message: formatMessage({ id: "calendar.reminder.detailsMax" }) } }}
              render={({ field }) => (
                <textarea
                  {...field}
                  id="edit-reminder-details"
                  rows={3}
                  maxLength={500}
                  placeholder={formatMessage({ id: "calendar.reminder.detailsLabel" })}
                  className="min-h-[80px] w-full resize-y rounded-lg border border-[#D1D5DB] bg-[#F9FAFB] px-3 py-2.5 text-sm text-foreground shadow-[0_1px_2px_0_rgba(0,0,0,0.05)] outline-none placeholder:text-[#9CA3AF] focus:border-[#060606] focus:ring-0"
                />
              )}
            />
            {errors.details ? (
              <p className="text-xs text-red-500">{errors.details.message}</p>
            ) : null}
          </div>

          {/* ── Read-only: Job/Request # | Client | Address ────────────── */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {/* Job / Request */}
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-[#6B7280]">
                {formatMessage({
                  id: isServiceRequest
                    ? "calendar.reminder.requestNumberLabel"
                    : "calendar.reminder.jobNumberLabel",
                })}
              </span>
              {jobNavId > 0 ? (
                <button
                  type="button"
                  onClick={() =>
                    navigate(isServiceRequest ? `/requests/${jobNavId}` : `/jobs/${jobNavId}`)
                  }
                  className="text-start text-sm font-medium text-[#4F46E5] underline underline-offset-2 hover:text-[#4338CA]"
                >
                  {moduleDisplayLabel}
                </button>
              ) : (
                <span className="text-sm text-foreground">{moduleDisplayLabel}</span>
              )}
            </div>

            {/* Client name */}
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-[#6B7280]">
                {formatMessage({ id: "calendar.reminder.clientName" })}
              </span>
              {clientNavId > 0 ? (
                <button
                  type="button"
                  onClick={() => navigate(`/clients/${clientNavId}`)}
                  className="text-start text-sm font-medium text-[#4F46E5] underline underline-offset-2 hover:text-[#4338CA]"
                >
                  {reminder?.clientName ?? "—"}
                </button>
              ) : (
                <span className="text-sm text-foreground">{reminder?.clientName ?? "—"}</span>
              )}
            </div>

            {/* Address */}
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-[#6B7280]">
                {formatMessage({ id: "calendar.reminder.address" })}
              </span>
              {addressText !== "—" && clientNavId > 0 ? (
                <button
                  type="button"
                  onClick={() => navigate(`/clients/${clientNavId}?tab=properties`)}
                  className="text-start text-sm font-medium text-[#4F46E5] underline underline-offset-2 hover:text-[#4338CA]"
                >
                  {addressText}
                </button>
              ) : (
                <span className="text-sm text-foreground">{addressText}</span>
              )}
            </div>
          </div>

          {/* ── Schedule section ───────────────────────────────────────── */}
          <div className="space-y-4">
            <p className="text-sm font-semibold text-foreground">
              {formatMessage({ id: "calendar.reminder.schedule" })}
            </p>

            {/* Schedule later — above the date inputs */}
            <Controller
              name="scheduleLater"
              control={control}
              render={({ field }) => (
                <SyncfusionCheckbox
                  id="edit-reminder-schedule-later"
                  checked={field.value}
                  change={(checked) => field.onChange(checked)}
                  label={formatMessage({ id: "calendar.reminder.scheduleLater" })}
                  enableRtl={isRtl}
                />
              )}
            />

            {/* Date row */}
            <div className="grid grid-cols-2 gap-4">
              <Controller
                name="startDate"
                control={control}
                rules={
                  !scheduleLater
                    ? { required: formatMessage({ id: "calendar.reminder.startDateRequired" }) }
                    : {}
                }
                render={({ field }) => (
                  <div>
                    <SyncfusionDatePicker
                      id="edit-reminder-start-date"
                      label={formatMessage({ id: "calendar.reminder.startDate" })}
                      value={field.value}
                      change={(val) => field.onChange(val)}
                      disabled={scheduleLater}
                      error={!!errors.startDate}
                    />
                    {errors.startDate ? (
                      <p className="mt-1 text-xs text-red-500">{errors.startDate.message}</p>
                    ) : null}
                  </div>
                )}
              />
              <Controller
                name="endDate"
                control={control}
                rules={
                  !scheduleLater
                    ? {
                        required: formatMessage({ id: "calendar.reminder.endDateRequired" }),
                        validate: (val) =>
                          !watchedStartDate ||
                          val >= watchedStartDate ||
                          formatMessage({ id: "calendar.reminder.endDateAfterStart" }),
                      }
                    : {}
                }
                render={({ field }) => (
                  <div>
                    <SyncfusionDatePicker
                      id="edit-reminder-end-date"
                      label={formatMessage({ id: "calendar.reminder.endDate" })}
                      value={field.value}
                      change={(val) => field.onChange(val)}
                      disabled={scheduleLater}
                      minDate={watchedStartDate || undefined}
                      error={!!errors.endDate}
                    />
                    {errors.endDate ? (
                      <p className="mt-1 text-xs text-red-500">{errors.endDate.message}</p>
                    ) : null}
                  </div>
                )}
              />
            </div>

            {/* Anytime — above the time inputs */}
            <Controller
              name="anytime"
              control={control}
              render={({ field }) => (
                <SyncfusionCheckbox
                  id="edit-reminder-anytime"
                  checked={field.value}
                  change={(checked) => field.onChange(checked)}
                  label={formatMessage({ id: "calendar.reminder.anytime" })}
                  disabled={scheduleLater}
                  enableRtl={isRtl}
                />
              )}
            />

            {/* Time row */}
            <div className="grid grid-cols-2 gap-4">
              <Controller
                name="startTime"
                control={control}
                rules={
                  !scheduleLater && !anytime
                    ? { required: formatMessage({ id: "calendar.reminder.startTimeRequired" }) }
                    : {}
                }
                render={({ field }) => (
                  <div>
                    <SyncfusionTimePicker
                      id="edit-reminder-start-time"
                      label={formatMessage({ id: "calendar.reminder.startTime" })}
                      value={field.value}
                      change={(val) => field.onChange(val)}
                      disabled={scheduleLater || anytime}
                      error={!!errors.startTime}
                    />
                    {errors.startTime ? (
                      <p className="mt-1 text-xs text-red-500">{errors.startTime.message}</p>
                    ) : null}
                  </div>
                )}
              />
              <Controller
                name="endTime"
                control={control}
                rules={
                  !scheduleLater && !anytime
                    ? {
                        required: formatMessage({ id: "calendar.reminder.endTimeRequired" }),
                        validate: (val) => {
                          const st = watch("startTime");
                          if (!st || !val) return true;
                          return (
                            val > st ||
                            formatMessage({ id: "calendar.reminder.endTimeAfterStart" })
                          );
                        },
                      }
                    : {}
                }
                render={({ field }) => (
                  <div>
                    <SyncfusionTimePicker
                      id="edit-reminder-end-time"
                      label={formatMessage({ id: "calendar.reminder.endTime" })}
                      value={field.value}
                      change={(val) => field.onChange(val)}
                      disabled={scheduleLater || anytime}
                      error={!!errors.endTime}
                    />
                    {errors.endTime ? (
                      <p className="mt-1 text-xs text-red-500">{errors.endTime.message}</p>
                    ) : null}
                  </div>
                )}
              />
            </div>
          </div>

          {/* ── Assign ─────────────────────────────────────────────────── */}
          <div className="space-y-1" ref={teamContainerRef}>
            <label className="block text-sm font-semibold text-foreground">
              {formatMessage({ id: "calendar.reminder.assign" })}
            </label>

            {/* Chip-combobox container — same style as TeamAssignField */}
            <div
              role="combobox"
              aria-expanded={teamDropdownOpen}
              aria-haspopup="listbox"
              onClick={() => {
                setTeamDropdownOpen(true);
                teamSearchRef.current?.focus();
              }}
              className="flex min-h-[38px] flex-wrap items-center gap-1.5 rounded border border-[#D1D5DB] bg-[#F3F4F6] px-2 py-1 cursor-text"
            >
              {selectedMembers.map((m) => (
                <span
                  key={m.id}
                  className="inline-flex h-7 items-center gap-1 rounded border border-[#E5E7EB] bg-white px-2 text-sm text-foreground shadow-sm"
                >
                  {m.name}
                  <button
                    type="button"
                    aria-label={m.name}
                    onMouseDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleMember(m.id);
                    }}
                    className="flex h-4 w-4 shrink-0 items-center justify-center rounded text-[#6B7280] hover:bg-[#E5E7EB] hover:text-foreground"
                  >
                    <HiXMark className="h-3 w-3" />
                  </button>
                </span>
              ))}
              <input
                ref={teamSearchRef}
                type="text"
                value={teamSearch}
                onChange={(e) => setTeamSearch(e.target.value)}
                onFocus={() => setTeamDropdownOpen(true)}
                placeholder={
                  selectedMembers.length === 0
                    ? formatMessage({ id: "addRequest.assignToPlaceholder" })
                    : ""
                }
                className="min-w-[80px] flex-1 border-0 bg-transparent py-0.5 text-sm text-foreground placeholder:text-[#9CA3AF] outline-none"
              />
            </div>

            {/* Dropdown */}
            {teamDropdownOpen ? (
              <div
                role="listbox"
                aria-label={formatMessage({ id: "calendar.reminder.assign" })}
                className="z-10 mt-1 max-h-[180px] overflow-y-auto rounded-lg border border-[#E5E7EB] bg-white py-1 shadow-lg"
              >
                {filteredMembers.length === 0 ? (
                  <div className="px-4 py-2 text-sm text-[#6B7280]">
                    {formatMessage({ id: "calendar.quickCreate.noAssigneesFound" })}
                  </div>
                ) : (
                  filteredMembers.map((m) => {
                    const isSelected = watchedUserIds.includes(m.id);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => toggleMember(m.id)}
                        className="flex w-full items-center gap-2 px-3 py-2 text-start text-sm text-foreground hover:bg-[#F3F4F6]"
                      >
                        {isSelected ? (
                          <HiCheck className="h-4 w-4 shrink-0 text-foreground" />
                        ) : (
                          <span className="h-4 w-4 shrink-0" aria-hidden />
                        )}
                        {m.name}
                      </button>
                    );
                  })
                )}
              </div>
            ) : null}
          </div>
        </div>
      </form>
    </Modal>
  );
}
