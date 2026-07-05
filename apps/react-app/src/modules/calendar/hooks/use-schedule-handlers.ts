import { useCallback, useRef } from "react";
import type {
  ScheduleComponent,
  ActionEventArgs,
  CellClickEventArgs,
  DragEventArgs,
  EventRenderedArgs,
  NavigatingEventArgs,
  RenderCellEventArgs,
} from "@syncfusion/ej2-react-schedule";
import type { PopupOpenEventArgs } from "@syncfusion/ej2-schedule";
import type { DragAndDropEventArgs } from "@syncfusion/ej2-navigations";
import type { IntlShape } from "react-intl";
import {
  hasEventSubject,
  resolveUnscheduledDropDurationMinutes,
  scheduleVisitToUpdatePayload,
  unscheduledVisitToScheduleVisit,
  reminderToUpdatePayload,
  formatDateKey,
  formatTimeKey,
} from "../utils/calendar-events-mapper";
import {
  clearEventColorClasses,
  INVOICE_REMINDER_EVENT_CLASS,
  INVOICE_REMINDER_COMPLETED_CLASS,
  resolveEventColorTarget,
  scheduleMonthViewAppointmentRender,
  scheduleWeekDayViewAppointmentRender,
  scheduleCompletedEventBadgeSync,
} from "../utils/appointment-dom";
import {
  ensureQuickInfoArrow,
  resolveQuickInfoPopup,
  updateQuickInfoArrow,
} from "../utils/quick-info-arrow";
import { isDropOverUnscheduledPanel, isOverScheduleCell } from "../utils/drop-targets";
import { getContextMenuPosition } from "../utils/context-menu-position";
import { normalizeScheduleView } from "../utils/schedule-view";
import { addMinutes, setTime, startOfDay } from "../utils/date-helpers";
import {
  appendMonthDayEventCount,
  resolveMonthDayEventCount,
  scheduleMonthDayEventCountSync,
} from "../utils/month-day-badge";
import { applyEventColorStyles, clearEventColorStyles, matchEventColorRule } from "../utils/color-rules";
import type { ColorRule } from "@/modules/settings/components/calendar/types";
import type {
  CompletedAppointmentsStyle,
  CalendarReminder,
  ScheduleVisit,
  UnscheduledVisit,
} from "../types";
import { isInvoiceReminderVisit } from "../types";
import { isCalendarDetailsModule, resolveScheduleVisitFromEventData } from "../utils/calendar-event-details";
import { isInvoiceReminderUnscheduledVisit } from "../types";
import type { ScheduleView } from "../utils/schedule-view";

export interface ScheduleHandlersConfig {
  scheduleRef: React.RefObject<ScheduleComponent | null>;
  unscheduledPanelRef: React.RefObject<HTMLElement | null>;
  currentView: ScheduleView;
  setCurrentView: (view: ScheduleView) => void;
  selectedDate: Date;
  setSelectedDate: (date: Date) => void;
  setDateRange: (range: { start_date: string; end_date: string }) => void;
  setDragPreview: (preview: { title: string; subtitle?: string } | null) => void;
  setIsUnscheduledDropActive: (active: boolean) => void;
  setContextMenu: (menu: { date: Date; left: number; top: number } | null) => void;
  onCellClickQuickCreate?: (date: Date, startTime: string | undefined, endTime: string | undefined, calendarView: string, left: number, top: number) => void;
  onInvoiceReminderClick?: (reminder: CalendarReminder, anchorLeft: number, anchorTop: number) => void;
  onInvoiceReminderEditClick?: (reminder: CalendarReminder) => void;
  onEventDetailsClick?: (visit: ScheduleVisit) => void;
  onNavigateToDayView?: (date: Date) => void;
  unscheduledVisits: UnscheduledVisit[];
  scheduledVisits: ScheduleVisit[];
  eventCountByDay: Map<string, number>;
  updateCalendarEvent: ReturnType<typeof import("@/services/calendar-events-service").useUpdateCalendarEvent>;
  updateReminder: ReturnType<typeof import("@/services/reminders-service").useUpdateReminder>;
  sortedColorRules: ColorRule[];
  isRtl: boolean;
  syncVisibleRange: () => void;
  formatDate: IntlShape["formatDate"];
  previousLabel: string;
  nextLabel: string;
  completedAppointmentsStyle: CompletedAppointmentsStyle;
}

export function useScheduleHandlers({
  scheduleRef,
  unscheduledPanelRef,
  currentView,
  setCurrentView,
  setSelectedDate,
  setDragPreview,
  setIsUnscheduledDropActive,
  setContextMenu,
  onCellClickQuickCreate,
  onInvoiceReminderClick,
  onInvoiceReminderEditClick,
  onEventDetailsClick,
  onNavigateToDayView,
  unscheduledVisits,
  scheduledVisits,
  eventCountByDay,
  updateCalendarEvent,
  updateReminder,
  sortedColorRules,
  isRtl,
  syncVisibleRange,
  formatDate,
  previousLabel,
  nextLabel,
  completedAppointmentsStyle,
}: ScheduleHandlersConfig) {
  const draggedEventRef = useRef<{
    Id: number;
    wasAllDay: boolean;
    durationMinutes: number;
  } | null>(null);
  const eventCountByDayRef = useRef(eventCountByDay);
  eventCountByDayRef.current = eventCountByDay;

  const openCalendarEventDetails = useCallback(
    (visit: ScheduleVisit | undefined) => {
      if (!visit || isInvoiceReminderVisit(visit)) return;
      if (!isCalendarDetailsModule(visit.Module)) return;
      scheduleRef.current?.closeQuickInfoPopup();
      onEventDetailsClick?.(visit);
    },
    [onEventDetailsClick, scheduleRef],
  );

  const bindCalendarDetailsClick = useCallback(
    (element: HTMLElement, visit: ScheduleVisit) => {
      if (element.dataset.calendarDetailsClickBound === "true") return;
      element.dataset.calendarDetailsClickBound = "true";
      element.style.cursor = "pointer";

      element.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        openCalendarEventDetails(visit);
      });
    },
    [openCalendarEventDetails],
  );

  const handleRenderCell = useCallback(
    (args: RenderCellEventArgs) => {
      if (currentView !== "Month") return;
      if (args.elementType !== "monthDay" && args.elementType !== "monthCells") return;

      const dateHeader =
        args.elementType === "monthDay"
          ? args.element
          : args.element.querySelector(".e-date-header");

      if (!dateHeader) return;

      const count = resolveMonthDayEventCount(
        scheduleRef.current,
        eventCountByDayRef.current,
        args.date,
      );
      appendMonthDayEventCount(dateHeader, count, isRtl);
    },
    [currentView, isRtl, scheduleRef],
  );

  const handleActionBegin = useCallback(
    (args: ActionEventArgs) => {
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
    },
    [previousLabel, nextLabel],
  );

  const handleActionComplete = useCallback(
    (args: ActionEventArgs) => {
      const changedRecords = (args.changedRecords ?? []) as ScheduleVisit[];

      changedRecords.forEach((visit) => {
        if (isInvoiceReminderVisit(visit) && visit.Reminder) {
          const reminder = visit.Reminder;
          const isAllDay = Boolean(visit.IsAllDay);
          // All-day EndTime is stored as midnight of the next day (Syncfusion
          // convention). Subtract 1ms to recover the correct calendar end-date.
          const payload = reminderToUpdatePayload(reminder, {
            start_date: formatDateKey(visit.StartTime),
            end_date: isAllDay
              ? formatDateKey(new Date(visit.EndTime.getTime() - 1))
              : formatDateKey(visit.EndTime),
            start_time: isAllDay ? null : formatTimeKey(visit.StartTime),
            end_time: isAllDay ? null : formatTimeKey(visit.EndTime),
            is_any_time: isAllDay,
            is_schedule_later: false,
          });
          updateReminder.mutate({ id: reminder.id, payload });
        } else {
          updateCalendarEvent.mutate(
            scheduleVisitToUpdatePayload(visit, {
              is_schedule_later: false,
              is_any_time: Boolean(visit.IsAllDay),
            }),
          );
        }
      });
    },
    [updateCalendarEvent, updateReminder],
  );

  const handleNavigating = useCallback(
    (args: NavigatingEventArgs) => {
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
    },
    [setSelectedDate, setCurrentView, syncVisibleRange],
  );

  const handlePopupOpen = useCallback((args: PopupOpenEventArgs) => {
    if (args.type === "Editor") {
      args.cancel = true;
      return;
    }

    const isEventPreviewPopup =
      args.type === "QuickInfo" || args.type === "ViewEventInfo";
    const isEventEditPopup = args.type === "EditEventInfo";

    if (isEventPreviewPopup || isEventEditPopup) {
      const visit = resolveScheduleVisitFromEventData(
        args.data as Record<string, unknown> | undefined,
        scheduledVisits,
      );
      if (visit && isInvoiceReminderVisit(visit) && visit.Reminder) {
        args.cancel = true;
        scheduleRef.current?.closeQuickInfoPopup();

        if (isEventEditPopup) {
          onInvoiceReminderEditClick?.(visit.Reminder);
          return;
        }

        const target = args.target as HTMLElement | undefined;
        const rect = target?.getBoundingClientRect();
        const anchorLeft = rect?.left ?? window.innerWidth / 2;
        const anchorTop = rect?.bottom ?? rect?.top ?? window.innerHeight / 2;

        onInvoiceReminderClick?.(visit.Reminder, anchorLeft, anchorTop);
        return;
      }

      if (visit && isCalendarDetailsModule(visit.Module)) {
        args.cancel = true;
        scheduleRef.current?.closeQuickInfoPopup();
        openCalendarEventDetails(visit);
        return;
      }
    }

    if (args.type !== "QuickInfo" || !args.element || !args.target) return;

    const popup = resolveQuickInfoPopup(args.element as HTMLElement);
    const target = args.target as HTMLElement;
    ensureQuickInfoArrow(popup);

    const positionArrow = () => updateQuickInfoArrow(popup, target);

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        positionArrow();
        window.setTimeout(positionArrow, 0);
      });
    });
  }, [
    openCalendarEventDetails,
    onInvoiceReminderClick,
    onInvoiceReminderEditClick,
    scheduledVisits,
    scheduleRef,
  ]);

  const handleEventRendered = useCallback(
    (args: EventRenderedArgs) => {
      const visit = args.data as ScheduleVisit | undefined;
      if (!visit || !args.element) return;

      const renderedView =
        normalizeScheduleView(scheduleRef.current?.currentView as string | undefined) ??
        currentView;

      const formatAppointmentTime = (date: Date) =>
        formatDate(date, {
          hour: "numeric",
          minute: "2-digit",
          hour12: true,
          numberingSystem: "latn",
        });

      if (renderedView === "Month") {
        scheduleMonthViewAppointmentRender(args.element, visit, formatAppointmentTime);
        scheduleMonthDayEventCountSync(
          scheduleRef.current,
          eventCountByDayRef.current,
          isRtl,
        );
      } else {
        scheduleWeekDayViewAppointmentRender(args.element, visit, formatAppointmentTime);
      }

      if (isInvoiceReminderVisit(visit)) {
        args.element.classList.add(INVOICE_REMINDER_EVENT_CLASS);
        args.element.classList.toggle(
          INVOICE_REMINDER_COMPLETED_CLASS,
          Boolean(visit.IsCompleted),
        );
        return;
      }

      const showGreyCompletedBadge =
        visit.IsCompleted && completedAppointmentsStyle === "grey_out";

      if (visit.IsCompleted) {
        args.element.classList.add("calendar-event-completed");
      } else {
        args.element.classList.remove("calendar-event-completed");
      }

      scheduleCompletedEventBadgeSync(
        args.element,
        renderedView,
        showGreyCompletedBadge,
      );

      const matchedRule = matchEventColorRule(visit, sortedColorRules);
      const colorTarget = resolveEventColorTarget(args.element, renderedView);
      clearEventColorClasses(colorTarget);

      if (matchedRule) {
        colorTarget.classList.add("calendar-event-color-custom");
        applyEventColorStyles(colorTarget, matchedRule.color, isRtl);
      } else {
        clearEventColorStyles(colorTarget);
      }

      if (!isInvoiceReminderVisit(visit) && isCalendarDetailsModule(visit.Module)) {
        bindCalendarDetailsClick(args.element, visit);
      }
    },
    [
      bindCalendarDetailsClick,
      completedAppointmentsStyle,
      currentView,
      formatDate,
      isRtl,
      scheduleRef,
      sortedColorRules,
    ],
  );

  const handleCellClick = useCallback(
    (args: CellClickEventArgs) => {
      args.cancel = true;

      const clickedDate = new Date(args.startTime);

      if (currentView === "Month" && onNavigateToDayView) {
        const event = (args as { event?: MouseEvent }).event;
        const target = event?.target as HTMLElement | undefined;
        if (target?.closest(".e-month-view .e-date-header")) {
          onNavigateToDayView(clickedDate);
          return;
        }
      }

      const position = getContextMenuPosition(args);

      if (onCellClickQuickCreate) {
        const isMonth = currentView === "Month";
        let startTimeStr: string | undefined;
        let endTimeStr: string | undefined;

        if (!isMonth && !args.isAllDay) {
          const pad = (n: number) => String(n).padStart(2, "0");
          startTimeStr = `${pad(clickedDate.getHours())}:${pad(clickedDate.getMinutes())}`;
          const rawEnd = (args as unknown as { endTime?: Date }).endTime;
          if (rawEnd) {
            const endDate = new Date(rawEnd);
            endTimeStr = `${pad(endDate.getHours())}:${pad(endDate.getMinutes())}`;
          } else {
            const endDate = addMinutes(clickedDate, 60);
            endTimeStr = `${pad(endDate.getHours())}:${pad(endDate.getMinutes())}`;
          }
        }

        onCellClickQuickCreate(
          clickedDate,
          startTimeStr,
          endTimeStr,
          currentView,
          position.left,
          position.top,
        );
      } else {
        setContextMenu({
          date: clickedDate,
          left: position.left,
          top: position.top,
        });
      }
    },
    [currentView, onCellClickQuickCreate, onNavigateToDayView, setContextMenu],
  );

  const handleNodeDragStart = useCallback(
    (args: DragAndDropEventArgs) => {
      scheduleRef.current?.closeQuickInfoPopup();

      const draggedId = Number(
        (args.draggedNodeData?.Id as number | string | undefined) ??
          (args.draggedNodeData?.id as number | string | undefined),
      );
      const visit = unscheduledVisits.find((item) => item.Id === draggedId);
      if (!visit) return;

      setDragPreview({
        title: hasEventSubject(visit.Subject) ? visit.Subject.trim() : "",
        subtitle: visit.AssigneeName,
      });
    },
    [scheduleRef, unscheduledVisits, setDragPreview],
  );

  const handleNodeDragging = useCallback((args: DragAndDropEventArgs) => {
    const target = args.target as HTMLElement | null;
    const isOverSchedule = isOverScheduleCell(target);

    if (!isOverSchedule) return;

    args.dropIndicator = "e-drop-in";
    document.body.style.cursor = "";
  }, []);

  const handleEventDragStart = useCallback(
    (args: DragEventArgs) => {
      scheduleRef.current?.closeQuickInfoPopup();

      const visit = args.data as ScheduleVisit | undefined;
      if (!visit) return;

      draggedEventRef.current = {
        Id: visit.Id,
        wasAllDay: Boolean(visit.IsAllDay),
        durationMinutes: resolveUnscheduledDropDurationMinutes(visit.DurationInMinutes),
      };

      const subtitle =
        visit.Assignees?.[0] ??
        visit.RequesterName ??
        formatDate(visit.StartTime, {
          hour: "numeric",
          minute: "2-digit",
          hour12: true,
          numberingSystem: "latn",
        });

      setDragPreview({
        title: hasEventSubject(visit.Subject) ? visit.Subject.trim() : "",
        subtitle,
      });
    },
    [scheduleRef, formatDate, setDragPreview],
  );

  const handleEventDragging = useCallback(
    (args: DragEventArgs) => {
      setIsUnscheduledDropActive(isDropOverUnscheduledPanel(args, unscheduledPanelRef));
    },
    [setIsUnscheduledDropActive, unscheduledPanelRef],
  );

  const handleEventDragStop = useCallback(
    (args: DragEventArgs) => {
      setIsUnscheduledDropActive(false);
      setDragPreview(null);

      const draggedEvent = draggedEventRef.current;
      draggedEventRef.current = null;

      if (isDropOverUnscheduledPanel(args, unscheduledPanelRef)) {
        const scheduledVisit = args.data as ScheduleVisit | undefined;

        if (!scheduledVisit?.Id) return;

        args.cancel = true;

        if (isInvoiceReminderVisit(scheduledVisit) && scheduledVisit.Reminder) {
          const payload = reminderToUpdatePayload(scheduledVisit.Reminder, {
            start_date: null,
            end_date: null,
            start_time: null,
            end_time: null,
            is_any_time: true,
            is_schedule_later: true,
          });
          updateReminder.mutate({ id: scheduledVisit.Reminder.id, payload });
        } else {
          updateCalendarEvent.mutate(
            scheduleVisitToUpdatePayload(scheduledVisit, {
              is_schedule_later: true,
              is_any_time: true,
              duration_in_hours: 1,
            }),
          );
        }
        return;
      }

      const schedule = scheduleRef.current;
      const target = args.target as HTMLElement | null;
      const cell = target?.closest(".e-work-cells") as HTMLElement | null;

      if (!schedule || !cell || !draggedEvent?.wasAllDay) return;

      const scheduledVisit = args.data as ScheduleVisit | undefined;
      if (!scheduledVisit?.Id || scheduledVisit.Id !== draggedEvent.Id) return;

      args.cancel = true;

      const cellDetails = schedule.getCellDetails(cell) as CellClickEventArgs;
      const startTime = new Date(cellDetails.startTime);
      const endTime = addMinutes(startTime, draggedEvent.durationMinutes);
      const updatedVisit: ScheduleVisit = {
        ...scheduledVisit,
        StartTime: startTime,
        EndTime: endTime,
        IsAllDay: false,
      };

      if (isInvoiceReminderVisit(updatedVisit) && updatedVisit.Reminder) {
        const payload = reminderToUpdatePayload(updatedVisit.Reminder, {
          start_date: formatDateKey(startTime),
          end_date: formatDateKey(endTime),
          start_time: formatTimeKey(startTime),
          end_time: formatTimeKey(endTime),
          is_any_time: false,
          is_schedule_later: false,
        });
        updateReminder.mutate({ id: updatedVisit.Reminder.id, payload });
      } else {
        updateCalendarEvent.mutate(
          scheduleVisitToUpdatePayload(updatedVisit, {
            is_schedule_later: false,
            is_any_time: false,
          }),
        );
      }
    },
    [
      scheduleRef,
      setIsUnscheduledDropActive,
      setDragPreview,
      unscheduledPanelRef,
      updateCalendarEvent,
      updateReminder,
    ],
  );

  const handleNodeDragStop = useCallback(
    (args: DragAndDropEventArgs) => {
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
      const durationMinutes = resolveUnscheduledDropDurationMinutes(
        unscheduledVisit.DurationInMinutes,
      );
      let startTime = new Date(cellDetails.startTime);
      let endTime: Date;
      let isAllDay: boolean;

      if (isMonthDrop) {
        startTime = setTime(startOfDay(startTime), 9, 0);
        endTime = addMinutes(startTime, durationMinutes);
        isAllDay = false;
      } else if (isAllDayRowDrop) {
        endTime = new Date(cellDetails.endTime);
        isAllDay = true;
      } else {
        endTime = addMinutes(startTime, durationMinutes);
        isAllDay = false;
      }

      const isAnyTime = isMonthDrop || isAllDay;

      if (
        isInvoiceReminderUnscheduledVisit(unscheduledVisit) &&
        unscheduledVisit.Reminder
      ) {
        const endDateForApi = isAllDay
          ? formatDateKey(new Date(endTime.getTime() - 1))
          : formatDateKey(endTime);

        updateReminder.mutate({
          id: unscheduledVisit.Reminder.id,
          payload: reminderToUpdatePayload(unscheduledVisit.Reminder, {
            start_date: formatDateKey(startTime),
            end_date: endDateForApi,
            start_time: isAnyTime ? null : formatTimeKey(startTime),
            end_time: isAnyTime ? null : formatTimeKey(endTime),
            is_any_time: isAnyTime,
            is_schedule_later: false,
          }),
        });
        return;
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
          is_any_time: isAnyTime,
          duration_in_hours: isAnyTime ? durationMinutes / 60 : undefined,
        }),
      );
    },
    [scheduleRef, unscheduledVisits, setDragPreview, updateCalendarEvent, updateReminder],
  );

  return {
    handleRenderCell,
    handleActionBegin,
    handleActionComplete,
    handleNavigating,
    handlePopupOpen,
    handleEventRendered,
    handleCellClick,
    handleNodeDragStart,
    handleNodeDragging,
    handleNodeDragStop,
    handleEventDragStart,
    handleEventDragging,
    handleEventDragStop,
  };
}
