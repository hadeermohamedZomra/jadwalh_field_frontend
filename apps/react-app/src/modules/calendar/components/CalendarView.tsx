import { useEffect, useMemo, useRef, useState } from "react";
import { useIntl } from "react-intl";
import {
  ScheduleComponent,
  ViewsDirective,
  ViewDirective,
  Day,
  Week,
  Month,
  DragAndDrop,
  Resize,
  Inject,
  TimelineViews,
  type ActionEventArgs,
  type CellClickEventArgs,
  type EventRenderedArgs,
  type NavigatingEventArgs,
} from "@syncfusion/ej2-react-schedule";
import type { PopupOpenEventArgs } from "@syncfusion/ej2-schedule";
import { TreeViewComponent } from "@syncfusion/ej2-react-navigations";
import type { DragAndDropEventArgs } from "@syncfusion/ej2-navigations";
import { SyncfusionCheckbox } from "@jadwalh-field/ui";
import {
  FiBriefcase,
  FiCalendar,
  FiCheckSquare,
  FiEdit,
  FiInfo,
  FiList,
  FiMapPin,
  FiMoreHorizontal,
  FiTool,
  FiUser,
} from "react-icons/fi";
import type { CalendarPreferences, DayViewOrientation } from "../types";

interface CalendarViewProps {
  preferences: CalendarPreferences;
}

type ScheduleView = "Day" | "Week" | "Month";

interface ScheduleVisit {
  Id: number;
  Subject: string;
  StartTime: Date;
  EndTime: Date;
  IsAllDay?: boolean;
  Description?: string;
  Assignees?: string[];
  RequesterName?: string;
  DetailsMessage?: string;
  Location?: string;
  IsCompleted?: boolean;
}

interface UnscheduledVisit {
  Id: number;
  Subject: string;
  DurationInMinutes: number;
  IsAllDay?: boolean;
  Description?: string;
  AssigneeName?: string;
}

interface CalendarContextMenuState {
  date: Date;
  left: number;
  top: number;
}

function startOfDay(date: Date): Date {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function setTime(date: Date, hours: number, minutes = 0): Date {
  const next = new Date(date);
  next.setHours(hours, minutes, 0, 0);
  return next;
}

function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60 * 1000);
}

function createMockScheduledVisits(referenceDate: Date): ScheduleVisit[] {
  const dayStart = startOfDay(referenceDate);

  return [
    {
      Id: 1,
      Subject: "Assessment visit",
      StartTime: setTime(dayStart, 9, 0),
      EndTime: setTime(dayStart, 10, 30),
      Description: "Initial site assessment",
      Assignees: ["Emily Brown", "Mohamed Magdy"],
      RequesterName: "Mohamed Mansour",
      DetailsMessage: "Initial site assessment for the property.",
      Location: "El Sheikh Zayed City, Giza Governorate",
    },
    {
      Id: 2,
      Subject: "Repair follow-up",
      StartTime: setTime(addDays(dayStart, 1), 11, 0),
      EndTime: setTime(addDays(dayStart, 1), 12, 0),
      Description: "Follow up on yesterday's work",
      Assignees: ["Magdy Mohamed", "Mohamed Ali"],
      RequesterName: "Mohamed Mansour",
      DetailsMessage: "Follow up on repair work completed yesterday.",
      Location: "6th of October City, Giza Governorate",
      IsCompleted: true,
    },
    {
      Id: 3,
      Subject: "Cleaning service",
      StartTime: setTime(addDays(dayStart, 3), 9, 30),
      EndTime: setTime(addDays(dayStart, 3), 10, 30),
      Description: "Routine cleaning visit",
      Assignees: ["Magdy Mohamed"],
      RequesterName: "Mohamed Mansour",
      DetailsMessage:
        "Hola, puedo ayudarte con eso. ¿Ves algún mensaje de error?",
      Location: "El Sheikh Zayed City, Giza Governorate",
    },
    {
      Id: 4,
      Subject: "Weekend inspection",
      StartTime: setTime(addDays(dayStart, 4), 10, 0),
      EndTime: setTime(addDays(dayStart, 4), 11, 0),
      Description: "Friday test appointment",
      Assignees: ["Emily Brown", "Mohamed Ali"],
      RequesterName: "Mohamed Mansour",
      DetailsMessage: "Routine weekend inspection visit.",
      Location: "New Cairo, Cairo Governorate",
    },
  ];
}

function createMockUnscheduledVisits(): UnscheduledVisit[] {
  return [
    {
      Id: 101,
      Subject: "Schedule team meeting",
      DurationInMinutes: 60,
      Description: "Unscheduled visit waiting for a slot",
      AssigneeName: "Emily Brown",
    },
    {
      Id: 102,
      Subject: "Schedule team meeting",
      DurationInMinutes: 90,
      Description: "Needs a time assignment",
      AssigneeName: "Emily Brown",
    },
    {
      Id: 103,
      Subject: "New installation",
      DurationInMinutes: 120,
      Description: "Pending assignment",
      AssigneeName: "Emily Brown",
    },
  ];
}

function sortScheduledVisits(visits: ScheduleVisit[]): ScheduleVisit[] {
  return [...visits].sort(
    (left, right) => left.StartTime.getTime() - right.StartTime.getTime(),
  );
}

function upsertScheduledVisits(
  currentVisits: ScheduleVisit[],
  nextVisits: ScheduleVisit[],
): ScheduleVisit[] {
  const visitMap = new Map(currentVisits.map((visit) => [visit.Id, visit]));

  nextVisits.forEach((visit) => {
    visitMap.set(visit.Id, visit);
  });

  return sortScheduledVisits([...visitMap.values()]);
}

function removeScheduledVisits(
  currentVisits: ScheduleVisit[],
  deletedVisits: ScheduleVisit[],
): ScheduleVisit[] {
  const deletedIds = new Set(deletedVisits.map((visit) => visit.Id));
  return currentVisits.filter((visit) => !deletedIds.has(visit.Id));
}

function isScheduleView(value: string | undefined): value is ScheduleView {
  return value === "Day" || value === "Week" || value === "Month";
}

function normalizeScheduleView(view: string | undefined): ScheduleView | undefined {
  if (view === "TimelineDay") return "Day";
  if (isScheduleView(view)) return view;
  return undefined;
}

function toSyncfusionView(
  view: ScheduleView,
  dayViewOrientation: DayViewOrientation,
): string {
  if (view === "Day" && dayViewOrientation === "horizontal") {
    return "TimelineDay";
  }
  return view;
}

function formatEventCardSecondaryLine(
  formattedStartTime: string,
  requesterName?: string,
): string {
  const clientName = requesterName?.trim();
  return clientName ? `${formattedStartTime} - ${clientName}` : formattedStartTime;
}

function renderMonthViewAppointment(
  element: HTMLElement,
  visit: ScheduleVisit,
  formatAppointmentTime: (date: Date) => string,
) {
  element.classList.add("calendar-month-appointment");

  let details = element.querySelector(".e-appointment-details");
  if (!details) {
    details = document.createElement("div");
    details.className = "e-appointment-details";
    element.replaceChildren(details);
  }

  details.replaceChildren();

  const content = document.createElement("div");
  content.className = "calendar-month-appointment__content";

  const title = document.createElement("div");
  title.className = "calendar-month-appointment__line";
  title.textContent = visit.Subject;

  const time = document.createElement("div");
  time.className = "calendar-month-appointment__line";
  const timeLabel = formatAppointmentTime(visit.StartTime);
  time.textContent = formatEventCardSecondaryLine(timeLabel, visit.RequesterName);

  content.append(title, time);

  details.append(content);
}

function parseScheduleVisitFromQuickInfo(
  data: Record<string, unknown>,
): ScheduleVisit {
  return data as unknown as ScheduleVisit;
}

function formatQuickInfoDateTime(
  date: Date,
  formatDate: (value: Date, opts: Intl.DateTimeFormatOptions) => string,
): string {
  return formatDate(date, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function scheduleMonthViewAppointmentRender(
  element: HTMLElement,
  visit: ScheduleVisit,
  formatAppointmentTime: (date: Date) => string,
) {
  renderMonthViewAppointment(element, visit, formatAppointmentTime);

  window.requestAnimationFrame(() => {
    renderMonthViewAppointment(element, visit, formatAppointmentTime);
  });

  window.setTimeout(() => {
    renderMonthViewAppointment(element, visit, formatAppointmentTime);
  }, 0);
}

function renderWeekDayViewAppointment(
  element: HTMLElement,
  visit: ScheduleVisit,
  formatAppointmentTime: (date: Date) => string,
) {
  const timeElement = element.querySelector(".e-time");
  if (!timeElement) return;

  const timeLabel = formatAppointmentTime(visit.StartTime);
  timeElement.textContent = formatEventCardSecondaryLine(timeLabel, visit.RequesterName);
}

function scheduleWeekDayViewAppointmentRender(
  element: HTMLElement,
  visit: ScheduleVisit,
  formatAppointmentTime: (date: Date) => string,
) {
  renderWeekDayViewAppointment(element, visit, formatAppointmentTime);

  window.requestAnimationFrame(() => {
    renderWeekDayViewAppointment(element, visit, formatAppointmentTime);
  });

  window.setTimeout(() => {
    renderWeekDayViewAppointment(element, visit, formatAppointmentTime);
  }, 0);
}

export function CalendarView({ preferences }: CalendarViewProps) {
  const { formatDate, formatMessage, locale } = useIntl();
  const scheduleRef = useRef<ScheduleComponent | null>(null);
  const contextMenuRef = useRef<HTMLDivElement | null>(null);
  const nextVisitIdRef = useRef(200);
  const initialDate = useMemo(() => startOfDay(new Date()), []);
  const [currentView, setCurrentView] = useState<ScheduleView>("Month");
  const [selectedDate, setSelectedDate] = useState(initialDate);
  const [showUnscheduled, setShowUnscheduled] = useState(true);
  const [scheduledVisits, setScheduledVisits] = useState<ScheduleVisit[]>(
    () => createMockScheduledVisits(initialDate),
  );
  const [unscheduledVisits, setUnscheduledVisits] = useState<UnscheduledVisit[]>(
    createMockUnscheduledVisits,
  );
  const [contextMenu, setContextMenu] = useState<CalendarContextMenuState | null>(null);
  const isRtl = locale.toLowerCase().startsWith("ar");
  const syncfusionLocale = isRtl ? "ar" : "en";
  const previousLabel = isRtl ? "السابق" : "Previous";
  const nextLabel = isRtl ? "التالي" : "Next";
  const toggleLabel = showUnscheduled
    ? formatMessage({ id: "calendar.mobile.toggleUnscheduledHide" })
    : formatMessage({ id: "calendar.mobile.toggleUnscheduledShow" });

  const dayViewOption = toSyncfusionView("Day", preferences.day_view_orientation);
  const scheduleCurrentView = toSyncfusionView(currentView, preferences.day_view_orientation);
  const scheduleCssClass = [
    "calendar-schedule",
    preferences.appointment_layout === "nested"
      ? "calendar-appointment-nested"
      : "calendar-appointment-stacked",
    preferences.completed_appointments_style === "grey_out"
      ? "calendar-completed-grey"
      : "calendar-completed-strike",
  ].join(" ");
  const scheduleServices = useMemo(
    () =>
      preferences.day_view_orientation === "horizontal"
        ? [Day, Week, Month, Resize, DragAndDrop, TimelineViews]
        : [Day, Week, Month, Resize, DragAndDrop],
    [preferences.day_view_orientation],
  );

  useEffect(() => {
    if (!contextMenu) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (contextMenuRef.current?.contains(event.target as Node)) return;
      setContextMenu(null);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setContextMenu(null);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [contextMenu]);

  useEffect(() => {
    const scheduleElement = scheduleRef.current?.element;
    const previousButton = scheduleElement?.querySelector(".e-prev button");
    const nextButton = scheduleElement?.querySelector(".e-next button");

    previousButton?.setAttribute("title", previousLabel);
    previousButton?.setAttribute("aria-label", previousLabel);
    nextButton?.setAttribute("title", nextLabel);
    nextButton?.setAttribute("aria-label", nextLabel);
  }, [previousLabel, nextLabel, syncfusionLocale]);

  const assignMissingIds = (records: Record<string, unknown>[]) => {
    records.forEach((record) => {
      if (record.Id == null) {
        record.Id = nextVisitIdRef.current++;
      }
    });
  };

  const handleActionBegin = (args: ActionEventArgs) => {
    if (args.requestType === "toolbarItemRendering") {
      args.items?.forEach((item) => {
        if (item.cssClass === "e-prev") {
          item.tooltipText = previousLabel;
          item.htmlAttributes = {
            ...item.htmlAttributes,
            "aria-label": previousLabel,
          };
        }

        if (item.cssClass === "e-next") {
          item.tooltipText = nextLabel;
          item.htmlAttributes = {
            ...item.htmlAttributes,
            "aria-label": nextLabel,
          };
        }
      });
      return;
    }

    if (args.requestType !== "eventCreate") return;

    const records = Array.isArray(args.data)
      ? args.data
      : args.data
        ? [args.data]
        : [];

    assignMissingIds(records as Record<string, unknown>[]);
  };

  const handleActionComplete = (args: ActionEventArgs) => {
    if (args.addedRecords?.length) {
      setScheduledVisits((currentVisits) =>
        upsertScheduledVisits(currentVisits, args.addedRecords as ScheduleVisit[]),
      );
    }

    if (args.changedRecords?.length) {
      setScheduledVisits((currentVisits) =>
        upsertScheduledVisits(currentVisits, args.changedRecords as ScheduleVisit[]),
      );
    }

    if (args.deletedRecords?.length) {
      setScheduledVisits((currentVisits) =>
        removeScheduledVisits(currentVisits, args.deletedRecords as ScheduleVisit[]),
      );
    }
  };

  const handleNavigating = (args: NavigatingEventArgs) => {
    if (args.currentDate) {
      setSelectedDate(new Date(args.currentDate));
    }

    const normalizedView = normalizeScheduleView(args.currentView);
    if (normalizedView) {
      setCurrentView(normalizedView);
    }
  };

  const resolveQuickInfoPopup = (element: HTMLElement): HTMLElement =>
    element.classList.contains("e-quick-popup-wrapper")
      ? element
      : ((element.closest(".e-quick-popup-wrapper") as HTMLElement | null) ?? element);

  const resolveQuickInfoTarget = (target: HTMLElement): HTMLElement =>
    (target.closest(".e-appointment") as HTMLElement | null) ?? target;

  const ensureQuickInfoArrow = (popup: HTMLElement) => {
    if (popup.querySelector(".calendar-quick-info-arrow")) return;

    const arrow = document.createElement("span");
    arrow.className = "calendar-quick-info-arrow";
    arrow.setAttribute("aria-hidden", "true");
    popup.insertBefore(arrow, popup.firstChild);
  };

  const updateQuickInfoArrow = (popup: HTMLElement, target: HTMLElement) => {
    const anchor = resolveQuickInfoTarget(target);
    const popupRect = popup.getBoundingClientRect();
    const targetRect = anchor.getBoundingClientRect();

    if (popupRect.width === 0 || popupRect.height === 0 || targetRect.width === 0) {
      return;
    }

    popup.classList.remove("arrow-left", "arrow-right", "arrow-top", "arrow-bottom");

    let side: "left" | "right" | "top" | "bottom";
    if (popupRect.left >= targetRect.right - 1) {
      side = "left";
    } else if (popupRect.right <= targetRect.left + 1) {
      side = "right";
    } else if (popupRect.top >= targetRect.bottom - 1) {
      side = "top";
    } else {
      side = "bottom";
    }

    popup.classList.add(`arrow-${side}`);

    const isVertical = side === "left" || side === "right";
    const eventCenter = isVertical
      ? targetRect.top + targetRect.height / 2 - popupRect.top
      : targetRect.left + targetRect.width / 2 - popupRect.left;
    const max = isVertical ? popupRect.height : popupRect.width;
    const clamped = Math.min(Math.max(eventCenter, 16), max - 16);
    popup.style.setProperty("--arrow-offset", `${clamped}px`);
  };

  const handlePopupOpen = (args: PopupOpenEventArgs) => {
    if (args.type !== "QuickInfo" || !args.element || !args.target) return;

    const popup = resolveQuickInfoPopup(args.element as HTMLElement);
    const target = args.target as HTMLElement;
    ensureQuickInfoArrow(popup);

    const positionArrow = () => updateQuickInfoArrow(popup, target);

    // Syncfusion positions the popup after popupOpen; defer until layout is final.
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        positionArrow();
        window.setTimeout(positionArrow, 0);
      });
    });
  };

  const handleEventRendered = (args: EventRenderedArgs) => {
    const visit = args.data as ScheduleVisit | undefined;
    if (!visit || !args.element) return;

    const renderedView = normalizeScheduleView(
      scheduleRef.current?.currentView as string | undefined,
    ) ?? currentView;

    const formatAppointmentTime = (date: Date) =>
      formatDate(date, { hour: "numeric", minute: "2-digit", hour12: true });

    if (renderedView === "Month") {
      scheduleMonthViewAppointmentRender(args.element, visit, formatAppointmentTime);
    } else {
      scheduleWeekDayViewAppointmentRender(args.element, visit, formatAppointmentTime);
    }

    if (visit.IsCompleted) {
      args.element.classList.add("calendar-event-completed");
    }
  };

  const getContextMenuPosition = (args: CellClickEventArgs) => {
    const event = (args as { event?: MouseEvent | TouchEvent }).event;
    const element = (args as { element?: HTMLElement }).element;
    let left = element?.getBoundingClientRect().left ?? window.innerWidth / 2;
    let top = element?.getBoundingClientRect().top ?? window.innerHeight / 2;

    if (event && "clientX" in event) {
      left = event.clientX;
      top = event.clientY;
    } else if (event && "changedTouches" in event && event.changedTouches[0]) {
      left = event.changedTouches[0].clientX;
      top = event.changedTouches[0].clientY;
    }

    return {
      left: Math.min(Math.max(left, 12), window.innerWidth - 328),
      top: Math.min(Math.max(top, 12), window.innerHeight - 360),
    };
  };

  const handleCellClick = (args: CellClickEventArgs) => {
    args.cancel = true;

    const position = getContextMenuPosition(args);
    setContextMenu({
      date: new Date(args.startTime),
      left: position.left,
      top: position.top,
    });
  };

  const handleNodeDragStart = () => {
    scheduleRef.current?.closeQuickInfoPopup();
  };

  const handleNodeDragging = (args: DragAndDropEventArgs) => {
    const target = args.target as HTMLElement | null;
    const isOverScheduleCell = Boolean(
      target?.closest(".calendar-schedule .e-work-cells, .calendar-schedule .e-all-day-cells"),
    );

    if (!isOverScheduleCell) return;

    args.dropIndicator = "e-drop-in";
    document.body.style.cursor = "";
  };

  const handleNodeDragStop = (args: DragAndDropEventArgs) => {
    args.cancel = true;

    const schedule = scheduleRef.current;
    const target = args.target as HTMLElement | null;
    const cell = target?.closest(".e-work-cells, .e-all-day-cells") as
      | HTMLElement
      | null;

    if (!schedule || !cell) return;

    const draggedId = Number(
      (args.draggedNodeData.Id as number | string | undefined) ??
        (args.draggedNodeData.id as number | string | undefined),
    );
    const unscheduledVisit = unscheduledVisits.find((visit) => visit.Id === draggedId);

    if (!unscheduledVisit) return;

    const cellDetails = schedule.getCellDetails(cell) as CellClickEventArgs;
    const isMonthDrop = schedule.currentView === "Month";
    const startTime = new Date(cellDetails.startTime);
    const endTime =
      unscheduledVisit.IsAllDay || isMonthDrop
        ? new Date(cellDetails.endTime)
        : addMinutes(startTime, unscheduledVisit.DurationInMinutes);

    schedule.addEvent({
      Id: unscheduledVisit.Id,
      Subject: unscheduledVisit.Subject,
      StartTime: startTime,
      EndTime: endTime,
      IsAllDay: unscheduledVisit.IsAllDay || isMonthDrop,
      Description: unscheduledVisit.Description,
    });

    setUnscheduledVisits((currentVisits) =>
      currentVisits.filter((visit) => visit.Id !== unscheduledVisit.Id),
    );
  };

  const renderMonthAppointmentTemplate = (data: Record<string, unknown>) => {
    const visit = data as unknown as ScheduleVisit;
    const timeLabel = formatDate(visit.StartTime, {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });

    return (
      <div className="calendar-month-appointment__content">
        <div className="calendar-month-appointment__line">{visit.Subject}</div>
        <div className="calendar-month-appointment__line">
          {formatEventCardSecondaryLine(timeLabel, visit.RequesterName)}
        </div>
      </div>
    );
  };

  const renderUnscheduledVisit = (data: Record<string, unknown>) => {
    const visit = data as unknown as UnscheduledVisit;

    return (
      <div className="calendar-unscheduled-card">
        <div className="min-w-0 flex-1">
          <div className="truncate text-xs font-medium text-[#111827]">
            {visit.Subject}
          </div>
          <div className="mt-1 flex items-center gap-1 text-[10px] font-normal text-[#6B7280]">
            <FiUser className="h-3 w-3 shrink-0" aria-hidden />
            <span className="truncate">{visit.AssigneeName}</span>
          </div>
        </div>
        <button
          type="button"
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[#111827] hover:bg-[#F3F4F6]"
          aria-label={formatMessage({ id: "calendar.toolbar.moreActions" })}
        >
          <FiMoreHorizontal className="h-4 w-4" aria-hidden />
        </button>
      </div>
    );
  };

  const closeContextMenu = () => {
    setContextMenu(null);
  };

  const showContextMenuDateInDayView = () => {
    if (!contextMenu) return;
    setSelectedDate(contextMenu.date);
    setCurrentView("Day");
    closeContextMenu();
  };

  const openCalendarEventEditor = () => {
    if (!contextMenu) return;

    const isMonthCell = currentView === "Month";
    scheduleRef.current?.openEditor(
      {
        StartTime: contextMenu.date,
        EndTime: isMonthCell ? addDays(contextMenu.date, 1) : addMinutes(contextMenu.date, 60),
        IsAllDay: isMonthCell,
      },
      "Add",
    );
    closeContextMenu();
  };

  const renderQuickInfoHeader = (data: Record<string, unknown>) => {
    const visit = parseScheduleVisitFromQuickInfo(data);

    return (
      <div className="calendar-quick-info-header">
        <div className="calendar-quick-info-header__title">{visit.Subject}</div>
        <div className="calendar-quick-info-header__actions">
          <button
            type="button"
            className="calendar-quick-info-header__icon"
            aria-label="Edit"
          >
            <FiEdit className="h-5 w-5" aria-hidden />
          </button>
          <button
            type="button"
            className="calendar-quick-info-header__icon"
            aria-label="Info"
          >
            <FiInfo className="h-5 w-5" aria-hidden />
          </button>
        </div>
      </div>
    );
  };

  const renderQuickInfoContent = (data: Record<string, unknown>) => {
    const visit = parseScheduleVisitFromQuickInfo(data);

    return (
      <div className="calendar-quick-info-content">
        <div className="calendar-quick-info-completed">
          <SyncfusionCheckbox
            checked={Boolean(visit.IsCompleted)}
            label="Completed"
            className="calendar-quick-info-completed-checkbox"
            enableRtl={isRtl}
          />
        </div>

        <div className="calendar-quick-info-section">
          <div className="calendar-quick-info-section-label">Details</div>
          {visit.RequesterName ? (
            <div className="calendar-quick-info-section-value calendar-quick-info-section-value--strong">
              {visit.RequesterName}
            </div>
          ) : null}
          {visit.DetailsMessage ? (
            <div className="calendar-quick-info-section-value">
              {visit.DetailsMessage}
            </div>
          ) : null}
        </div>

        <div className="calendar-quick-info-section">
          <div className="calendar-quick-info-section-label">Starts</div>
          <div className="calendar-quick-info-section-value">
            {formatQuickInfoDateTime(visit.StartTime, formatDate)}
          </div>
        </div>

        <div className="calendar-quick-info-section">
          <div className="calendar-quick-info-section-label">Ends</div>
          <div className="calendar-quick-info-section-value">
            {formatQuickInfoDateTime(visit.EndTime, formatDate)}
          </div>
        </div>

        {visit.Assignees?.length ? (
          <div className="calendar-quick-info-section">
            <div className="calendar-quick-info-section-label">Assigned to</div>
            {visit.Assignees.map((assignee) => (
              <div key={assignee} className="calendar-quick-info-assignee">
                <FiUser className="h-4 w-4 shrink-0" aria-hidden />
                <span>{assignee}</span>
              </div>
            ))}
          </div>
        ) : null}

        {visit.Location ? (
          <div className="calendar-quick-info-section">
            <div className="calendar-quick-info-section-label">Location</div>
            <div className="calendar-quick-info-section-value">{visit.Location}</div>
          </div>
        ) : null}
      </div>
    );
  };

  const renderQuickInfoFooter = () => null;

  const contextMenuActions = [
    {
      id: "new-job",
      label: formatMessage({ id: "calendar.context.newJob" }),
      icon: FiTool,
      onClick: closeContextMenu,
    },
    {
      id: "new-request",
      label: formatMessage({ id: "calendar.context.newRequest" }),
      icon: FiBriefcase,
      onClick: closeContextMenu,
    },
    {
      id: "new-task",
      label: formatMessage({ id: "calendar.context.newTask" }),
      icon: FiCheckSquare,
      onClick: closeContextMenu,
    },
    {
      id: "new-calendar-event",
      label: formatMessage({ id: "calendar.context.newCalendarEvent" }),
      icon: FiCalendar,
      onClick: openCalendarEventEditor,
    },
    {
      id: "show-day-view",
      label: formatMessage({ id: "calendar.context.showDayView" }),
      icon: FiList,
      onClick: showContextMenuDateInDayView,
      separated: true,
    },
    {
      id: "show-map-view",
      label: formatMessage({ id: "calendar.context.showMapView" }),
      icon: FiMapPin,
      onClick: closeContextMenu,
    },
  ];

  return (
    <div
      className="flex min-h-full flex-col bg-[#EEEEEE] p-4 md:p-6"
      dir={isRtl ? "rtl" : "ltr"}
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <h1 className="text-xl font-semibold text-[#111827]">
          {formatMessage({ id: "calendar.title" })}
        </h1>

        <div className="flex items-center gap-2">
          <button
            type="button"
            className="h-8 rounded-lg border border-[#D1D5DB] bg-white px-3 text-xs font-medium text-[#111827] shadow-sm"
          >
            {formatMessage({ id: "calendar.toolbar.filter" })}
          </button>
          <button
            type="button"
            className="h-8 rounded-lg border border-[#D1D5DB] bg-white px-3 text-xs font-medium text-[#111827] shadow-sm"
            onClick={() => setShowUnscheduled((value) => !value)}
          >
            {toggleLabel}
          </button>
          <button
            type="button"
            className="h-8 rounded-lg border border-[#D1D5DB] bg-white px-3 text-xs font-medium text-[#111827] shadow-sm"
          >
            {formatMessage({ id: "calendar.toolbar.moreActions" })}
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 rounded-2xl bg-[#EEEEEE]">
        <div className="flex h-full min-h-[760px] gap-3">
          <div className="calendar-schedule-host min-w-0 flex-1 rounded-2xl bg-white shadow-sm">
            <ScheduleComponent
              key={`${syncfusionLocale}-${preferences.day_view_orientation}-${preferences.appointment_layout}`}
              ref={scheduleRef}
              cssClass={scheduleCssClass}
              width="100%"
              height="100%"
              locale={syncfusionLocale}
              enableRtl={isRtl}
              currentView={scheduleCurrentView}
              selectedDate={selectedDate}
              firstDayOfWeek={0}
              rowAutoHeight={true}
              workDays={[0, 1, 2, 3, 4]}
              showWeekend={preferences.show_weekends}
              group={{ enableCompactView: preferences.appointment_layout === "stacked" }}
              allowDragAndDrop={true}
              allowResizing={true}
              eventSettings={{ dataSource: scheduledVisits }}
              quickInfoTemplates={{
                templateType: "Event",
                header: renderQuickInfoHeader,
                content: renderQuickInfoContent,
                footer: renderQuickInfoFooter,
              }}
              eventRendered={handleEventRendered}
              actionBegin={handleActionBegin}
              actionComplete={handleActionComplete}
              navigating={handleNavigating}
              popupOpen={handlePopupOpen}
              cellClick={handleCellClick}
            >
              <ViewsDirective>
                <ViewDirective option={dayViewOption} />
                <ViewDirective option="Week" />
                <ViewDirective
                  option="Month"
                  eventTemplate={renderMonthAppointmentTemplate}
                />
              </ViewsDirective>
              <Inject services={scheduleServices} />
            </ScheduleComponent>
          </div>

          {showUnscheduled ? (
            <aside className="calendar-unscheduled-panel min-w-[312px] shrink-0 overflow-hidden rounded-2xl bg-white shadow-sm">
              <h2 className="flex h-11 items-center border-b border-[#E5E7EB] bg-[#F9FAFB] px-5 text-sm font-medium text-[#111827]">
                {formatMessage({ id: "calendar.unscheduled.title" })}
              </h2>

              <div className="calendar-unscheduled-list p-3">
                <TreeViewComponent
                  locale={syncfusionLocale}
                  enableRtl={isRtl}
                  fields={{ dataSource: unscheduledVisits, id: "Id", text: "Subject" }}
                  cssClass="calendar-unscheduled-tree"
                  allowDragAndDrop={true}
                  nodeTemplate={renderUnscheduledVisit}
                  nodeDragStart={handleNodeDragStart}
                  nodeDragging={handleNodeDragging}
                  nodeDragStop={handleNodeDragStop}
                />

                {!unscheduledVisits.length ? (
                  <p className="mt-4 text-xs text-[#6B7280]">
                    {isRtl
                      ? "تمت جدولة جميع الزيارات التجريبية."
                      : "All mock visits are scheduled."}
                  </p>
                ) : null}
              </div>
            </aside>
          ) : null}
        </div>
      </div>

      {contextMenu ? (
        <div
          ref={contextMenuRef}
          className="calendar-cell-context-menu"
          style={{ left: contextMenu.left, top: contextMenu.top }}
          role="menu"
        >
          <div className="px-4 pb-3 pt-4 text-sm font-medium text-[#6B7280]">
            {formatMessage(
              { id: "calendar.context.addToDate" },
              {
                date: formatDate(contextMenu.date, {
                  month: "long",
                  day: "numeric",
                }),
              },
            )}
          </div>

          {contextMenuActions.map((action) => {
            const Icon = action.icon;

            return (
              <button
                key={action.id}
                type="button"
                className={`calendar-cell-context-menu-item ${
                  action.separated ? "calendar-cell-context-menu-item-separated" : ""
                }`}
                onClick={action.onClick}
                role="menuitem"
              >
                <Icon className="h-5 w-5 shrink-0" aria-hidden />
                <span>{action.label}</span>
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
