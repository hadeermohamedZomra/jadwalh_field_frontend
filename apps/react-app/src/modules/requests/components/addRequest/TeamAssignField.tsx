import { useIntl } from "react-intl";
import { useRef, useEffect, useState } from "react";
import { Controller } from "react-hook-form";
import { HiXMark, HiCheck } from "react-icons/hi2";
import { ErrorMessage } from "@hookform/error-message";
import { SyncfusionCheckbox, SyncfusionSelect, FieldErrorMessage } from "@jadwalh-field/ui";
import type { Control, FieldErrors } from "react-hook-form";
import type { AddRequestFormData } from "./constants";
import { TEAM_REMINDER_OPTIONS } from "./constants";

export interface TeamMember {
  id: string;
  name: string;
}

export interface TeamAssignFieldProps {
  control: Control<AddRequestFormData>;
  errors: FieldErrors<AddRequestFormData>;
  setValue: (name: keyof AddRequestFormData, value: string | boolean | string[]) => void;
  teamMembers: TeamMember[];
  assignedTeamMemberIds: string[];
  teamDropdownOpen: boolean;
  setTeamDropdownOpen: (v: boolean) => void;
}

export function TeamAssignField({
  control,
  errors,
  setValue,
  teamMembers,
  assignedTeamMemberIds,
  teamDropdownOpen,
  setTeamDropdownOpen,
}: TeamAssignFieldProps) {
  const { formatMessage } = useIntl();
  const showTeamEmailReminder =
    assignedTeamMemberIds.length > 0 ||
    !!errors.email_team_when_assigned ||
    !!errors.team_reminder;
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [searchText, setSearchText] = useState("");

  useEffect(() => {
    if (!teamDropdownOpen) return;

    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (containerRef.current && !containerRef.current.contains(target)) {
        setTeamDropdownOpen(false);
      }
    }

    /** Close when focus moves outside (e.g. Tab to another section); mousedown alone misses keyboard. */
    function handleFocusOut(event: FocusEvent) {
      const root = containerRef.current;
      if (!root) return;
      const next = event.relatedTarget as Node | null;
      if (next != null && root.contains(next)) return;
      window.setTimeout(() => {
        if (!root.contains(document.activeElement)) {
          setTeamDropdownOpen(false);
        }
      }, 0);
    }

    const root = containerRef.current;
    root?.addEventListener("focusout", handleFocusOut);
    document.addEventListener("mousedown", handleClickOutside, true);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside, true);
      root?.removeEventListener("focusout", handleFocusOut);
    };
  }, [teamDropdownOpen, setTeamDropdownOpen]);

  const selectedMembers = assignedTeamMemberIds
    .map((id) => teamMembers.find((m) => m.id === id))
    .filter(Boolean) as TeamMember[];

  const filteredMembers = searchText.trim()
    ? teamMembers.filter((m) =>
        m.name.toLowerCase().includes(searchText.trim().toLowerCase()),
      )
    : teamMembers;

  const toggleMember = (member: TeamMember) => {
    const isSelected = assignedTeamMemberIds.includes(member.id);
    const next = isSelected
      ? assignedTeamMemberIds.filter((id) => id !== member.id)
      : [...assignedTeamMemberIds, member.id];
    setValue("assigned_team_member_ids", next);
  };

  const clearAll = () => {
    setValue("assigned_team_member_ids", []);
    setSearchText("");
    setTeamDropdownOpen(false);
  };

  const removeMember = (memberId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setValue(
      "assigned_team_member_ids",
      assignedTeamMemberIds.filter((id) => id !== memberId),
    );
  };

  const handleContainerClick = () => {
    setTeamDropdownOpen(true);
    inputRef.current?.focus();
  };

  const handleInputFocus = () => {
    setTeamDropdownOpen(true);
  };

  const closeDropdownIfOpen = () => {
    if (teamDropdownOpen) setTeamDropdownOpen(false);
  };

  return (
    <div className="flex flex-col gap-4" ref={containerRef}>
      <h3
        role="button"
        tabIndex={0}
        className="text-lg font-medium leading-7 text-[var(--color-text-primary)] cursor-pointer select-none outline-none"
        onClick={closeDropdownIfOpen}
        onKeyDown={(e) => e.key === "Enter" && closeDropdownIfOpen()}
      >
        {formatMessage({ id: "addRequest.team" })}
      </h3>

      {/* Assign to: input-style container with chips + placeholder */}
      <div className="flex flex-col gap-1">
        <label
          htmlFor="assign-to-input"
          className="block text-sm font-medium text-label cursor-pointer select-none"
          onClick={(e) => {
            closeDropdownIfOpen();
            if (teamDropdownOpen) e.preventDefault();
          }}
        >
          {formatMessage({ id: "addRequest.assignTo" })}
        </label>
        <div
          role="combobox"
          aria-expanded={teamDropdownOpen}
          aria-haspopup="listbox"
          aria-controls="assign-to-listbox"
          id="assign-to-input"
          tabIndex={-1}
          onClick={handleContainerClick}
          className={`flex min-h-[38px] min-w-0 flex-wrap items-center gap-2 rounded border bg-[#F3F4F6] px-3 py-0 shadow-[0_1px_2px_0_rgba(0,0,0,0.05)] outline-none focus-within:ring-0 ${
            errors.assigned_team_member_ids
              ? "border-red-400 focus-within:border-red-500"
              : "border-[#D1D5DB] focus-within:border-[#060606]"
          }`}
        >
          {selectedMembers.map((member) => (
            <span
              key={member.id}
              className="inline-flex h-[38px] min-h-[38px] items-center gap-1.5 rounded border border-[#E5E7EB] bg-white pl-2.5 pr-1 text-base text-label shadow-sm"
            >
              {member.name}
              <button
                type="button"
                aria-label={formatMessage({ id: "addRequest.clearSelection" })}
                className="flex h-5 w-5 shrink-0 items-center justify-center rounded text-[var(--color-text-secondary)] hover:bg-[#E5E7EB] hover:text-[var(--color-text-primary)]"
                onClick={(e) => removeMember(member.id, e)}
              >
                <HiXMark className="h-3.5 w-3.5" />
              </button>
            </span>
          ))}
          <input
            ref={inputRef}
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            onFocus={handleInputFocus}
            placeholder={
              selectedMembers.length === 0
                ? formatMessage({ id: "addRequest.assignToPlaceholder" })
                : ""
            }
            className="min-w-[120px] flex-1 border-0 bg-transparent py-0.5 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-secondary)] outline-none"
            aria-autocomplete="list"
            aria-activedescendant={undefined}
          />
        </div>

        {/* Dropdown: opens on click/focus */}
        {teamDropdownOpen && (
          <div
            id="assign-to-listbox"
            role="listbox"
            className="z-10 mt-1 max-h-[240px] min-w-[200px] overflow-auto rounded-lg border border-[#E5E7EB] bg-white py-1 shadow-lg"
          >
            {assignedTeamMemberIds.length > 0 && (
              <button
                type="button"
                role="option"
                className="flex w-full items-center gap-2 px-4 py-2 text-start text-sm text-[var(--color-text-secondary)] hover:bg-[#F3F4F6]"
                onMouseDown={(e) => e.preventDefault()}
                onClick={clearAll}
              >
                {formatMessage({ id: "addRequest.clearSelection" })}
              </button>
            )}
            {filteredMembers.length === 0 ? (
              <div className="px-4 py-3 text-sm text-[var(--color-text-secondary)]">
                {formatMessage({ id: "settings.noResults" })}
              </div>
            ) : (
              filteredMembers.map((member) => {
                const isSelected = assignedTeamMemberIds.includes(member.id);
                return (
                  <button
                    key={member.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    className="flex w-full items-center gap-2 px-4 py-2 text-start text-sm text-[var(--color-text-primary)] hover:bg-[#F3F4F6]"
                    onMouseDown={(e) => e.preventDefault()}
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
              })
            )}
          </div>
        )}
        <ErrorMessage
          errors={errors}
          name="assigned_team_member_ids"
          render={({ message }) => (
            <FieldErrorMessage message={message} className="mt-1" />
          )}
        />
      </div>

      {showTeamEmailReminder && (
        <>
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
          <ErrorMessage
            errors={errors}
            name="email_team_when_assigned"
            render={({ message }) => (
              <FieldErrorMessage message={message} className="mt-1" />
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
                change={(e: { value?: string | number }) =>
                  field.onChange(
                    (e as { value?: string | number })?.value ?? 0,
                  )
                }
                dataSource={TEAM_REMINDER_OPTIONS.map((opt) => ({
                  value: opt.value,
                  text: formatMessage({ id: opt.textKey }),
                }))}
                fields={{ value: "value", text: "text" }}
                error={!!errors.team_reminder}
              />
            )}
          />
          <ErrorMessage
            errors={errors}
            name="team_reminder"
            render={({ message }) => (
              <FieldErrorMessage message={message} className="mt-1" />
            )}
          />
        </>
      )}
    </div>
  );
}
