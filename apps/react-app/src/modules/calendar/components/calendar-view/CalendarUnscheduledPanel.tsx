import { TreeViewComponent } from "@syncfusion/ej2-react-navigations";
import type { DragAndDropEventArgs } from "@syncfusion/ej2-navigations";
import type { UnscheduledVisit } from "../../types";
import type { IntlShape } from "react-intl";
import { createUnscheduledVisitTemplate } from "./templates/UnscheduledVisitTemplate";

interface CalendarUnscheduledPanelProps {
  unscheduledPanelRef: React.RefObject<HTMLElement | null>;
  showUnscheduled: boolean;
  isUnscheduledDropActive: boolean;
  unscheduledVisits: UnscheduledVisit[];
  syncfusionLocale: string;
  isRtl: boolean;
  formatMessage: IntlShape["formatMessage"];
  onUnscheduledItemClick?: (visit: UnscheduledVisit, event?: React.MouseEvent) => void;
  handleNodeDragStart: (args: DragAndDropEventArgs) => void;
  handleNodeDragging: (args: DragAndDropEventArgs) => void;
  handleNodeDragStop: (args: DragAndDropEventArgs) => void;
}

export function CalendarUnscheduledPanel({
  unscheduledPanelRef,
  showUnscheduled,
  isUnscheduledDropActive,
  unscheduledVisits,
  syncfusionLocale,
  isRtl,
  formatMessage,
  onUnscheduledItemClick,
  handleNodeDragStart,
  handleNodeDragging,
  handleNodeDragStop,
}: CalendarUnscheduledPanelProps) {
  if (!showUnscheduled) return null;

  const unscheduledVisitTemplate = createUnscheduledVisitTemplate(
    formatMessage,
    onUnscheduledItemClick,
  );

  return (
    <aside
      ref={unscheduledPanelRef}
      className={`calendar-unscheduled-panel flex h-full max-h-full min-h-0 shrink-0 flex-col overflow-hidden rounded-2xl bg-white shadow-sm${
        isUnscheduledDropActive ? " calendar-unscheduled-panel--drop-active" : ""
      }`}
    >
      <h2 className="flex h-11 shrink-0 items-center border-b border-[#E5E7EB] bg-[#F9FAFB] px-5 text-sm font-medium text-[#111827]">
        {formatMessage({ id: "calendar.unscheduled.title" })}
      </h2>

      <div className="calendar-unscheduled-list min-h-0 flex-1 overflow-y-auto p-3">
        <TreeViewComponent
          locale={syncfusionLocale}
          enableRtl={isRtl}
          fields={{ dataSource: unscheduledVisits, id: "Id", text: "Subject" }}
          cssClass="calendar-unscheduled-tree"
          allowDragAndDrop={true}
          nodeTemplate={unscheduledVisitTemplate}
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
  );
}
