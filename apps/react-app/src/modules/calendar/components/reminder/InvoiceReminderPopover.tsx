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
import { FiPlus } from "react-icons/fi";
import { MdOutlineReceiptLong } from "react-icons/md";
import { SyncfusionButton } from "@jadwalh-field/ui";
import { useGetAllTeamMembers } from "@/services/team-service";
import type { InvoiceReminderPopoverState } from "./types";

const POPOVER_WIDTH = 340;
const VIEWPORT_MARGIN = 8;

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
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <h4 className="text-sm font-semibold text-foreground">{children}</h4>
  );
}

export function InvoiceReminderPopover({
  state,
  onClose,
}: InvoiceReminderPopoverProps) {
  const { formatMessage, formatDate } = useIntl();
  const navigate = useNavigate();
  const popoverRef = useRef<HTMLDivElement>(null);
  const teamDropdownRef = useRef<HTMLDivElement>(null);

  const reminder = state.reminder;
  const [position, setPosition] = useState<PopoverPosition>(() =>
    clampPosition(state.anchorLeft, state.anchorTop, POPOVER_WIDTH, 0),
  );
  const [isDragging, setIsDragging] = useState(false);
  const dragOffsetRef = useRef<{ x: number; y: number } | null>(null);
  const [teamDropdownOpen, setTeamDropdownOpen] = useState(false);
  const [teamSearch, setTeamSearch] = useState("");
  const [selectedTeamIds, setSelectedTeamIds] = useState<number[]>([]);

  const { data: allMembers = [] } = useGetAllTeamMembers({
    enabled: state.isOpen,
  });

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
      const popoverW = el?.offsetWidth ?? POPOVER_WIDTH;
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

  const toggleTeamMember = (memberId: number) => {
    setSelectedTeamIds((prev) =>
      prev.includes(memberId)
        ? prev.filter((id) => id !== memberId)
        : [...prev, memberId],
    );
  };

  const handleCreateInvoice = () => {
    if (!reminder?.clientId || !reminder.jobId) return;

    const params = new URLSearchParams({
      from_job: "1",
      client_id: String(reminder.clientId),
      job_id: String(reminder.jobId),
    });

    if (reminder.clientName.trim()) {
      params.set("client_name", reminder.clientName.trim());
    }

    navigate(`/invoices/new?${params.toString()}`);
    onClose();
  };

  const handleEdit = () => {
    // TODO: open Edit invoice reminder popup when implemented.
  };

  const handleDetails = () => {
    // TODO: open full invoice reminder details view when implemented.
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
        width: POPOVER_WIDTH,
        maxHeight: `calc(100dvh - ${VIEWPORT_MARGIN * 2}px)`,
        zIndex: 9000,
        userSelect: isDragging ? "none" : undefined,
      }}
      className="flex flex-col overflow-hidden rounded-lg border border-[#E5E7EB] bg-white shadow-lg"
    >
      <div
        onMouseDown={handleHeaderMouseDown}
        className={`flex items-center justify-between border-b border-[#E5E7EB] px-4 py-2.5 select-none ${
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

      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
        <div className="space-y-4">
          <div>
            <h2
              id="invoice-reminder-popover-title"
              className="text-base font-semibold leading-snug text-foreground"
            >
              {formatMessage(
                { id: "calendar.reminder.title" },
                {
                  clientName: reminder.clientName,
                  jobNumber: reminder.jobNumber,
                },
              )}
            </h2>
            <p className="mt-0.5 text-sm text-[#6B7280]">
              {formatMessage({ id: "calendar.reminder.subtitle" })}
            </p>
          </div>

          <button
            type="button"
            onClick={handleCreateInvoice}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#4F46E5] underline underline-offset-2 hover:text-[#4338CA]"
          >
            <MdOutlineReceiptLong className="h-4 w-4 shrink-0" aria-hidden />
            {formatMessage({ id: "calendar.reminder.createInvoice" })}
          </button>

          <div className="space-y-1.5">
            <SectionLabel>
              {formatMessage({ id: "calendar.reminder.details" })}
            </SectionLabel>
            <p className="text-sm text-foreground">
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
              {reminder.jobId > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    navigate(`/jobs/${reminder.jobId}`);
                    onClose();
                  }}
                  className="font-medium text-[#4F46E5] underline underline-offset-2 hover:text-[#4338CA]"
                >
                  {formatMessage(
                    { id: "calendar.reminder.jobLabel" },
                    { jobNumber: reminder.jobNumber },
                  )}
                </button>
              ) : (
                <span>
                  {formatMessage(
                    { id: "calendar.reminder.jobLabel" },
                    { jobNumber: reminder.jobNumber },
                  )}
                </span>
              )}
            </p>
          </div>

          <div className="space-y-1.5" ref={teamDropdownRef}>
            <div className="flex items-center justify-between gap-2">
              <SectionLabel>
                {formatMessage({ id: "calendar.reminder.team" })}
              </SectionLabel>
              <button
                type="button"
                onClick={() => setTeamDropdownOpen((open) => !open)}
                aria-expanded={teamDropdownOpen}
                aria-label={formatMessage({ id: "calendar.reminder.addTeamMember" })}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white text-[#374151] transition-colors hover:bg-[#F9FAFB]"
              >
                <FiPlus className="h-4 w-4" />
              </button>
            </div>

            {selectedMembers.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {selectedMembers.map((member) => (
                  <span
                    key={member.id}
                    className="inline-flex h-8 items-center rounded border border-[#E5E7EB] bg-[#F9FAFB] px-2.5 text-sm text-foreground"
                  >
                    {member.name}
                  </span>
                ))}
              </div>
            ) : null}

            {teamDropdownOpen ? (
              <div className="rounded-lg border border-[#E5E7EB] bg-white p-2 shadow-sm">
                <input
                  type="text"
                  value={teamSearch}
                  onChange={(event) => setTeamSearch(event.target.value)}
                  placeholder={formatMessage({
                    id: "calendar.quickCreate.searchAssignee",
                  })}
                  className="mb-2 h-[38px] w-full rounded border border-[#E5E7EB] bg-[#F3F4F6] px-3 text-sm text-foreground outline-none focus:border-[#4F46E5]"
                />
                <ul
                  role="listbox"
                  className="max-h-[180px] overflow-y-auto"
                  aria-label={formatMessage({ id: "calendar.reminder.team" })}
                >
                  {filteredMembers.length === 0 ? (
                    <li className="px-2 py-2 text-sm text-[#6B7280]">
                      {formatMessage({ id: "calendar.quickCreate.noAssigneesFound" })}
                    </li>
                  ) : (
                    filteredMembers.map((member) => {
                      const isSelected = selectedTeamIds.includes(member.id);
                      return (
                        <li key={member.id}>
                          <button
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            onClick={() => toggleTeamMember(member.id)}
                            className="flex w-full items-center gap-2 rounded px-2 py-2 text-start text-sm text-foreground hover:bg-[#F3F4F6]"
                          >
                            <span className="flex h-4 w-4 shrink-0 items-center justify-center">
                              {isSelected ? (
                                <HiCheck className="h-4 w-4 text-[#4F46E5]" />
                              ) : null}
                            </span>
                            {member.name}
                          </button>
                        </li>
                      );
                    })
                  )}
                </ul>
              </div>
            ) : null}
          </div>

          {reminder.description ? (
            <div className="space-y-1.5">
              <SectionLabel>
                {formatMessage({ id: "calendar.reminder.description" })}
              </SectionLabel>
              <p className="text-sm leading-relaxed text-[#374151]">
                {reminder.description}
              </p>
            </div>
          ) : null}

          {reminder.location ? (
            <div className="space-y-1.5">
              <SectionLabel>
                {formatMessage({ id: "calendar.reminder.location" })}
              </SectionLabel>
              <p className="text-sm leading-relaxed text-[#374151]">
                {reminder.location}
              </p>
            </div>
          ) : null}

          <div className="space-y-1.5">
            <SectionLabel>
              {formatMessage({ id: "calendar.reminder.start" })}
            </SectionLabel>
            <p className="text-sm text-foreground">{startDateLabel}</p>
            <p className="text-sm text-[#6B7280]">{startTimeLabel}</p>
          </div>
        </div>
      </div>

      <div className="flex shrink-0 gap-3 border-t border-[#E5E7EB] px-5 py-4">
        <SyncfusionButton
          variant="secondary"
          className="flex-1"
          onClick={handleEdit}
        >
          {formatMessage({ id: "calendar.reminder.edit" })}
        </SyncfusionButton>
        <SyncfusionButton
          variant="primary"
          className="flex-1"
          onClick={handleDetails}
        >
          {formatMessage({ id: "calendar.reminder.detailsButton" })}
        </SyncfusionButton>
      </div>
    </div>
  );

  return createPortal(popover, document.body);
}
