import { useIntl } from "react-intl";
import { useRef, useEffect } from "react";
import { Controller } from "react-hook-form";
import { HiOutlineUserPlus, HiXMark } from "react-icons/hi2";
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
  setValue: (name: keyof AddRequestFormData, value: string | boolean) => void;
  teamMembers: TeamMember[];
  assignedTeamMemberId: string;
  assignedTeamMemberName: string;
  teamDropdownOpen: boolean;
  setTeamDropdownOpen: (v: boolean) => void;
}

export function TeamAssignField({
  control,
  setValue,
  teamMembers,
  assignedTeamMemberId,
  assignedTeamMemberName,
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

  const displayName =
    assignedTeamMemberName ||
    teamMembers.find((m) => m.id === assignedTeamMemberId)?.name ||
    assignedTeamMemberId;

  return (
    <div className="flex flex-col gap-4" ref={teamDropdownRef}>
      <h3 className="text-lg font-medium leading-7 text-[var(--color-text-primary)]">
        {formatMessage({ id: "addRequest.team" })}
      </h3>
      {assignedTeamMemberId ? (
        <>
          <div className="relative flex items-center gap-2 flex-wrap">
            <div
              role="button"
              tabIndex={0}
              onClick={() => setTeamDropdownOpen((o) => !o)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setTeamDropdownOpen((o) => !o);
                }
              }}
              className="inline-flex items-center gap-2 rounded-full border border-[#E5E7EB] bg-[#F9FAFB] pl-3 pr-1.5 py-1.5 text-sm cursor-pointer hover:bg-[#F3F4F6] transition-colors"
            >
              <span className="text-[var(--color-text-secondary)]">
                {formatMessage({ id: "addRequest.assigned" })} |
              </span>
              <span className="text-[var(--color-text-primary)]">{displayName}</span>
              <button
                type="button"
                aria-label={formatMessage({ id: "addRequest.clearSelection" })}
                className="flex items-center justify-center w-5 h-5 rounded-full text-[var(--color-text-secondary)] hover:bg-[#E5E7EB] hover:text-[var(--color-text-primary)] border-0 bg-transparent cursor-pointer p-0"
                onClick={(e) => {
                  e.stopPropagation();
                  setValue("assigned_team_member_id", "");
                  setValue("assigned_team_member_name", "");
                  setTeamDropdownOpen(false);
                }}
              >
                <HiXMark className="w-3.5 h-3.5" />
              </button>
            </div>
            {teamDropdownOpen && (
              <div
                className="absolute top-full left-0 mt-1 z-10 min-w-[200px] rounded-lg border border-[#E5E7EB] bg-white shadow-lg py-1"
                role="listbox"
              >
                <button
                  type="button"
                  role="option"
                  className="w-full text-left px-4 py-2 text-sm text-[var(--color-text-secondary)] hover:bg-[#F3F4F6] border-b border-[#E5E7EB]"
                  onClick={() => {
                    setValue("assigned_team_member_id", "");
                    setValue("assigned_team_member_name", "");
                    setTeamDropdownOpen(false);
                  }}
                >
                  {formatMessage({ id: "addRequest.clearSelection" })}
                </button>
                {teamMembers.map((member) => (
                  <button
                    key={member.id}
                    type="button"
                    role="option"
                    className="w-full text-left px-4 py-2 text-sm text-[var(--color-text-primary)] hover:bg-[#F3F4F6]"
                    onClick={() => {
                      setValue("assigned_team_member_id", member.id);
                      setValue("assigned_team_member_name", member.name);
                      setTeamDropdownOpen(false);
                    }}
                  >
                    {member.name}
                  </button>
                ))}
              </div>
            )}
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
              className="absolute top-full left-0 mt-1 z-10 min-w-[200px] rounded-lg border border-[#E5E7EB] bg-white shadow-lg py-1"
              role="listbox"
            >
              {teamMembers.map((member) => (
                <button
                  key={member.id}
                  type="button"
                  role="option"
                  className="w-full text-left px-4 py-2 text-sm text-[var(--color-text-primary)] hover:bg-[#F3F4F6]"
                  onClick={() => {
                    setValue("assigned_team_member_id", member.id);
                    setValue("assigned_team_member_name", member.name);
                    setTeamDropdownOpen(false);
                  }}
                >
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
