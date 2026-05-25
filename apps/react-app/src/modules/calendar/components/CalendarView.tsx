import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useIntl } from "react-intl";
import {
  ScheduleComponent,
  ViewsDirective,
  ViewDirective,
  Day,
  Week,
  Month,
  Agenda,
  DragAndDrop,
  Resize,
  Inject,
  TimelineViews,
  type ActionEventArgs,
  type CellClickEventArgs,
  type DragEventArgs,
  type EventRenderedArgs,
  type NavigatingEventArgs,
  type RenderCellEventArgs,
} from "@syncfusion/ej2-react-schedule";
import type { PopupOpenEventArgs } from "@syncfusion/ej2-schedule";
import { TreeViewComponent } from "@syncfusion/ej2-react-navigations";
import type { DragAndDropEventArgs } from "@syncfusion/ej2-navigations";
import { SyncfusionCheckbox } from "@jadwalh-field/ui";
import {
  FiBriefcase,
  FiCalendar,
  FiCheckSquare,
  FiEye,
  FiEyeOff,
  FiEdit,
  FiFilter,
  FiInfo,
  FiList,
  FiMapPin,
  FiMoreHorizontal,
  FiTool,
  FiUser,
} from "react-icons/fi";
import {
  useGetCalendarEvents,
  useUpdateCalendarEvent,
} from "@/services/calendar-events-service";
import type { CalendarPreferences, DayViewOrientation, ScheduleVisit, UnscheduledVisit } from "../types";
import type { ColorRule } from "@/modules/settings/components/calendar/types";
import {
  apiEventToScheduleVisit,
  apiEventToUnscheduledVisit,
  scheduleVisitToUpdatePayload,
  unscheduledVisitToScheduleVisit,
} from "../utils/calendar-events-mapper";
import {
  buildVisibleRange,
  resolveVisibleRangeFromSchedule,
} from "../utils/calendar-visible-range";
import {
  applyEventColorStyles,
  clearEventColorStyles,
  matchEventColorRule,
} from "../utils/color-rules";

interface CalendarViewProps {
  preferences: CalendarPreferences;
  colorRules: ColorRule[];
}

type ScheduleView = "Day" | "Week" | "Month" | "List";

interface CalendarContextMenuState {
  date: Date;
  left: number;
  top: number;
}

interface DragPreview {
  title: string;
  subtitle?: string;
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

function visitDayKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function buildEventCountByDay(visits: ScheduleVisit[]): Map<string, number> {
  const counts = new Map<string, number>();

  visits.forEach((visit) => {
    const key = visitDayKey(new Date(visit.StartTime));
    counts.set(key, (counts.get(key) ?? 0) + 1);
  });

  return counts;
}

function appendMonthDayEventCount(
  dateHeader: Element,
  count: number,
  isRtl: boolean,
): void {
  dateHeader.querySelector(".calendar-day-event-count")?.remove();

  if (count <= 0) return;

  const visitLabel = isRtl
    ? count === 1
      ? "زيارة"
      : "زيارات"
    : count === 1
      ? "visit"
      : "visits";

  const badge = document.createElement("span");
  badge.className = "calendar-day-event-count";
  badge.textContent = `${count} ${visitLabel}`;
  badge.setAttribute("aria-hidden", "true");
  dateHeader.appendChild(badge);
}

function getPointerClientPosition(
  event?: MouseEvent | TouchEvent,
): { x: number; y: number } | null {
  if (!event) return null;

  if ("clientX" in event) {
    return { x: event.clientX, y: event.clientY };
  }

  if ("touches" in event && event.touches[0]) {
    return {
      x: event.touches[0].clientX,
      y: event.touches[0].clientY,
    };
  }

  if ("changedTouches" in event && event.changedTouches[0]) {
    return {
      x: event.changedTouches[0].clientX,
      y: event.changedTouches[0].clientY,
    };
  }

  return null;
}

function isPointerOverElement(
  element: HTMLElement | null,
  event?: MouseEvent | TouchEvent,
): boolean {
  if (!element || !event) return false;

  const position = getPointerClientPosition(event);
  if (!position) return false;

  const rect = element.getBoundingClientRect();
  return (
    position.x >= rect.left &&
    position.x <= rect.right &&
    position.y >= rect.top &&
    position.y <= rect.bottom
  );
}

function isScheduleView(value: string | undefined): value is ScheduleView {
  return value === "Day" || value === "Week" || value === "Month" || value === "List";
}

function normalizeScheduleView(view: string | undefined): ScheduleView | undefined {
  if (view === "TimelineDay") return "Day";
  if (view === "Agenda") return "List";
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
  if (view === "List") {
    return "Agenda";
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
  const subjectElement = element.querySelector(".e-subject");
  const timeElement = element.querySelector(".e-time");

  if (subjectElement) {
    subjectElement.textContent = visit.Subject;
  }

  if (!timeElement) return;

  const timeLabel = formatAppointmentTime(visit.StartTime);
  timeElement.textContent = formatEventCardSecondaryLine(timeLabel, visit.RequesterName);
}

function removePresetEventColorClasses(element: HTMLElement): void {
  element.classList.forEach((className) => {
    if (className.startsWith("calendar-event-color-") && className !== "calendar-event-color-custom") {
      element.classList.remove(className);
    }
  });
}

function resolveEventColorTarget(
  element: HTMLElement,
  renderedView: ScheduleView,
): HTMLElement {
  if (renderedView === "Month") {
    return (
      element.querySelector(".e-appointment-details") ??
      element
    ) as HTMLElement;
  }

  if (renderedView === "List") {
    return (
      (element.classList.contains("e-appointment") ? element : null) ??
      element.querySelector(".e-appointment") ??
      element
    ) as HTMLElement;
  }

  return element;
}

function clearEventColorClasses(element: HTMLElement): void {
  removePresetEventColorClasses(element);
  element.classList.remove("calendar-event-color-custom");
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

export function CalendarView({ preferences, colorRules }: CalendarViewProps) {
  const { formatDate, formatMessage, locale } = useIntl();
  const scheduleRef = useRef<ScheduleComponent | null>(null);
  const unscheduledPanelRef = useRef<HTMLElement | null>(null);
  const contextMenuRef = useRef<HTMLDivElement | null>(null);
  const dragPreviewElementRef = useRef<HTMLDivElement | null>(null);
  const initialDate = useMemo(() => startOfDay(new Date()), []);
  const [currentView, setCurrentView] = useState<ScheduleView>("Month");
  const [selectedDate, setSelectedDate] = useState(initialDate);
  const [dateRange, setDateRange] = useState(() =>
    buildVisibleRange("Month", initialDate),
  );
  const [showUnscheduled, setShowUnscheduled] = useState(true);
  const [isUnscheduledDropActive, setIsUnscheduledDropActive] = useState(false);
  const [dragPreview, setDragPreview] = useState<DragPreview | null>(null);
  const [contextMenu, setContextMenu] = useState<CalendarContextMenuState | null>(null);
  const updateCalendarEvent = useUpdateCalendarEvent();
  const {
    data: calendarEventsData,
    isLoading: isCalendarEventsLoading,
    isFetching: isCalendarEventsFetching,
  } = useGetCalendarEvents(dateRange);
  const scheduledVisits = useMemo(
    () => (calendarEventsData?.events ?? []).map(apiEventToScheduleVisit),
    [calendarEventsData],
  );
  const unscheduledVisits = useMemo(
    () => (calendarEventsData?.unscheduled ?? []).map(apiEventToUnscheduledVisit),
    [calendarEventsData],
  );
  const syncVisibleRange = useCallback(() => {
    const viewDates = scheduleRef.current?.getCurrentViewDates?.();
    setDateRange(
      resolveVisibleRangeFromSchedule(currentView, selectedDate, viewDates),
    );
  }, [currentView, selectedDate]);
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
        ? [Day, Week, Month, Agenda, Resize, DragAndDrop, TimelineViews]
        : [Day, Week, Month, Agenda, Resize, DragAndDrop],
    [preferences.day_view_orientation],
  );
  const eventCountByDay = useMemo(
    () => buildEventCountByDay(scheduledVisits),
    [scheduledVisits],
  );
  const sortedColorRules = useMemo(
    () => [...colorRules].sort((a, b) => a.sort_order - b.sort_order),
    [colorRules],
  );
  const isCalendarLoading = isCalendarEventsLoading || isCalendarEventsFetching;

  useEffect(() => {
    syncVisibleRange();
  }, [syncVisibleRange]);

  useEffect(() => {
    if (!dragPreview) return;

    const handlePointerMove = (event: PointerEvent | MouseEvent | TouchEvent) => {
      const pointerEvent = event as MouseEvent | TouchEvent;
      const pointerPosition = getPointerClientPosition(pointerEvent);
      if (!pointerPosition) return;

      const previewElement = dragPreviewElementRef.current;
      if (previewElement) {
        previewElement.style.transform = `translate3d(${pointerPosition.x}px, ${pointerPosition.y}px, 0)`;
      }
    };

    document.addEventListener("pointermove", handlePointerMove, { passive: true });
    document.addEventListener("touchmove", handlePointerMove, { passive: true });
    document.addEventListener("dragover", handlePointerMove, { passive: true });

    return () => {
      document.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("touchmove", handlePointerMove);
      document.removeEventListener("dragover", handlePointerMove);
    };
  }, [dragPreview]);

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

  useEffect(() => {
    if (currentView !== "Month") return;

    const schedule = scheduleRef.current;
    const scheduleElement = schedule?.element;
    if (!schedule || !scheduleElement) return;

    scheduleElement
      .querySelectorAll(".e-month-view .e-work-cells .e-date-header")
      .forEach((dateHeader) => {
        const cell = dateHeader.closest(".e-work-cells") as HTMLElement | null;
        if (!cell) return;

        const cellDetails = schedule.getCellDetails(cell);
        if (!cellDetails?.startTime) {
          appendMonthDayEventCount(dateHeader, 0, isRtl);
          return;
        }

        const count =
          eventCountByDay.get(visitDayKey(new Date(cellDetails.startTime))) ?? 0;
        appendMonthDayEventCount(dateHeader, count, isRtl);
      });
  }, [currentView, eventCountByDay, isRtl, scheduledVisits, selectedDate, syncfusionLocale]);

  const handleRenderCell = (args: RenderCellEventArgs) => {
    if (currentView !== "Month") return;
    if (args.elementType !== "monthDay" && args.elementType !== "monthCells") return;

    const dateHeader =
      args.elementType === "monthDay"
        ? args.element
        : args.element.querySelector(".e-date-header");

    if (!dateHeader) return;

    const count = eventCountByDay.get(visitDayKey(args.date)) ?? 0;
    appendMonthDayEventCount(dateHeader, count, isRtl);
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

    if (args.requestType === "eventCreate" || args.requestType === "eventRemove") {
      args.cancel = true;
    }
  };

  const handleActionComplete = (args: ActionEventArgs) => {
    const changedRecords = (args.changedRecords ?? []) as ScheduleVisit[];

    changedRecords.forEach((visit) => {
      updateCalendarEvent.mutate(
        scheduleVisitToUpdatePayload(visit, {
          is_schedule_later: false,
          is_any_time: Boolean(visit.IsAllDay),
        }),
      );
    });
  };

  const handleNavigating = (args: NavigatingEventArgs) => {
    if (args.currentDate) {
      setSelectedDate(new Date(args.currentDate));
    }

    const normalizedView = normalizeScheduleView(args.currentView);
    if (normalizedView) {
      setCurrentView(normalizedView);
    }

    requestAnimationFrame(() => {
      syncVisibleRange();
    });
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
    } else if (renderedView === "List") {
      // Keep Syncfusion's default agenda row rendering for list view.
    } else {
      scheduleWeekDayViewAppointmentRender(args.element, visit, formatAppointmentTime);
    }

    if (visit.IsCompleted) {
      args.element.classList.add("calendar-event-completed");
    }

    const matchedRule = matchEventColorRule(visit, sortedColorRules);
    const colorTarget = resolveEventColorTarget(args.element, renderedView);
    clearEventColorClasses(colorTarget);

    if (matchedRule) {
      colorTarget.classList.add("calendar-event-color-custom");
      applyEventColorStyles(colorTarget, matchedRule.color);
      return;
    }

    clearEventColorStyles(colorTarget);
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
      left: Math.min(Math.max(left, 12), window.innerWidth - 246),
      top: Math.min(Math.max(top, 12), window.innerHeight - 280),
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

  const handleNodeDragStart = (args: DragAndDropEventArgs) => {
    scheduleRef.current?.closeQuickInfoPopup();

    const draggedId = Number(
      (args.draggedNodeData?.Id as number | string | undefined) ??
        (args.draggedNodeData?.id as number | string | undefined),
    );
    const visit = unscheduledVisits.find((item) => item.Id === draggedId);
    if (!visit) return;

    setDragPreview({
      title: visit.Subject,
      subtitle: visit.AssigneeName,
    });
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

  const isDropOverUnscheduledPanel = (args: DragEventArgs) => {
    const target = args.target as HTMLElement | null;
    const pointerEvent = args.event as MouseEvent | TouchEvent | undefined;

    return (
      Boolean(target?.closest(".calendar-unscheduled-panel")) ||
      isPointerOverElement(unscheduledPanelRef.current, pointerEvent)
    );
  };

  const handleEventDragStart = (args: DragEventArgs) => {
    scheduleRef.current?.closeQuickInfoPopup();

    const visit = args.data as ScheduleVisit | undefined;
    if (!visit) return;

    const subtitle =
      visit.Assignees?.[0] ??
      visit.RequesterName ??
      formatDate(visit.StartTime, {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      });

    setDragPreview({
      title: visit.Subject,
      subtitle,
    });
  };

  const handleEventDragging = (args: DragEventArgs) => {
    setIsUnscheduledDropActive(isDropOverUnscheduledPanel(args));
  };

  const handleEventDragStop = (args: DragEventArgs) => {
    setIsUnscheduledDropActive(false);
    setDragPreview(null);

    if (!isDropOverUnscheduledPanel(args)) return;

    const scheduledVisit = args.data as ScheduleVisit | undefined;

    if (!scheduledVisit?.Id) return;

    args.cancel = true;

    updateCalendarEvent.mutate(
      scheduleVisitToUpdatePayload(scheduledVisit, {
        is_schedule_later: true,
        is_any_time: false,
      }),
    );
  };

  const handleNodeDragStop = (args: DragAndDropEventArgs) => {
    args.cancel = true;
    setDragPreview(null);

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
    const isAllDayRowDrop = cell.classList.contains("e-all-day-cells");
    let startTime = new Date(cellDetails.startTime);
    let endTime: Date;
    let isAllDay: boolean;

    if (isMonthDrop) {
      startTime = setTime(startOfDay(startTime), 9, 0);
      endTime = addMinutes(startTime, unscheduledVisit.DurationInMinutes);
      isAllDay = false;
    } else if (isAllDayRowDrop) {
      endTime = new Date(cellDetails.endTime);
      isAllDay = true;
    } else {
      endTime = addMinutes(startTime, unscheduledVisit.DurationInMinutes);
      isAllDay = false;
    }

    const scheduledVisit = unscheduledVisitToScheduleVisit(
      unscheduledVisit,
      startTime,
      endTime,
      isAllDay,
    );

    updateCalendarEvent.mutate(
      scheduleVisitToUpdatePayload(scheduledVisit, {
        is_schedule_later: false,
        is_any_time: isMonthDrop || isAllDay,
      }),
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
            className="flex h-8 items-center gap-2 rounded-lg border border-[#D1D5DB] bg-white px-3 text-xs font-medium text-[#111827] shadow-sm"
          >
            <FiFilter className="h-4 w-4 shrink-0" aria-hidden />
            {formatMessage({ id: "calendar.toolbar.filter" })}
          </button>
          <button
            type="button"
            className="flex h-8 items-center gap-2 rounded-lg border border-[#D1D5DB] bg-white px-3 text-xs font-medium text-[#111827] shadow-sm"
          >
            <FiMoreHorizontal className="h-4 w-4 shrink-0" aria-hidden />
            {formatMessage({ id: "calendar.toolbar.moreActions" })}
          </button>
          <button
            type="button"
            className="flex h-8 items-center gap-2 rounded-lg border border-[#D1D5DB] bg-white px-3 text-xs font-medium text-[#111827] shadow-sm"
            onClick={() => setShowUnscheduled((value) => !value)}
          >
            {showUnscheduled ? (
              <FiEyeOff className="h-4 w-4 shrink-0" aria-hidden />
            ) : (
              <FiEye className="h-4 w-4 shrink-0" aria-hidden />
            )}
            {toggleLabel}
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 rounded-2xl bg-[#EEEEEE]">
        <div className="flex h-full min-h-[760px] gap-3">
          <div className="calendar-schedule-host relative min-w-0 flex-1 rounded-2xl bg-white shadow-sm">
            {isCalendarLoading ? (
              <div className="absolute inset-0 z-10 flex items-center justify-center rounded-2xl bg-white/70">
                <span className="text-sm text-[#6B7280]">
                  {isRtl ? "جاري تحميل الأحداث..." : "Loading events..."}
                </span>
              </div>
            ) : null}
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
              dragStart={handleEventDragStart}
              drag={handleEventDragging}
              dragStop={handleEventDragStop}
              navigating={handleNavigating}
              popupOpen={handlePopupOpen}
              cellClick={handleCellClick}
              renderCell={handleRenderCell}
            >
              <ViewsDirective>
                <ViewDirective option={dayViewOption} />
                <ViewDirective option="Week" />
                <ViewDirective
                  option="Month"
                  eventTemplate={renderMonthAppointmentTemplate}
                />
                <ViewDirective option="Agenda" displayName={isRtl ? "قائمة" : "List"} />
              </ViewsDirective>
              <Inject services={scheduleServices} />
            </ScheduleComponent>
          </div>

          {showUnscheduled ? (
            <aside
              ref={unscheduledPanelRef}
              className={`calendar-unscheduled-panel min-w-[312px] shrink-0 overflow-hidden rounded-2xl bg-white shadow-sm${
                isUnscheduledDropActive ? " calendar-unscheduled-panel--drop-active" : ""
              }`}
            >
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
                      ? "لا توجد زيارات غير مجدولة."
                      : "No unscheduled visits."}
                  </p>
                ) : null}
              </div>
            </aside>
          ) : null}
        </div>
      </div>

      {dragPreview
        ? createPortal(
            <div
              ref={dragPreviewElementRef}
              className="calendar-event-drag-preview"
              style={{ transform: "translate3d(-9999px, -9999px, 0)" }}
              aria-hidden
            >
              <div className="calendar-event-drag-preview__card">
                <div className="calendar-event-drag-preview__title">
                  {dragPreview.title}
                </div>
                {dragPreview.subtitle ? (
                  <div className="calendar-event-drag-preview__subtitle">
                    <FiUser className="h-3 w-3 shrink-0" aria-hidden />
                    <span className="truncate">{dragPreview.subtitle}</span>
                  </div>
                ) : null}
              </div>
            </div>,
            document.body,
          )
        : null}

      {contextMenu ? (
        <div
          ref={contextMenuRef}
          className="calendar-cell-context-menu"
          style={{ left: contextMenu.left, top: contextMenu.top }}
          role="menu"
        >
          <div className="px-4 pb-2 pt-3 text-[14px] font-medium text-[#6B7280]">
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
