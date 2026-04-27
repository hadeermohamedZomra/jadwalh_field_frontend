import { useIntl } from "react-intl";
import { Controller } from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";
import {
  BlackTooltip,
  FieldErrorMessage,
  SyncfusionSwitch,
} from "@jadwalh-field/ui";
import type {
  Control,
  FieldErrors,
  UseFormClearErrors,
  UseFormGetValues,
  UseFormTrigger,
  UseFormWatch,
} from "react-hook-form";
import type { AddRequestFormData } from "./constants";
import { ScheduleFields } from "./ScheduleFields";
import { TeamAssignField, type TeamMember } from "./TeamAssignField";
import { IoInformationCircle } from "react-icons/io5";
import { getProfileData } from "@/store/profile.slice";
import { useSelector } from "react-redux";

export interface OnSiteAssessmentSectionProps {
  containerWidth: string;
  control: Control<AddRequestFormData>;
  errors: FieldErrors<AddRequestFormData>;
  setValue: (
    name: keyof AddRequestFormData,
    value: string | boolean | string[],
  ) => void;
  clearErrors: UseFormClearErrors<AddRequestFormData>;
  trigger: UseFormTrigger<AddRequestFormData>;
  getValues: UseFormGetValues<AddRequestFormData>;
  scheduleFormSubmitted: boolean;
  scheduleLater: boolean;
  scheduleAnytime: boolean;
  teamMembers: TeamMember[];
  assignedTeamMemberIds: string[];
  teamDropdownOpen: boolean;
  setTeamDropdownOpen: (v: boolean) => void;
  watch: UseFormWatch<AddRequestFormData>;
}

export function OnSiteAssessmentSection({
  containerWidth,
  control,
  errors,
  setValue,
  clearErrors,
  watch,
  trigger,
  getValues,
  scheduleFormSubmitted,
  scheduleLater,
  scheduleAnytime,
  teamMembers,
  assignedTeamMemberIds,
  teamDropdownOpen,
  setTeamDropdownOpen,
}: OnSiteAssessmentSectionProps) {
  const { formatMessage } = useIntl();
  const profile = useSelector(getProfileData);

  return (
    <div
      id="add-request-onsite-assessment"
      className={`${containerWidth} bg-white rounded-lg border-[0.5px] border-[#3C3C434A]`}
    >
      <div className="md:flex items-center justify-between px-4 md:px-6 gap-4 rounded-t-lg bg-[var(--color-bg-input)] border-b-[0.5px] border-[var(--color-border-subtle)]">
        <h2 className="py-3 text-lg font-medium leading-7 text-[var(--color-text-primary)]">
          {formatMessage({ id: "addRequest.onSiteAssessment" })}
        </h2>
        <Controller
          name="has_assessment"
          control={control}
          render={({ field }) => (
            <SyncfusionSwitch
              id="add-request-has-assessment-switch"
              checked={!!field.value}
              change={() => {
                field.onChange(!field.value);
                setValue("schedule_later", true);
                setValue("schedule_anytime", true);
                setValue("start_date", "");
                setValue("end_date", "");
                setValue("start_time", "");
                setValue("end_time", "");
                setValue("instructions", "");
                setValue("assigned_team_member_ids", []);
                setValue("email_team_when_assigned", false);
                setValue("team_reminder", "none");
                clearErrors([
                  "start_date",
                  "end_date",
                  "start_time",
                  "end_time",
                ]);
              }}
            />
          )}
        />
      </div>
      {watch("has_assessment") ? (
        <div className="px-4 md:px-6 py-4 flex flex-col gap-5">
          <div>
            <label
              htmlFor="assessment-instructions"
              className="mb-1 block text-sm text-[#374151]"
            >
              {formatMessage({ id: "addRequest.onsiteInstructions" })}
            </label>
            <Controller
              name="instructions"
              control={control}
              render={({ field }) => (
                <textarea
                  id="assessment-instructions"
                  {...field}
                  value={field.value ?? ""}
                  onChange={(e) => field.onChange(e.target.value)}
                  rows={4}
                  maxLength={500}
                  aria-invalid={!!errors.instructions}
                  className={`min-h-[114px] w-full resize-y rounded-lg border bg-[#F9FAFB] px-3 py-3 text-sm text-[var(--color-text-primary)] shadow-[0_1px_2px_0_rgba(0,0,0,0.05)] outline-none focus:ring-0 ${
                    errors.instructions
                      ? "border-red-400 focus:border-red-500"
                      : "border-[#D1D5DB] focus:border-[#060606] focus:bg-[#F9FAFB]"
                  }`}
                />
              )}
            />
            <ErrorMessage
              errors={errors}
              name="instructions"
              render={({ message }) => (
                <FieldErrorMessage message={message} className="mt-1" />
              )}
            />
          </div>

          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-start gap-2">
              <h3 className="text-lg font-medium leading-7 text-[var(--color-text-primary)]">
                {formatMessage({ id: "addRequest.schedule" })}
              </h3>
              <BlackTooltip
                text={formatMessage(
                  { id: "addRequest.timezone" },
                  { timezone: profile?.regional_settings?.timezone ?? "" },
                )}
              >
                <IoInformationCircle className="w-4 h-4 text-[#111827]" />
              </BlackTooltip>
            </div>
            <ScheduleFields
              setValue={setValue}
              control={control}
              errors={errors}
              scheduleLater={scheduleLater}
              scheduleAnytime={scheduleAnytime}
              clearErrors={clearErrors}
              trigger={trigger}
              getValues={getValues}
              scheduleFormSubmitted={scheduleFormSubmitted}
            />
          </div>

          <TeamAssignField
            control={control}
            errors={errors}
            setValue={setValue}
            teamMembers={teamMembers}
            assignedTeamMemberIds={assignedTeamMemberIds}
            teamDropdownOpen={teamDropdownOpen}
            setTeamDropdownOpen={setTeamDropdownOpen}
          />
        </div>
      ) : (
        <div className="px-4 md:px-6 py-4 flex flex-col gap-5">
          <div>
            <label
              htmlFor="assessment-instructions"
              className="flex items-center justify-center gap-2 my-5 text-center text-sm text-[var(--color-text-secondary)]"
            >
              {formatMessage({ id: "addRequest.onSiteAssessmentInfo" })}
            </label>
          </div>
        </div>
      )}
    </div>
  );
}
