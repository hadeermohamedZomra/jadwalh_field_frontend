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
import type { CalendarPreferences, ScheduleVisit } from "../../types";
// Note: ScheduleView type available in utils/schedule-view if needed for future enhancements
import { QuickInfoHeader } from "./templates/QuickInfoHeader";
import { createQuickInfoContent } from "./templates/QuickInfoContent";
import { createMonthAppointmentTemplate } from "./templates/MonthAppointmentTemplate";
import type { IntlShape } from "react-intl";

interface CalendarScheduleSurfaceProps {
  scheduleRef: React.RefObject<ScheduleComponent | null>;
  scheduleCssClass: string;
  syncfusionLocale: string;
  isRtl: boolean;
  scheduleCurrentView: string;
  selectedDate: Date;
  scheduledVisits: ScheduleVisit[];
  preferences: CalendarPreferences;
  formatDate: IntlShape["formatDate"];
  scheduleServices: (typeof Day | typeof Week | typeof Month | typeof Agenda | typeof Resize | typeof DragAndDrop | typeof TimelineViews)[];
  dayViewOption: string;
  dayViewDisplayName: string;
  // Event handlers
  handleRenderCell: (args: RenderCellEventArgs) => void;
  handleActionBegin: (args: ActionEventArgs) => void;
  handleActionComplete: (args: ActionEventArgs) => void;
  handleNavigating: (args: NavigatingEventArgs) => void;
  handlePopupOpen: (args: PopupOpenEventArgs) => void;
  handleEventRendered: (args: EventRenderedArgs) => void;
  handleCellClick: (args: CellClickEventArgs) => void;
  handleEventDragStart: (args: DragEventArgs) => void;
  handleEventDragging: (args: DragEventArgs) => void;
  handleEventDragStop: (args: DragEventArgs) => void;
  isCalendarLoading: boolean;
}

export function CalendarScheduleSurface({
  scheduleRef,
  scheduleCssClass,
  syncfusionLocale,
  isRtl,
  scheduleCurrentView,
  selectedDate,
  scheduledVisits,
  preferences,
  formatDate,
  scheduleServices,
  dayViewOption,
  dayViewDisplayName,
  handleRenderCell,
  handleActionBegin,
  handleActionComplete,
  handleNavigating,
  handlePopupOpen,
  handleEventRendered,
  handleCellClick,
  handleEventDragStart,
  handleEventDragging,
  handleEventDragStop,
  isCalendarLoading,
}: CalendarScheduleSurfaceProps) {
  const monthAppointmentTemplate = createMonthAppointmentTemplate(formatDate);
  const quickInfoContent = createQuickInfoContent(formatDate, isRtl);
  const quickInfoFooter = () => null;

  return (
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
          header: QuickInfoHeader,
          content: quickInfoContent,
          footer: quickInfoFooter,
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
          <ViewDirective option={dayViewOption} displayName={dayViewDisplayName} />
          <ViewDirective option="Week" />
          <ViewDirective option="Month" eventTemplate={monthAppointmentTemplate} />
          <ViewDirective option="Agenda" displayName={isRtl ? "قائمة" : "List"} />
        </ViewsDirective>
        <Inject services={scheduleServices} />
      </ScheduleComponent>
    </div>
  );
}
