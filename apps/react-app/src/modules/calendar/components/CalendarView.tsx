import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useScheduleLayoutRefresh } from "../hooks/use-schedule-layout-refresh";
import { useIntl } from "react-intl";
import {
  Day,
  Week,
  Month,
  Agenda,
  DragAndDrop,
  Resize,
  TimelineViews,
  ScheduleComponent,
} from "@syncfusion/ej2-react-schedule";
import {
  FiBriefcase,
  FiCalendar,
  FiCheckSquare,
  FiList,
  FiMapPin,
  FiTool,
} from "react-icons/fi";
import type { CalendarPreferences } from "../types";
import type { ColorRule } from "@/modules/settings/components/calendar/types";
import { useCalendarViewState } from "../hooks/use-calendar-view-state";
import { useCalendarEvents } from "../hooks/use-calendar-events";
import { useUpdateReminder } from "@/services/reminders-service";
import { useScheduleHandlers } from "../hooks/use-schedule-handlers";
import { useDragPreviewTracker } from "../hooks/use-drag-preview-tracker";
import { useContextMenu } from "../hooks/use-context-menu";
import { useToolbarAriaLabels } from "../hooks/use-toolbar-aria-labels";
import { useCalendarTodayButton } from "../hooks/use-calendar-today-button";
import { useWeekHeaderDayNavigation } from "../hooks/use-week-header-day-navigation";
import { useMonthDayBadges } from "../hooks/use-month-day-badges";
import { toSyncfusionView, usesTimelineDayView } from "../utils/schedule-view";
import { goToDayView } from "../utils/go-to-day-view";
import { addDays, addMinutes } from "../utils/date-helpers";
import { CalendarHeader } from "./calendar-view/CalendarHeader";
import { CalendarScheduleSurface } from "./calendar-view/CalendarScheduleSurface";
import { CalendarUnscheduledPanel } from "./calendar-view/CalendarUnscheduledPanel";
import { CalendarDragPreviewPortal } from "./calendar-view/CalendarDragPreviewPortal";
import { CalendarCellContextMenu } from "./calendar-view/CalendarCellContextMenu";
import { QuickCreatePopover } from "./quick-create";
import {
  CLOSED_INVOICE_REMINDER_POPOVER,
  InvoiceReminderPopover,
  ReminderDetailsModal,
  EditReminderModal,
  type InvoiceReminderPopoverState,
} from "./reminder";
import type { CalendarReminder } from "../types";

interface CalendarViewProps {
  preferences: CalendarPreferences;
  colorRules: ColorRule[];
}

export function CalendarView({ preferences, colorRules }: CalendarViewProps) {
  const { formatMessage, formatDate, locale } = useIntl();
  const scheduleRef = useRef<ScheduleComponent | null>(null);
  const unscheduledPanelRef = useRef<HTMLElement | null>(null);
  const contextMenuRef = useRef<HTMLDivElement | null>(null);
  const dragPreviewElementRef = useRef<HTMLDivElement | null>(null);

  const isRtl = locale.toLowerCase().startsWith("ar");
  const syncfusionLocale = isRtl ? "ar" : "en";
  const previousLabel = isRtl ? "السابق" : "Previous";
  const nextLabel = isRtl ? "التالي" : "Next";

  const {
    currentView,
    setCurrentView,
    selectedDate,
    setSelectedDate,
    dateRange,
    showUnscheduled,
    toggleUnscheduled,
    isUnscheduledDropActive,
    setIsUnscheduledDropActive,
    dragPreview,
    setDragPreview,
    contextMenu,
    setContextMenu,
    syncVisibleRange,
    quickCreate,
    openQuickCreate,
    closeQuickCreate,
    appliedFilters,
    applyFilters,
    clearFilters,
  } = useCalendarViewState(scheduleRef, preferences.first_day_of_week);

  // Each time openQuickCreate is called we increment this counter so the
  // QuickCreatePopover unmounts and remounts, resetting its internal form state.
  const quickCreateKeyRef = useRef(0);
  const [invoiceReminderPopover, setInvoiceReminderPopover] =
    useState<InvoiceReminderPopoverState>(CLOSED_INVOICE_REMINDER_POPOVER);

  const [activeReminder, setActiveReminder] = useState<CalendarReminder | null>(null);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);

  // Close the quick-create popup whenever the calendar view changes.
  useEffect(() => {
    if (quickCreate.isOpen) closeQuickCreate();
    if (invoiceReminderPopover.isOpen) {
      setInvoiceReminderPopover((prev) => ({ ...prev, isOpen: false }));
    }
    // We intentionally only react to view changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentView]);

  const handleCellClickQuickCreate = useCallback(
    (
      date: Date,
      startTime: string | undefined,
      endTime: string | undefined,
      calendarView: string,
      left: number,
      top: number,
    ) => {
      quickCreateKeyRef.current += 1;
      setInvoiceReminderPopover(CLOSED_INVOICE_REMINDER_POPOVER);
      openQuickCreate({
        slot: { date, startTime, endTime, calendarView },
        anchorLeft: left,
        anchorTop: top,
      });
    },
    [openQuickCreate],
  );

  const navigateToDayView = useCallback(
    (date: Date) => {
      goToDayView(
        scheduleRef,
        setCurrentView,
        setSelectedDate,
        preferences.day_view_orientation,
        syncVisibleRange,
        date,
      );
    },
    [
      preferences.day_view_orientation,
      scheduleRef,
      setCurrentView,
      setSelectedDate,
      syncVisibleRange,
    ],
  );

  const handleCreateClick = useCallback(
    (
      mode: "request" | "job",
      anchorLeft: number,
      anchorTop: number,
    ) => {
      quickCreateKeyRef.current += 1;
      setInvoiceReminderPopover(CLOSED_INVOICE_REMINDER_POPOVER);
      openQuickCreate({
        slot: null,
        initialMode: mode,
        anchorLeft,
        anchorTop,
      });
    },
    [openQuickCreate],
  );

  const handleInvoiceReminderClick = useCallback(
    (reminder: CalendarReminder, anchorLeft: number, anchorTop: number) => {
      closeQuickCreate();
      setActiveReminder(reminder);
      setInvoiceReminderPopover({
        isOpen: true,
        reminder,
        anchorLeft,
        anchorTop,
      });
    },
    [closeQuickCreate],
  );

  const closeInvoiceReminderPopover = useCallback(() => {
    setInvoiceReminderPopover((prev) => ({ ...prev, isOpen: false }));
  }, []);

  const openReminderDetails = useCallback(() => {
    setDetailsModalOpen(true);
  }, []);

  const openReminderEdit = useCallback(() => {
    setEditModalOpen(true);
  }, []);

  const closeReminderDetails = useCallback(() => {
    setDetailsModalOpen(false);
  }, []);

  const closeReminderEdit = useCallback(() => {
    setEditModalOpen(false);
  }, []);

  const {
    scheduledVisits,
    unscheduledVisits,
    eventCountByDay,
    isLoading: isCalendarLoading,
    updateCalendarEvent,
  } = useCalendarEvents(dateRange, appliedFilters);

  const updateReminder = useUpdateReminder();

  const sortedColorRules = useMemo(
    () => [...colorRules].sort((a, b) => a.sort_order - b.sort_order),
    [colorRules],
  );

  const scheduleServices = useMemo(
    () =>
      usesTimelineDayView(preferences.day_view_orientation)
        ? [Day, Week, Month, Agenda, Resize, DragAndDrop, TimelineViews]
        : [Day, Week, Month, Agenda, Resize, DragAndDrop],
    [preferences.day_view_orientation],
  );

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

  const toggleLabel = showUnscheduled
    ? formatMessage({ id: "calendar.mobile.toggleUnscheduledHide" })
    : formatMessage({ id: "calendar.mobile.toggleUnscheduledShow" });

  const handlers = useScheduleHandlers({
    scheduleRef,
    unscheduledPanelRef,
    currentView,
    setCurrentView,
    selectedDate,
    setSelectedDate,
    setDateRange: () => {}, // Handled by syncVisibleRange
    setDragPreview,
    setIsUnscheduledDropActive,
    setContextMenu,
    onCellClickQuickCreate: handleCellClickQuickCreate,
    onInvoiceReminderClick: handleInvoiceReminderClick,
    onNavigateToDayView: navigateToDayView,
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
    completedAppointmentsStyle: preferences.completed_appointments_style,
  });

  useScheduleLayoutRefresh(
    scheduleRef,
    `${showUnscheduled}-${isCalendarLoading}`,
  );

  useDragPreviewTracker(dragPreview, dragPreviewElementRef);
  useContextMenu(contextMenu, contextMenuRef, () => setContextMenu(null));
  const toolbarLayoutKey = `${syncfusionLocale}-${preferences.day_view_orientation}-${showUnscheduled}-${isCalendarLoading}`;

  useToolbarAriaLabels(scheduleRef, {
    previousLabel,
    nextLabel,
    syncfusionLocale,
    layoutDependency: toolbarLayoutKey,
  });

  useCalendarTodayButton(scheduleRef, {
    setCurrentView,
    setSelectedDate,
    dayViewOrientation: preferences.day_view_orientation,
    syncVisibleRange,
    layoutDependency: toolbarLayoutKey,
  });
  useWeekHeaderDayNavigation(scheduleRef, {
    setCurrentView,
    setSelectedDate,
    dayViewOrientation: preferences.day_view_orientation,
    syncVisibleRange,
    layoutDependency: toolbarLayoutKey,
  });
  useMonthDayBadges(scheduleRef, {
    currentView,
    eventCountByDay,
    isRtl,
    selectedDate,
    syncfusionLocale,
  });

  const closeContextMenu = () => setContextMenu(null);

  const showContextMenuDateInDayView = () => {
    if (!contextMenu) return;
    navigateToDayView(contextMenu.date);
    closeContextMenu();
  };

  const openCalendarEventEditor = () => {
    if (!contextMenu) return;

    const isMonthCell = currentView === "Month";
    scheduleRef.current?.openEditor(
      {
        StartTime: contextMenu.date,
        EndTime: isMonthCell
          ? addDays(contextMenu.date, 1)
          : addMinutes(contextMenu.date, 60),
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
      <CalendarHeader
        formatMessage={formatMessage}
        showUnscheduled={showUnscheduled}
        toggleUnscheduled={toggleUnscheduled}
        toggleLabel={toggleLabel}
        appliedFilters={appliedFilters}
        onApplyFilters={applyFilters}
        onClearFilters={clearFilters}
        onCreateClick={handleCreateClick}
      />

      <div className="min-h-0 flex-1 rounded-2xl bg-[#EEEEEE]">
        <div className="flex h-full min-h-[760px] gap-3">
          <CalendarScheduleSurface
            scheduleRef={scheduleRef}
            scheduleCssClass={scheduleCssClass}
            syncfusionLocale={syncfusionLocale}
            isRtl={isRtl}
            scheduleCurrentView={scheduleCurrentView}
            selectedDate={selectedDate}
            scheduledVisits={scheduledVisits}
            preferences={preferences}
            formatDate={formatDate}
            scheduleServices={scheduleServices}
            dayViewOption={dayViewOption}
            dayViewDisplayName={formatMessage({ id: "calendar.view.day" })}
            handleRenderCell={handlers.handleRenderCell}
            handleActionBegin={handlers.handleActionBegin}
            handleActionComplete={handlers.handleActionComplete}
            handleNavigating={handlers.handleNavigating}
            handlePopupOpen={handlers.handlePopupOpen}
            handleEventRendered={handlers.handleEventRendered}
            handleCellClick={handlers.handleCellClick}
            handleEventDragStart={handlers.handleEventDragStart}
            handleEventDragging={handlers.handleEventDragging}
            handleEventDragStop={handlers.handleEventDragStop}
            isCalendarLoading={isCalendarLoading}
          />

          <CalendarUnscheduledPanel
            unscheduledPanelRef={unscheduledPanelRef}
            showUnscheduled={showUnscheduled}
            isUnscheduledDropActive={isUnscheduledDropActive}
            unscheduledVisits={unscheduledVisits}
            syncfusionLocale={syncfusionLocale}
            isRtl={isRtl}
            formatMessage={formatMessage}
            handleNodeDragStart={handlers.handleNodeDragStart}
            handleNodeDragging={handlers.handleNodeDragging}
            handleNodeDragStop={handlers.handleNodeDragStop}
          />
        </div>
      </div>

      <CalendarDragPreviewPortal
        dragPreview={dragPreview}
        dragPreviewElementRef={dragPreviewElementRef}
      />

      <CalendarCellContextMenu
        contextMenu={contextMenu}
        contextMenuRef={contextMenuRef}
        formatDate={formatDate}
        formatMessage={formatMessage}
        contextMenuActions={contextMenuActions}
      />

      {quickCreate.isOpen && (
        <QuickCreatePopover
          key={quickCreateKeyRef.current}
          trigger={quickCreate}
          onClose={closeQuickCreate}
          scheduleRef={scheduleRef}
          currentView={currentView}
        />
      )}

      {invoiceReminderPopover.isOpen ? (
        <InvoiceReminderPopover
          state={invoiceReminderPopover}
          onClose={closeInvoiceReminderPopover}
          onEdit={openReminderEdit}
          onDetails={openReminderDetails}
        />
      ) : null}

      <ReminderDetailsModal
        reminderId={activeReminder?.id ?? null}
        reminder={activeReminder}
        isOpen={detailsModalOpen}
        onClose={closeReminderDetails}
        onEdit={() => {
          closeReminderDetails();
          openReminderEdit();
        }}
      />

      <EditReminderModal
        reminderId={activeReminder?.id ?? null}
        reminder={activeReminder}
        isOpen={editModalOpen}
        onClose={closeReminderEdit}
      />
    </div>
  );
}
