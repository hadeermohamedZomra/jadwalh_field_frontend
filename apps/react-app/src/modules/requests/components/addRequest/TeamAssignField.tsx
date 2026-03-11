import { useIntl } from "react-intl";
import { useRef, useEffect } from "react";
import { Controller } from "react-hook-form";
import { HiOutlineUserPlus, HiXMark, HiCheck } from "react-icons/hi2";
import { SyncfusionButton, SyncfusionCheckbox, SyncfusionSelect } from "@jadwalh-field/ui";
import type { Control } from "react-hook-form";
import type { AddRequestFormData } from "./constants";
import { TEAM_REMINDER_OPTIONS } from "./constants";

export interface TeamMember {
  id: string;
  name: string;
}

export interface TeamAssignFieldProps {
  control: Control<AddRequestFormData>;
  setValue: (name: keyof AddRequestFormData, value: string | boolean | string[]) => void;
  teamMembers: TeamMember[];
  assignedTeamMemberIds: string[];
  teamDropdownOpen: boolean;
  setTeamDropdownOpen: (v: boolean) => void;
}

export function TeamAssignField({
  control,
  setValue,
  teamMembers,
  assignedTeamMemberIds,
  teamDropdownOpen,
  setTeamDropdownOpen,
}: TeamAssignFieldProps) {
  const { formatMessage } = useIntl();
  const teamDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        teamDropdownRef.current &&
        !teamDropdownRef.current.contains(event.target as Node)
      ) {
        setTeamDropdownOpen(false);
      }
    }
    if (teamDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [teamDropdownOpen, setTeamDropdownOpen]);

  const selectedMembers = assignedTeamMemberIds
    .map((id) => teamMembers.find((m) => m.id === id))
    .filter(Boolean) as TeamMember[];

  const toggleMember = (member: TeamMember) => {
    const isSelected = assignedTeamMemberIds.includes(member.id);
    const next = isSelected
      ? assignedTeamMemberIds.filter((id) => id !== member.id)
      : [...assignedTeamMemberIds, member.id];
    setValue("assigned_team_member_ids", next);
  };

  const clearAll = () => {
    setValue("assigned_team_member_ids", []);
    setTeamDropdownOpen(false);
  };

  const removeMember = (memberId: string) => {
    setValue(
      "assigned_team_member_ids",
      assignedTeamMemberIds.filter((id) => id !== memberId),
    );
  };

  return (
    <div className="flex flex-col gap-4" ref={teamDropdownRef}>
      <h3 className="text-lg font-medium leading-7 text-[var(--color-text-primary)]">
        {formatMessage({ id: "addRequest.team" })}
      </h3>
      {assignedTeamMemberIds.length > 0 ? (
        <>
          <div className="relative flex flex-wrap items-center gap-2">
            {selectedMembers.map((member) => (
              <div
                key={member.id}
                className="inline-flex items-center gap-2 rounded-full border border-[#E5E7EB] bg-[#F9FAFB] pl-3 pr-1.5 py-1.5 text-sm text-[var(--color-text-primary)]"
              >
                <span>{member.name}</span>
                <button
                  type="button"
                  aria-label={formatMessage({ id: "addRequest.clearSelection" })}
                  className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[var(--color-text-secondary)] hover:bg-[#E5E7EB] hover:text-[var(--color-text-primary)]"
                  onClick={() => removeMember(member.id)}
                >
                  <HiXMark className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
            <div className="relative">
              <button
                type="button"
                onClick={() => setTeamDropdownOpen((o) => !o)}
                className="inline-flex items-center gap-2 rounded-full border border-[#E5E7EB] bg-white px-3 py-1.5 text-sm text-[var(--color-text-secondary)] hover:bg-[#F9FAFB]"
                aria-label={formatMessage({ id: "addRequest.assign" })}
              >
                <HiOutlineUserPlus className="h-4 w-4" />
                {formatMessage({ id: "addRequest.assigned" })}
              </button>
              {teamDropdownOpen && (
                <div
                  className="absolute start-0 top-full z-10 mt-1 min-w-[200px] rounded-lg border border-[#E5E7EB] bg-white py-1 shadow-lg"
                  role="listbox"
                >
                  <button
                    type="button"
                    role="option"
                    className="flex w-full items-center gap-2 px-4 py-2 text-start text-sm text-[var(--color-text-secondary)] hover:bg-[#F3F4F6]"
                    onClick={clearAll}
                  >
                    {formatMessage({ id: "addRequest.clearSelection" })}
                  </button>
                  {teamMembers.map((member) => {
                    const isSelected = assignedTeamMemberIds.includes(member.id);
                    return (
                      <button
                        key={member.id}
                        type="button"
                        role="option"
                        className="flex w-full items-center gap-2 px-4 py-2 text-start text-sm text-[var(--color-text-primary)] hover:bg-[#F3F4F6]"
                        onClick={() => toggleMember(member)}
                      >
                        {isSelected ? (
                          <HiCheck className="h-4 w-4 shrink-0 text-[var(--color-text-primary)]" />
                        ) : (
                          <span className="h-4 w-4 shrink-0" aria-hidden />
                        )}
                        {member.name}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
          <Controller
            name="email_team_when_assigned"
            control={control}
            render={({ field }) => (
              <SyncfusionCheckbox
                id="email-team-when-assigned"
                checked={field.value}
                change={(checked) => field.onChange(checked)}
                label={formatMessage({ id: "addRequest.emailTeamWhenAssigned" })}
              />
            )}
          />
          <Controller
            name="team_reminder"
            control={control}
            render={({ field }) => (
              <SyncfusionSelect
                id="team-reminder"
                label={formatMessage({ id: "addRequest.teamReminder" })}
                placeholder={formatMessage({ id: "addRequest.teamReminder.none" })}
                value={field.value}
                change={(e: { value?: string }) =>
                  field.onChange((e as { value?: string })?.value ?? "none")
                }
                dataSource={TEAM_REMINDER_OPTIONS.map((opt) => ({
                  value: opt.value,
                  text: formatMessage({ id: opt.textKey }),
                }))}
                fields={{ value: "value", text: "text" }}
              />
            )}
          />
        </>
      ) : (
        <div className="relative">
          <SyncfusionButton
            type="button"
            variant="outline"
            onClick={() => setTeamDropdownOpen((o) => !o)}
            className="inline-flex items-start justify-start gap-2 w-[96px] h-[30px]"
          >
            <div className="flex items-center justify-start gap-2">
              <HiOutlineUserPlus className="react-icon" />
              {formatMessage({ id: "addRequest.assign" })}
            </div>
          </SyncfusionButton>
          {teamDropdownOpen && (
            <div
              className="absolute start-0 top-full z-10 mt-1 min-w-[200px] rounded-lg border border-[#E5E7EB] bg-white py-1 shadow-lg"
              role="listbox"
            >
              {teamMembers.map((member) => (
                <button
                  key={member.id}
                  type="button"
                  role="option"
                  className="flex w-full items-center gap-2 px-4 py-2 text-start text-sm text-[var(--color-text-primary)] hover:bg-[#F3F4F6]"
                  onClick={() => toggleMember(member)}
                >
                  <span className="h-4 w-4 shrink-0" aria-hidden />
                  {member.name}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
