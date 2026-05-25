import type { DragEventArgs } from "@syncfusion/ej2-react-schedule";
import { isPointerOverElement } from "./pointer";

export function isOverScheduleCell(target: HTMLElement | null): boolean {
  return Boolean(
    target?.closest(".calendar-schedule .e-work-cells, .calendar-schedule .e-all-day-cells"),
  );
}

export function isDropOverUnscheduledPanel(
  args: DragEventArgs,
  unscheduledPanelRef: React.RefObject<HTMLElement | null>,
): boolean {
  const target = args.target as HTMLElement | null;
  const pointerEvent = args.event as MouseEvent | TouchEvent | undefined;

  return (
    Boolean(target?.closest(".calendar-unscheduled-panel")) ||
    isPointerOverElement(unscheduledPanelRef.current, pointerEvent)
  );
}
