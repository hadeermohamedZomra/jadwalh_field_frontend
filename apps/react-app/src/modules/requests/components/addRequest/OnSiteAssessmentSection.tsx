import { useIntl } from "react-intl";
import { Controller } from "react-hook-form";
import { SyncfusionInput } from "@jadwalh-field/ui";
import type { Control } from "react-hook-form";
import type { AddRequestFormData } from "./constants";
import { ScheduleFields } from "./ScheduleFields";
import { TeamAssignField, type TeamMember } from "./TeamAssignField";

export interface OnSiteAssessmentSectionProps {
  containerWidth: string;
  control: Control<AddRequestFormData>;
  setValue: (name: keyof AddRequestFormData, value: string | boolean) => void;
  scheduleLater: boolean;
  scheduleAnytime: boolean;
  teamMembers: TeamMember[];
  assignedTeamMemberId: string;
  assignedTeamMemberName: string;
  teamDropdownOpen: boolean;
  setTeamDropdownOpen: (v: boolean) => void;
}

export function OnSiteAssessmentSection({
  containerWidth,
  control,
  setValue,
  scheduleLater,
  scheduleAnytime,
  teamMembers,
  assignedTeamMemberId,
  assignedTeamMemberName,
  teamDropdownOpen,
  setTeamDropdownOpen,
}: OnSiteAssessmentSectionProps) {
  const { formatMessage } = useIntl();

  return (
    <div
      className={`${containerWidth} bg-white rounded-lg border-[0.5px] border-[#3C3C434A]/29`}
    >
      <div className="px-4 py-3 rounded-t-lg bg-[#F9FAFB] border-b-[0.5px] border-[#3C3C434A]/29">
        <h2 className="text-lg font-medium leading-7 text-[var(--color-text-primary)]">
          {formatMessage({ id: "addRequest.onSiteAssessment" })}
        </h2>
      </div>
      <div className="p-4 flex flex-col gap-5">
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
              />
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
                className="min-h-[114px] w-full resize-y rounded-lg border border-[#D1D5DB] bg-[#F9FAFB] px-3 py-3 text-sm text-[var(--color-text-primary)] shadow-[0_1px_2px_0_rgba(0,0,0,0.05)] outline-none focus:border-[#060606] focus:bg-[#F9FAFB] focus:ring-0"
              />
            )}
          />
        </div>

        <div className="flex flex-col gap-4">
          <h3 className="text-lg font-medium leading-7 text-[var(--color-text-primary)]">
            {formatMessage({ id: "addRequest.schedule" })}
          </h3>
          <ScheduleFields
            control={control}
            scheduleLater={scheduleLater}
            scheduleAnytime={scheduleAnytime}
          />
        </div>

        <TeamAssignField
          control={control}
          setValue={setValue}
          teamMembers={teamMembers}
          assignedTeamMemberId={assignedTeamMemberId}
          assignedTeamMemberName={assignedTeamMemberName}
          teamDropdownOpen={teamDropdownOpen}
          setTeamDropdownOpen={setTeamDropdownOpen}
        />
      </div>
    </div>
  );
}
