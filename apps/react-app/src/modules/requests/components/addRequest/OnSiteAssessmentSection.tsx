import { useIntl } from "react-intl";
import { Controller } from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";
import { SyncfusionInput, FieldErrorMessage } from "@jadwalh-field/ui";
import type {
  Control,
  FieldErrors,
  UseFormClearErrors,
  UseFormTrigger,
} from "react-hook-form";
import type { AddRequestFormData } from "./constants";
import { ScheduleFields } from "./ScheduleFields";
import { TeamAssignField, type TeamMember } from "./TeamAssignField";

export interface OnSiteAssessmentSectionProps {
  containerWidth: string;
  control: Control<AddRequestFormData>;
  errors: FieldErrors<AddRequestFormData>;
  setValue: (name: keyof AddRequestFormData, value: string | boolean | string[]) => void;
  clearErrors: UseFormClearErrors<AddRequestFormData>;
  trigger: UseFormTrigger<AddRequestFormData>;
  scheduleFormSubmitted: boolean;
  scheduleLater: boolean;
  scheduleAnytime: boolean;
  teamMembers: TeamMember[];
  assignedTeamMemberIds: string[];
  teamDropdownOpen: boolean;
  setTeamDropdownOpen: (v: boolean) => void;
}

export function OnSiteAssessmentSection({
  containerWidth,
  control,
  errors,
  setValue,
  clearErrors,
  trigger,
  scheduleFormSubmitted,
  scheduleLater,
  scheduleAnytime,
  teamMembers,
  assignedTeamMemberIds,
  teamDropdownOpen,
  setTeamDropdownOpen,
}: OnSiteAssessmentSectionProps) {
  const { formatMessage } = useIntl();

  return (
    <div
      id="add-request-onsite-assessment"
      className={`${containerWidth} bg-white rounded-lg border-[0.5px] border-[#3C3C434A]/29`}
    >
      <div className="flex items-center px-4 md:px-6 gap-4 rounded-t-lg bg-[var(--color-bg-input)] border-b-[0.5px] border-[var(--color-border-subtle)]">
        <h2 className="py-3 text-lg font-medium leading-7 text-[var(--color-text-primary)]">
          {formatMessage({ id: "addRequest.onSiteAssessment" })}
        </h2>
      </div>
      <div className="px-4 md:px-6 py-4 flex flex-col gap-5">
        <div className="w-full">
          <Controller
            name="onsite_assessment_title"
            control={control}
            render={({ field }) => (
              <SyncfusionInput
                id="onsite-assessment-title"
                label={formatMessage({ id: "addRequest.onsiteTitle" })}
                value={field.value}
                change={(e: { value?: string }) =>
                  field.onChange((e as { value?: string })?.value ?? "")
                }
                error={!!errors.onsite_assessment_title}
              />
            )}
          />
          <ErrorMessage
            errors={errors}
            name="onsite_assessment_title"
            render={({ message }) => (
              <FieldErrorMessage message={message} className="mt-1" />
            )}
          />
        </div>
        <div>
          <label
            htmlFor="onsite-assessment-instructions"
            className="mb-1 block text-sm text-[var(--color-text-secondary)]"
          >
            {formatMessage({ id: "addRequest.onsiteInstructions" })}
          </label>
          <Controller
            name="onsite_assessment_instructions"
            control={control}
            render={({ field }) => (
              <textarea
                id="onsite-assessment-instructions"
                {...field}
                value={field.value ?? ""}
                onChange={(e) => field.onChange(e.target.value)}
                rows={4}
                aria-invalid={!!errors.onsite_assessment_instructions}
                className={`min-h-[114px] w-full resize-y rounded-lg border bg-[#F9FAFB] px-3 py-3 text-sm text-[var(--color-text-primary)] shadow-[0_1px_2px_0_rgba(0,0,0,0.05)] outline-none focus:ring-0 ${
                  errors.onsite_assessment_instructions
                    ? "border-red-400 focus:border-red-500"
                    : "border-[#D1D5DB] focus:border-[#060606] focus:bg-[#F9FAFB]"
                }`}
              />
            )}
          />
          <ErrorMessage
            errors={errors}
            name="onsite_assessment_instructions"
            render={({ message }) => (
              <FieldErrorMessage message={message} className="mt-1" />
            )}
          />
        </div>

        <div className="flex flex-col gap-4">
          <h3 className="text-lg font-medium leading-7 text-[var(--color-text-primary)]">
            {formatMessage({ id: "addRequest.schedule" })}
          </h3>
          <ScheduleFields
            control={control}
            errors={errors}
            scheduleLater={scheduleLater}
            scheduleAnytime={scheduleAnytime}
            clearErrors={clearErrors}
            trigger={trigger}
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
    </div>
  );
}
