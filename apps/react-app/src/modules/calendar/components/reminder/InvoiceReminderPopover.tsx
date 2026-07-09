import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { useIntl } from "react-intl";
import { useNavigate } from "react-router-dom";
import { HiCheck, HiXMark } from "react-icons/hi2";
import { MdOutlineReceiptLong } from "react-icons/md";
import { SyncfusionButton, useModalKeyboardScroll } from "@jadwalh-field/ui";
import { useGetAllTeamMembers } from "@/services/team-service";
import { useUpdateReminder } from "@/services/reminders-service";
import { reminderToUpdatePayload } from "../../utils/calendar-events-mapper";
import type { InvoiceReminderPopoverState } from "./types";

const POPOVER_WIDTH = 340;
const VIEWPORT_MARGIN = 8;

function getPopoverWidth(viewportWidth = window.innerWidth): number {
  return Math.min(POPOVER_WIDTH, viewportWidth - VIEWPORT_MARGIN * 2);
}

interface PopoverPosition {
  x: number;
  y: number;
}

function samePosition(a: PopoverPosition, b: PopoverPosition): boolean {
  return a.x === b.x && a.y === b.y;
}

function clampPosition(
  left: number,
  top: number,
  width: number,
  height: number,
): PopoverPosition {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  return {
    x: Math.max(VIEWPORT_MARGIN, Math.min(left, vw - width - VIEWPORT_MARGIN)),
    y: Math.max(VIEWPORT_MARGIN, Math.min(top, vh - height - VIEWPORT_MARGIN)),
  };
}

interface InvoiceReminderPopoverProps {
  state: InvoiceReminderPopoverState;
  onClose: () => void;
  onEdit?: () => void;
  onDetails?: () => void;
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <h4 className="text-sm font-semibold text-foreground">{children}</h4>
  );
}

export function InvoiceReminderPopover({
  state,
  onClose,
  onEdit,
  onDetails,
}: InvoiceReminderPopoverProps) {
  const { formatMessage, formatDate } = useIntl();
  const navigate = useNavigate();
  const popoverRef = useRef<HTMLDivElement>(null);
  const scrollContentRef = useRef<HTMLDivElement>(null);
  useModalKeyboardScroll({
    enabled: state.isOpen,
    rootRef: popoverRef,
    fallbackScrollRef: scrollContentRef,
  });
  const teamDropdownRef = useRef<HTMLDivElement>(null);

  const reminder = state.reminder;
  const [position, setPosition] = useState<PopoverPosition>(() =>
    clampPosition(state.anchorLeft, state.anchorTop, getPopoverWidth(), 0),
  );
  const [isDragging, setIsDragging] = useState(false);
  const dragOffsetRef = useRef<{ x: number; y: number } | null>(null);
  const [teamDropdownOpen, setTeamDropdownOpen] = useState(false);
  const [teamSearch, setTeamSearch] = useState("");
  const [selectedTeamIds, setSelectedTeamIds] = useState<number[]>([]);

  const searchInputRef = useRef<HTMLInputElement>(null);

  const { data: allMembers = [] } = useGetAllTeamMembers({
    enabled: state.isOpen,
  });
  const updateReminder = useUpdateReminder();

  useEffect(() => {
    if (!reminder) return;
    setSelectedTeamIds(reminder.assigneeIds);
    setTeamSearch("");
    setTeamDropdownOpen(false);
  }, [reminder]);

  const clampCurrentPosition = useCallback(() => {
    const el = popoverRef.current;
    if (!el) return;

    setPosition((prev) => {
      const next = clampPosition(prev.x, prev.y, el.offsetWidth, el.offsetHeight);
      return samePosition(prev, next) ? prev : next;
    });
  }, []);

  useLayoutEffect(() => {
    const el = popoverRef.current;
    if (!el || !state.isOpen) return;

    const next = clampPosition(
      state.anchorLeft,
      state.anchorTop,
      el.offsetWidth,
      el.offsetHeight,
    );
    setPosition((prev) => (samePosition(prev, next) ? prev : next));
  }, [state.anchorLeft, state.anchorTop, state.isOpen]);

  useLayoutEffect(() => {
    const el = popoverRef.current;
    if (!el || !state.isOpen) return;

    clampCurrentPosition();
    const observer = new ResizeObserver(clampCurrentPosition);
    observer.observe(el);
    window.addEventListener("resize", clampCurrentPosition);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", clampCurrentPosition);
    };
  }, [clampCurrentPosition, state.isOpen]);

  useEffect(() => {
    if (!state.isOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose, state.isOpen]);

  useEffect(() => {
    if (!teamDropdownOpen) return;

    const onPointerDown = (event: MouseEvent) => {
      if (!teamDropdownRef.current?.contains(event.target as Node)) {
        setTeamDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [teamDropdownOpen]);

  const handleHeaderMouseDown = (event: React.MouseEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest("button")) return;
    event.preventDefault();
    const rect = popoverRef.current?.getBoundingClientRect();
    if (!rect) return;
    dragOffsetRef.current = {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };
    setIsDragging(true);
  };

  useEffect(() => {
    const onMove = (event: MouseEvent) => {
      if (!dragOffsetRef.current) return;
      const el = popoverRef.current;
      const popoverW = el?.offsetWidth ?? getPopoverWidth();
      const popoverH = el?.offsetHeight ?? 400;
      setPosition({
        x: Math.max(
          VIEWPORT_MARGIN,
          Math.min(
            event.clientX - dragOffsetRef.current.x,
            window.innerWidth - popoverW - VIEWPORT_MARGIN,
          ),
        ),
        y: Math.max(
          VIEWPORT_MARGIN,
          Math.min(
            event.clientY - dragOffsetRef.current.y,
            window.innerHeight - popoverH - VIEWPORT_MARGIN,
          ),
        ),
      });
    };

    const onUp = () => {
      if (!dragOffsetRef.current) return;
      dragOffsetRef.current = null;
      setIsDragging(false);
    };

    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp);
    return () => {
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseup", onUp);
    };
  }, []);

  const filteredMembers = useMemo(() => {
    const query = teamSearch.trim().toLowerCase();
    if (!query) return allMembers;
    return allMembers.filter((member) =>
      member.name.toLowerCase().includes(query),
    );
  }, [allMembers, teamSearch]);

  const selectedMembers = useMemo(
    () => allMembers.filter((member) => selectedTeamIds.includes(member.id)),
    [allMembers, selectedTeamIds],
  );

  const saveAssignees = useCallback(
    (nextIds: number[]) => {
      if (!reminder) return;
      updateReminder.mutate({
        id: reminder.id,
        payload: reminderToUpdatePayload(reminder, { user_ids: nextIds }),
      });
    },
    [reminder, updateReminder],
  );

  const toggleTeamMember = useCallback(
    (memberId: number) => {
      setSelectedTeamIds((prev) => {
        const next = prev.includes(memberId)
          ? prev.filter((id) => id !== memberId)
          : [...prev, memberId];
        saveAssignees(next);
        return next;
      });
    },
    [saveAssignees],
  );

  const removeTeamMember = useCallback(
    (memberId: number, e: React.MouseEvent) => {
      e.stopPropagation();
      setSelectedTeamIds((prev) => {
        const next = prev.filter((id) => id !== memberId);
        saveAssignees(next);
        return next;
      });
    },
    [saveAssignees],
  );

  const handleCreateInvoice = () => {
    if (!reminder?.clientId) return;

    // job_id arrives as 0 for reminder rows; real job ID lives in moduleId.
    const jobId = reminder.jobId || reminder.moduleId || 0;

    const params = new URLSearchParams({
      from_job: "1",
      client_id: String(reminder.clientId),
    });

    if (jobId > 0) {
      params.set("job_id", String(jobId));
    }

    if (reminder.clientName.trim()) {
      params.set("client_name", reminder.clientName.trim());
    }

    navigate(`/invoices/new?${params.toString()}`);
    onClose();
  };

  const handleEdit = () => {
    onEdit?.();
    onClose();
  };

  const handleDetails = () => {
    onDetails?.();
    onClose();
  };

  if (!state.isOpen || !reminder) {
    return null;
  }

  const startDateLabel = formatDate(new Date(`${reminder.startDate}T00:00:00`), {
    month: "short",
    day: "numeric",
    year: "numeric",
    numberingSystem: "latn",
  });

  const startTimeLabel = reminder.isAnytime
    ? formatMessage({ id: "calendar.reminder.anytime" })
    : reminder.startTime ?? formatMessage({ id: "calendar.reminder.anytime" });

  // job_id arrives as 0 for reminder rows; real job ID lives in moduleId.
  const jobNavId = reminder.jobId || reminder.moduleId || 0;
  const jobLabelText = formatMessage(
    { id: "calendar.reminder.jobLabel" },
    {
      jobNumber:
        reminder.moduleTitle ||
        reminder.jobNumber ||
        (jobNavId > 0 ? String(jobNavId) : ""),
    },
  );
  const reminderTitle =
    reminder.title?.trim() ||
    formatMessage(
      { id: "calendar.reminder.title" },
      {
        clientName: reminder.clientName,
        jobNumber: reminder.moduleTitle || reminder.jobNumber || String(reminder.jobId),
      },
    );

  const popover = (
    <div
      ref={popoverRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="invoice-reminder-popover-title"
      style={{
        position: "fixed",
        left: position.x,
        top: position.y,
        width: `min(${POPOVER_WIDTH}px, calc(100vw - ${VIEWPORT_MARGIN * 2}px))`,
        maxHeight: `calc(var(--app-viewport-height, 100vh) - ${VIEWPORT_MARGIN * 2}px)`,
        zIndex: 9000,
        userSelect: isDragging ? "none" : undefined,
      }}
      className="flex min-w-0 flex-col overflow-hidden rounded-lg border border-[#E5E7EB] bg-white shadow-lg"
    >
      <div
        onMouseDown={handleHeaderMouseDown}
        className={`flex items-center justify-between border-b border-[#E5E7EB] px-3 py-2.5 select-none sm:px-4 ${
          isDragging ? "cursor-grabbing" : "cursor-grab"
        }`}
      >
        <div className="flex flex-col gap-0.5 opacity-40">
          <div className="flex gap-0.5">
            {[0, 1, 2, 3].map((index) => (
              <div key={index} className="h-1 w-1 rounded-full bg-[#6B7280]" />
            ))}
          </div>
          <div className="flex gap-0.5">
            {[0, 1, 2, 3].map((index) => (
              <div key={`row-${index}`} className="h-1 w-1 rounded-full bg-[#6B7280]" />
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label={formatMessage({ id: "calendar.reminder.close" })}
          className="rounded-md p-1.5 text-[#6B7280] transition-colors hover:bg-[#F3F4F6] hover:text-foreground"
        >
          <HiXMark className="h-5 w-5" />
        </button>
      </div>

      <div ref={scrollContentRef} className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto px-3 py-3 sm:px-4">
        <div className="min-w-0 space-y-3">
          <div className="min-w-0">
            <h2
              id="invoice-reminder-popover-title"
              className="break-words text-base font-semibold leading-snug text-foreground"
            >
              {reminderTitle}
            </h2>
            <p className="mt-0.5 break-words text-sm text-[#6B7280]">
              {formatMessage({ id: "calendar.reminder.subtitle" })}
            </p>
          </div>

          {reminder.moduleType !== "service_request" ? (
            <button
              type="button"
              onClick={handleCreateInvoice}
              className="inline-flex max-w-full flex-wrap items-center gap-2 text-start text-sm font-medium text-[#4F46E5] underline underline-offset-2 hover:text-[#4338CA]"
            >
              <MdOutlineReceiptLong className="h-4 w-4 shrink-0" aria-hidden />
              {formatMessage({ id: "calendar.reminder.createInvoice" })}
            </button>
          ) : null}

          <div className="min-w-0 space-y-1">
            <SectionLabel>
              {formatMessage({ id: "calendar.reminder.details" })}
            </SectionLabel>
            <p className="break-words text-sm text-foreground">
              {reminder.clientId > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    navigate(`/clients/${reminder.clientId}`);
                    onClose();
                  }}
                  className="font-medium text-[#4F46E5] underline underline-offset-2 hover:text-[#4338CA]"
                >
                  {reminder.clientName}
                </button>
              ) : (
                <span>{reminder.clientName}</span>
              )}
              <span className="mx-1.5 text-[#6B7280]">-</span>
              {jobNavId > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    navigate(`/jobs/${jobNavId}`);
                    onClose();
                  }}
                  className="font-medium text-[#4F46E5] underline underline-offset-2 hover:text-[#4338CA]"
                >
                  {jobLabelText}
                </button>
              ) : (
                <span>{jobLabelText}</span>
              )}
            </p>
          </div>

          {/* ── Team / Assignees ─────────────────────────────────────────────── */}
          <div className="min-w-0 space-y-1" ref={teamDropdownRef}>
            <label className="block text-sm font-semibold text-foreground">
              {formatMessage({ id: "calendar.reminder.team" })}
            </label>

            {/* Chip-combobox input — matching the style of TeamAssignField */}
            <div
              role="combobox"
              aria-expanded={teamDropdownOpen}
              aria-haspopup="listbox"
              onClick={() => {
                setTeamDropdownOpen(true);
                searchInputRef.current?.focus();
              }}
              className="flex min-h-[38px] min-w-0 flex-wrap items-center gap-1.5 rounded border border-[#D1D5DB] bg-[#F3F4F6] px-2 py-1 cursor-text"
            >
              {selectedMembers.map((member) => (
                <span
                  key={member.id}
                  className="inline-flex h-7 items-center gap-1 rounded border border-[#E5E7EB] bg-white px-2 text-sm text-foreground shadow-sm"
                >
                  {member.name}
                  <button
                    type="button"
                    aria-label={member.name}
                    onMouseDown={(e) => e.stopPropagation()}
                    onClick={(e) => removeTeamMember(member.id, e)}
                    className="flex h-4 w-4 shrink-0 items-center justify-center rounded text-[#6B7280] hover:bg-[#E5E7EB] hover:text-foreground"
                  >
                    <HiXMark className="h-3 w-3" />
                  </button>
                </span>
              ))}
              <input
                ref={searchInputRef}
                type="text"
                value={teamSearch}
                onChange={(e) => setTeamSearch(e.target.value)}
                onFocus={() => setTeamDropdownOpen(true)}
                placeholder={
                  selectedMembers.length === 0
                    ? formatMessage({ id: "addRequest.assignToPlaceholder" })
                    : ""
                }
                className="min-w-0 flex-1 border-0 bg-transparent py-0.5 text-sm text-foreground placeholder:text-[#9CA3AF] outline-none"
              />
            </div>

            {/* Dropdown */}
            {teamDropdownOpen ? (
              <div
                role="listbox"
                aria-label={formatMessage({ id: "calendar.reminder.team" })}
                className="z-10 mt-1 max-h-[180px] overflow-y-auto rounded-lg border border-[#E5E7EB] bg-white py-1 shadow-lg"
              >
                {filteredMembers.length === 0 ? (
                  <div className="px-4 py-2 text-sm text-[#6B7280]">
                    {formatMessage({ id: "calendar.quickCreate.noAssigneesFound" })}
                  </div>
                ) : (
                  filteredMembers.map((member) => {
                    const isSelected = selectedTeamIds.includes(member.id);
                    return (
                      <button
                        key={member.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => toggleTeamMember(member.id)}
                        className="flex w-full items-center gap-2 px-3 py-2 text-start text-sm text-foreground hover:bg-[#F3F4F6]"
                      >
                        {isSelected ? (
                          <HiCheck className="h-4 w-4 shrink-0 text-foreground" />
                        ) : (
                          <span className="h-4 w-4 shrink-0" aria-hidden />
                        )}
                        {member.name}
                      </button>
                    );
                  })
                )}
              </div>
            ) : null}
          </div>

          {reminder.description ? (
            <div className="min-w-0 space-y-1">
              <SectionLabel>
                {formatMessage({ id: "calendar.reminder.description" })}
              </SectionLabel>
              <p className="break-words text-sm leading-relaxed text-[#374151]">
                {reminder.description}
              </p>
            </div>
          ) : null}

          {reminder.location ? (
            <div className="min-w-0 space-y-1">
              <SectionLabel>
                {formatMessage({ id: "calendar.reminder.location" })}
              </SectionLabel>
              <p className="break-words text-sm leading-relaxed text-[#374151]">
                {reminder.location}
              </p>
            </div>
          ) : null}

          <div className="min-w-0 space-y-0.5">
            <SectionLabel>
              {formatMessage({ id: "calendar.reminder.start" })}
            </SectionLabel>
            <p className="break-words text-sm text-foreground">{startDateLabel}</p>
            <p className="break-words text-sm text-[#6B7280]">{startTimeLabel}</p>
          </div>
        </div>
      </div>

      <div className="flex min-w-0 shrink-0 gap-2 border-t border-[#E5E7EB] px-3 py-3 sm:gap-3 sm:px-4">
        <SyncfusionButton
          variant="secondary"
          className="min-w-0 flex-1"
          onClick={handleEdit}
        >
          {formatMessage({ id: "calendar.reminder.edit" })}
        </SyncfusionButton>
        <SyncfusionButton
          variant="primary"
          className="min-w-0 flex-1"
          onClick={handleDetails}
        >
          {formatMessage({ id: "calendar.reminder.detailsButton" })}
        </SyncfusionButton>
      </div>
    </div>
  );

  return createPortal(popover, document.body);
}
