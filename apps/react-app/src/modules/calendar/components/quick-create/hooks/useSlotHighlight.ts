import { useCallback, useEffect, useRef, useState } from "react";
import type { ScheduleComponent } from "@syncfusion/ej2-react-schedule";

export interface SlotRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface SlotDragResult {
  date: Date;
  startTime: string | undefined;
  endTime: string | undefined;
}

interface UseSlotHighlightOptions {
  scheduleRef: React.RefObject<ScheduleComponent | null>;
  currentView: string;
  startDate: string;
  startTime: string;
  onDragEnd: (result: SlotDragResult) => void;
}

function padTwo(n: number): string {
  return String(n).padStart(2, "0");
}

/** Find the work-cell element matching the given date (and closest time for Day/Week). */
function findCellForDate(
  scheduleEl: HTMLElement,
  schedule: ScheduleComponent,
  startDate: string,
  startTime: string,
  currentView: string,
): HTMLElement | null {
  const targetDate = new Date(`${startDate}T00:00:00`);
  const dayKey = `${targetDate.getFullYear()}-${targetDate.getMonth()}-${targetDate.getDate()}`;

  const isMonth = currentView === "Month";

  const selector = isMonth
    ? ".e-month-view .e-work-cells"
    : ".e-week-view .e-work-cells, .e-day-view .e-work-cells, .e-timeline-view .e-work-cells";

  const cells = scheduleEl.querySelectorAll<HTMLElement>(
    selector.includes(".")
      ? selector
      : ".e-work-cells:not(.e-all-day-cells)",
  );

  const [targetH, targetM] = startTime
    ? startTime.split(":").map(Number)
    : [0, 0];
  const targetSlotMs = targetH * 3_600_000 + targetM * 60_000;

  let bestCell: HTMLElement | null = null;
  let bestDiff = Infinity;

  for (const cell of cells) {
    let details;
    try {
      details = schedule.getCellDetails(cell);
    } catch {
      continue;
    }
    if (!details?.startTime) continue;

    const d = new Date(details.startTime);
    const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    if (key !== dayKey) continue;

    if (isMonth) {
      // First match in Month view is good enough
      return cell;
    }

    const cellMs = d.getHours() * 3_600_000 + d.getMinutes() * 60_000;
    const diff = Math.abs(cellMs - targetSlotMs);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestCell = cell;
    }
  }

  return bestCell;
}

export function useSlotHighlight({
  scheduleRef,
  currentView,
  startDate,
  startTime,
  onDragEnd,
}: UseSlotHighlightOptions) {
  const [slotRect, setSlotRect] = useState<SlotRect | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragRect, setDragRect] = useState<SlotRect | null>(null);
  const isDraggingRef = useRef(false);

  /* ------------------------------------------------------------------ */
  /* Find & measure the target cell                                       */
  /* ------------------------------------------------------------------ */
  useEffect(() => {
    if (!startDate) {
      setSlotRect(null);
      return;
    }

    const schedule = scheduleRef.current;
    const scheduleEl = schedule?.element;
    if (!schedule || !scheduleEl) return;

    const measure = () => {
      const cell = findCellForDate(scheduleEl, schedule, startDate, startTime, currentView);
      if (!cell) {
        setSlotRect(null);
        return;
      }
      const r = cell.getBoundingClientRect();
      setSlotRect({ left: r.left, top: r.top, width: r.width, height: r.height });
    };

    measure();

    const ro = new ResizeObserver(measure);
    ro.observe(scheduleEl);
    window.addEventListener("scroll", measure, true);
    return () => {
      ro.disconnect();
      window.removeEventListener("scroll", measure, true);
    };
  }, [scheduleRef, startDate, startTime, currentView]);

  /* ------------------------------------------------------------------ */
  /* Drag tracking                                                        */
  /* ------------------------------------------------------------------ */
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    isDraggingRef.current = true;
    setIsDragging(true);
  }, []);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDraggingRef.current) return;
      const schedule = scheduleRef.current;
      if (!schedule) return;

      const elements = document.elementsFromPoint(e.clientX, e.clientY);
      const cell = elements.find(
        (el) =>
          el.classList.contains("e-work-cells") &&
          !el.classList.contains("e-all-day-cells"),
      ) as HTMLElement | undefined;

      if (cell) {
        const r = cell.getBoundingClientRect();
        setDragRect({ left: r.left, top: r.top, width: r.width, height: r.height });
      }
    };

    const handleMouseUp = (e: MouseEvent) => {
      if (!isDraggingRef.current) return;
      isDraggingRef.current = false;
      setIsDragging(false);
      setDragRect(null);

      const schedule = scheduleRef.current;
      if (!schedule) return;

      const elements = document.elementsFromPoint(e.clientX, e.clientY);
      const cell = elements.find(
        (el) =>
          el.classList.contains("e-work-cells") &&
          !el.classList.contains("e-all-day-cells"),
      ) as HTMLElement | undefined;

      if (!cell) return;

      let details;
      try {
        details = schedule.getCellDetails(cell);
      } catch {
        return;
      }
      if (!details?.startTime) return;

      const isMonth = currentView === "Month";
      const newDate = new Date(details.startTime);
      const endDate = details.endTime ? new Date(details.endTime) : null;

      onDragEnd({
        date: newDate,
        startTime: isMonth
          ? undefined
          : `${padTwo(newDate.getHours())}:${padTwo(newDate.getMinutes())}`,
        endTime:
          isMonth || !endDate
            ? undefined
            : `${padTwo(endDate.getHours())}:${padTwo(endDate.getMinutes())}`,
      });
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, [scheduleRef, currentView, onDragEnd]);

  return { slotRect, isDragging, dragRect, handleMouseDown };
}
