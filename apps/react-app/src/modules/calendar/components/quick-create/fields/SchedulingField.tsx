import { useIntl } from "react-intl";
import { HiXMark } from "react-icons/hi2";
import {
  SyncfusionDatePicker,
  SyncfusionTimePicker,
  SyncfusionCheckbox,
} from "@jadwalh-field/ui";
import { getLocalTodayYmd } from "@/modules/jobs/components/addJob/schedule/date";
import type { QuickCreateSchedule } from "../types";

interface SchedulingFieldProps {
  schedule: QuickCreateSchedule;
  onChange: (patch: Partial<QuickCreateSchedule>) => void;
  onReset: () => void;
  startDateError?: string;
  startTimeError?: string;
  endTimeError?: string;
}

export function SchedulingField({
  schedule,
  onChange,
  onReset,
  startDateError,
  startTimeError,
  endTimeError,
}: SchedulingFieldProps) {
  const { formatMessage } = useIntl();

  const handleScheduleLaterChange = (checked: boolean) => {
    if (checked) {
      onChange({
        isUnscheduled: true,
        isAnytime: true,
        startDate: "",
        endDate: "",
        startTime: "",
        endTime: "",
        durationHours: 1,
      });
    } else {
      const today = getLocalTodayYmd();
      onChange({
        isUnscheduled: false,
        isAnytime: true,
        startDate: today,
        endDate: today,
        startTime: "",
        endTime: "",
      });
    }
  };

  const handleAnytimeChange = (checked: boolean) => {
    if (checked) {
      onChange({ isAnytime: true, startTime: "", endTime: "" });
    } else {
      onChange({
        isUnscheduled: false,
        isAnytime: false,
        startTime: "09:00",
        endTime: "10:00",
      });
    }
  };

  const handleDurationChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const clamped = Math.min(24, Math.max(1, Number(e.target.value)));
    onChange({ durationHours: clamped });
  };

  const hasDate = Boolean(schedule.startDate);
  // Duration shows when unscheduled (no date) OR anytime (date but no time slot)
  const showDuration = schedule.isUnscheduled || schedule.isAnytime;

  return (
    <div className="flex flex-col gap-3">
      {/* Row 1: Schedule-later toggle + Anytime toggle */}
      <div className="flex flex-wrap gap-4">
        <SyncfusionCheckbox
          id="qc-schedule-later"
          checked={schedule.isUnscheduled}
          change={handleScheduleLaterChange}
          label={formatMessage({ id: "calendar.quickCreate.scheduleLater" })}
        />
        <SyncfusionCheckbox
          id="qc-anytime"
          checked={schedule.isAnytime}
          change={handleAnytimeChange}
          disabled={schedule.isUnscheduled}
          label={formatMessage({ id: "calendar.quickCreate.anytime" })}
        />
      </div>

      {/* Row 2: Date picker (single) — always shown when not "schedule later" */}
      {!schedule.isUnscheduled && (
        <div className="flex items-center gap-2">
          <div className="flex min-w-0 flex-1 flex-col">
            <SyncfusionDatePicker
              id="qc-start-date"
              placeholder={formatMessage({ id: "addRequest.startDate" })}
              value={schedule.startDate}
              change={(value) =>
                onChange({
                  startDate: value ?? "",
                  // keep endDate in sync so API receives a consistent range
                  endDate: value ?? "",
                })
              }
              error={Boolean(startDateError)}
            />
            {startDateError ? (
              <p className="mt-1 text-xs text-red-600">{startDateError}</p>
            ) : null}
          </div>
          {/* Clear button — only when a date is chosen */}
          {hasDate && (
            <button
              type="button"
              onClick={onReset}
              aria-label={formatMessage({ id: "calendar.quickCreate.clearSchedule" })}
              className="shrink-0 self-start rounded p-1.5 text-[#6B7280] hover:bg-[#F3F4F6] hover:text-foreground transition-colors"
            >
              <HiXMark className="h-4 w-4" />
            </button>
          )}
        </div>
      )}

      {/* Row 3: Time pickers — shown for specific-time scheduling, even before date is chosen */}
      {!schedule.isUnscheduled && !schedule.isAnytime && (
        <div className="flex gap-2">
          <div className="flex min-w-0 flex-1 flex-col">
            <SyncfusionTimePicker
              id="qc-start-time"
              format="hh:mm a"
              placeholder={formatMessage({ id: "addRequest.startTime" })}
              value={schedule.startTime}
              change={(value) => onChange({ startTime: value ?? "" })}
              error={Boolean(startTimeError)}
            />
            {startTimeError ? (
              <p className="mt-1 text-xs text-red-600">{startTimeError}</p>
            ) : null}
          </div>
          <div className="flex min-w-0 flex-1 flex-col">
            <SyncfusionTimePicker
              id="qc-end-time"
              format="hh:mm a"
              placeholder={formatMessage({ id: "addRequest.endTime" })}
              value={schedule.endTime}
              change={(value) => onChange({ endTime: value ?? "" })}
              error={Boolean(endTimeError)}
            />
            {endTimeError ? (
              <p className="mt-1 text-xs text-red-600">{endTimeError}</p>
            ) : null}
          </div>
        </div>
      )}

      {/* Row 4: Duration — when unscheduled OR anytime */}
      {showDuration && (
        <div className="w-[160px]">
          <label className="mb-1 block text-xs font-medium text-label">
            {formatMessage({ id: "calendar.quickCreate.durationHours" })}
          </label>
          <input
            type="number"
            value={schedule.durationHours}
            min={1}
            max={24}
            onChange={handleDurationChange}
            className="h-[38px] w-full rounded border border-[#D1D5DB] bg-[#F3F4F6] px-3 text-sm text-foreground focus:border-[#4F46E5] focus:outline-none focus:ring-1 focus:ring-[#4F46E5]"
          />
        </div>
      )}
    </div>
  );
}
