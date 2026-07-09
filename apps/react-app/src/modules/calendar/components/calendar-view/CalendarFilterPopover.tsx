import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { HiXMark } from "react-icons/hi2";
import { SyncfusionButton, SyncfusionCheckbox } from "@jadwalh-field/ui";
import type { IntlShape } from "react-intl";
import { useGetAllTeamMembers } from "@/services/team-service";
import type { User } from "@/services/types";
import {
  EMPTY_CALENDAR_FILTERS,
  CALENDAR_EVENT_STATUS_FILTERS,
  type CalendarAppliedFilters,
  type CalendarEventStatusFilter,
  type CalendarEventTypeFilter,
} from "../../types";

const TYPE_OPTIONS: Array<{
  value: CalendarEventTypeFilter;
  labelId: string;
}> = [
  { value: "service_request", labelId: "calendar.filter.type.requests" },
  { value: "visit", labelId: "sidebar.jobs" },
];

const STATUS_OPTIONS: Array<{
  value: CalendarEventStatusFilter;
  labelId: string;
}> = [
  {
    value: CALENDAR_EVENT_STATUS_FILTERS.completed,
    labelId: "calendar.filter.status.completed",
  },
  {
    value: CALENDAR_EVENT_STATUS_FILTERS.overdue,
    labelId: "calendar.filter.status.overdue",
  },
  {
    value: CALENDAR_EVENT_STATUS_FILTERS.upcoming,
    labelId: "calendar.filter.status.upcoming",
  },
  {
    value: CALENDAR_EVENT_STATUS_FILTERS.today,
    labelId: "calendar.filter.status.today",
  },
];

function getUserDisplayName(user: User): string {
  const parts = [user.first_name ?? "", user.last_name ?? ""].filter(Boolean);
  return parts.join(" ").trim() || user.name?.trim() || user.email || String(user.id);
}

function cloneFilters(filters: CalendarAppliedFilters): CalendarAppliedFilters {
  return {
    types: [...filters.types],
    statuses: [...filters.statuses],
    userIds: [...filters.userIds],
  };
}

interface CalendarFilterPopoverProps {
  isOpen: boolean;
  anchorRef: React.RefObject<HTMLElement | null>;
  appliedFilters: CalendarAppliedFilters;
  formatMessage: IntlShape["formatMessage"];
  onClose: () => void;
  onApply: (filters: CalendarAppliedFilters) => void;
  onClear: () => void;
}

export function CalendarFilterPopover({
  isOpen,
  anchorRef,
  appliedFilters,
  formatMessage,
  onClose,
  onApply,
  onClear,
}: CalendarFilterPopoverProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState<CalendarAppliedFilters>(
    cloneFilters(appliedFilters),
  );
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const [userSearch, setUserSearch] = useState("");

  const { data: teamMembers = [] } = useGetAllTeamMembers();

  useEffect(() => {
    if (!isOpen) return;
    setDraft(cloneFilters(appliedFilters));
    setUserSearch("");
  }, [appliedFilters, isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const updatePosition = () => {
      const anchor = anchorRef.current;
      if (!anchor) return;

      const rect = anchor.getBoundingClientRect();
      const panelWidth = 288;
      const margin = 8;
      let left = rect.right - panelWidth;
      left = Math.max(margin, Math.min(left, window.innerWidth - panelWidth - margin));

      setPosition({
        top: rect.bottom + margin,
        left,
      });
    };

    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);

    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [anchorRef, isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (panelRef.current?.contains(target)) return;
      if (anchorRef.current?.contains(target)) return;
      onClose();
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [anchorRef, isOpen, onClose]);

  const sortedMembers = useMemo(
    () =>
      [...teamMembers].sort((a, b) =>
        getUserDisplayName(a).localeCompare(getUserDisplayName(b)),
      ),
    [teamMembers],
  );

  const filteredMembers = useMemo(() => {
    const query = userSearch.trim().toLowerCase();
    if (!query) return sortedMembers;

    return sortedMembers.filter((member) => {
      const haystack = [
        getUserDisplayName(member),
        member.email ?? "",
        member.name ?? "",
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [sortedMembers, userSearch]);

  const toggleUser = (userId: number) => {
    setDraft((prev) => ({
      ...prev,
      userIds: prev.userIds.includes(userId)
        ? prev.userIds.filter((id) => id !== userId)
        : [...prev.userIds, userId],
    }));
  };

  const toggleType = (type: CalendarEventTypeFilter, checked: boolean) => {
    setDraft((prev) => ({
      ...prev,
      types: checked
        ? [...prev.types, type]
        : prev.types.filter((value) => value !== type),
    }));
  };

  const toggleStatus = (status: CalendarEventStatusFilter, checked: boolean) => {
    setDraft((prev) => ({
      ...prev,
      statuses: checked
        ? [...prev.statuses, status]
        : prev.statuses.filter((value) => value !== status),
    }));
  };

  const handleClear = () => {
    setDraft(cloneFilters(EMPTY_CALENDAR_FILTERS));
    onClear();
    onClose();
  };

  const handleApply = () => {
    onApply(cloneFilters(draft));
    onClose();
  };

  if (!isOpen) return null;

  return createPortal(
    <div
      ref={panelRef}
      role="dialog"
      aria-modal="true"
      aria-label={formatMessage({ id: "calendar.filter.title" })}
      className="fixed z-[220] w-[288px] overflow-hidden rounded-lg border border-[#D1D5DB] bg-white shadow-lg"
      style={{ top: position.top, left: position.left }}
    >
      <header className="flex h-12 items-center justify-between border-b border-[#E5E7EB] px-4">
        <h2 className="text-sm font-semibold text-[#111827]">
          {formatMessage({ id: "calendar.filter.title" })}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={formatMessage({ id: "calendar.filter.close" })}
          className="flex h-7 w-7 items-center justify-center rounded-md text-[#6B7280] transition hover:bg-[#F3F4F6] hover:text-[#111827]"
        >
          <HiXMark className="h-[14px] w-[14px]" aria-hidden />
        </button>
      </header>

      <div className="max-h-[min(520px,calc(var(--app-viewport-height,100vh)-8rem))] overflow-y-auto px-4 py-4">
        <section>
          <h3 className="text-sm font-medium text-[#111827]">
            {formatMessage({ id: "calendar.filter.assignedTo" })}
          </h3>
          {sortedMembers.length > 0 ? (
            <>
              <input
                type="search"
                value={userSearch}
                onChange={(event) => setUserSearch(event.target.value)}
                placeholder={formatMessage({ id: "calendar.filter.searchUsers" })}
                aria-label={formatMessage({ id: "calendar.filter.searchUsers" })}
                className="mt-3 w-full rounded border border-[#D1D5DB] bg-white px-3 py-2 text-sm text-[#111827] placeholder-[#9CA3AF] focus:border-[#4F46E5] focus:outline-none focus:ring-1 focus:ring-[#4F46E5]"
              />
              {filteredMembers.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {filteredMembers.map((member) => {
                    const selected = draft.userIds.includes(member.id);
                    return (
                      <button
                        key={member.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => toggleUser(member.id)}
                        className={`rounded px-3 py-1.5 text-xs font-medium transition ${
                          selected
                            ? "bg-[#E0E7FF] text-[#4F46E5]"
                            : "bg-[#F3F4F6] text-[#374151] hover:bg-[#E5E7EB]"
                        }`}
                      >
                        {getUserDisplayName(member)}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="mt-2 text-sm text-[#6B7280]">
                  {formatMessage({ id: "calendar.filter.noMatchingUsers" })}
                </p>
              )}
            </>
          ) : (
            <p className="mt-2 text-sm text-[#6B7280]">
              {formatMessage({ id: "calendar.filter.noAssignees" })}
            </p>
          )}
        </section>

        <section className="mt-5 border-t border-[#E5E7EB] pt-5">
          <h3 className="text-sm font-medium text-[#111827]">
            {formatMessage({ id: "calendar.filter.typesToShow" })}
          </h3>
          <div className="mt-3 flex flex-col gap-2">
            {TYPE_OPTIONS.map((option) => (
              <SyncfusionCheckbox
                key={option.value}
                label={formatMessage({ id: option.labelId })}
                checked={draft.types.includes(option.value)}
                change={(checked) => toggleType(option.value, checked)}
              />
            ))}
          </div>
        </section>

        <section className="mt-5 border-t border-[#E5E7EB] pt-5">
          <h3 className="text-sm font-medium text-[#111827]">
            {formatMessage({ id: "calendar.filter.statusToShow" })}
          </h3>
          <div className="mt-3 flex flex-col gap-2">
            {STATUS_OPTIONS.map((option) => (
              <SyncfusionCheckbox
                key={option.value}
                label={formatMessage({ id: option.labelId })}
                checked={draft.statuses.includes(option.value)}
                change={(checked) => toggleStatus(option.value, checked)}
              />
            ))}
          </div>
        </section>
      </div>

      <footer className="flex items-center justify-end gap-2 border-t border-[#E5E7EB] px-4 py-3">
        <SyncfusionButton type="button" variant="outline" onClick={handleClear}>
          {formatMessage({ id: "calendar.filter.clear" })}
        </SyncfusionButton>
        <SyncfusionButton type="button" variant="primary" onClick={handleApply}>
          {formatMessage({ id: "calendar.filter.apply" })}
        </SyncfusionButton>
      </footer>
    </div>,
    document.body,
  );
}
