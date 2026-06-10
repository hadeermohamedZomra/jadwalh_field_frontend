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
  { value: "visit", labelId: "calendar.filter.type.jobs" },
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

  const { data: teamMembers = [] } = useGetAllTeamMembers();

  useEffect(() => {
    if (!isOpen) return;
    setDraft(cloneFilters(appliedFilters));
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
      <header className="flex items-center justify-between border-b border-[#E5E7EB] px-4 py-3">
        <h2 className="text-sm font-semibold text-[#111827]">
          {formatMessage({ id: "calendar.filter.title" })}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={formatMessage({ id: "calendar.filter.close" })}
          className="flex h-7 w-7 items-center justify-center rounded-md text-[#6B7280] transition hover:bg-[#F3F4F6] hover:text-[#111827]"
        >
          <HiXMark className="h-4 w-4" aria-hidden />
        </button>
      </header>

      <div className="max-h-[min(70vh,520px)] overflow-y-auto px-4 py-4">
        <section>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[#6B7280]">
            {formatMessage({ id: "calendar.filter.assignedTo" })}
          </h3>
          {sortedMembers.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {sortedMembers.map((member) => {
                const selected = draft.userIds.includes(member.id);
                return (
                  <button
                    key={member.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleUser(member.id)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                      selected
                        ? "border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]"
                        : "border-[#E5E7EB] bg-[#F9FAFB] text-[#374151] hover:border-[#D1D5DB]"
                    }`}
                  >
                    {getUserDisplayName(member)}
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="mt-2 text-sm text-[#6B7280]">
              {formatMessage({ id: "calendar.filter.noAssignees" })}
            </p>
          )}
        </section>

        <section className="mt-5 border-t border-[#E5E7EB] pt-5">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[#6B7280]">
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
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[#6B7280]">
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
