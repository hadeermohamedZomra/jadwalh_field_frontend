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
import { TreeViewComponent } from "@syncfusion/ej2-react-navigations";
import type { DragAndDropEventArgs } from "@syncfusion/ej2-navigations";
import {
  FiBriefcase,
  FiCalendar,
  FiCheckSquare,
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
    },
    {
      Id: 2,
      Subject: "Repair follow-up",
      StartTime: setTime(addDays(dayStart, 1), 11, 0),
      EndTime: setTime(addDays(dayStart, 1), 12, 0),
      Description: "Follow up on yesterday's work",
      IsCompleted: true,
    },
    {
      Id: 3,
      Subject: "Cleaning service",
      StartTime: setTime(addDays(dayStart, 3), 14, 0),
      EndTime: setTime(addDays(dayStart, 3), 15, 30),
      Description: "Routine cleaning visit",
    },
    {
      Id: 4,
      Subject: "Weekend inspection",
      StartTime: setTime(addDays(dayStart, 4), 10, 0),
      EndTime: setTime(addDays(dayStart, 4), 11, 0),
      Description: "Friday test appointment",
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

  const handleEventRendered = (args: EventRenderedArgs) => {
    const visit = args.data as ScheduleVisit | undefined;
    if (!visit?.IsCompleted || !args.element) return;

    args.element.classList.add("calendar-event-completed");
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

      <div className="min-h-0 flex-1 overflow-hidden rounded-2xl bg-[#EEEEEE]">
        <div className="flex h-full min-h-[760px] gap-3">
          <div className="min-w-0 flex-1 overflow-hidden rounded-2xl bg-white shadow-sm">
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
              views={[dayViewOption, "Week", "Month"]}
              firstDayOfWeek={0}
              workDays={[0, 1, 2, 3, 4]}
              showWeekend={preferences.show_weekends}
              group={{ enableCompactView: preferences.appointment_layout === "stacked" }}
              allowDragAndDrop={true}
              allowResizing={true}
              eventSettings={{ dataSource: scheduledVisits }}
              eventRendered={handleEventRendered}
              actionBegin={handleActionBegin}
              actionComplete={handleActionComplete}
              navigating={handleNavigating}
              cellClick={handleCellClick}
            >
              <ViewsDirective>
                <ViewDirective option={dayViewOption} />
                <ViewDirective option="Week" />
                <ViewDirective option="Month" />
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
