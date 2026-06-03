import { useMemo, useState, useCallback } from "react";
import { startOfDay } from "../utils/date-helpers";
import {
  buildVisibleRange,
  resolveVisibleRangeFromSchedule,
} from "../utils/calendar-visible-range";
import type { ScheduleView } from "../utils/schedule-view";
import type { CalendarVisibleRange } from "../types";
import type { ScheduleComponent } from "@syncfusion/ej2-react-schedule";

export interface DragPreview {
  title: string;
  subtitle?: string;
}

export interface CalendarContextMenuState {
  date: Date;
  left: number;
  top: number;
}

export function useCalendarViewState(
  scheduleRef: React.RefObject<ScheduleComponent | null>,
) {
  const initialDate = useMemo(() => startOfDay(new Date()), []);

  const [currentView, setCurrentView] = useState<ScheduleView>("Month");
  const [selectedDate, setSelectedDate] = useState<Date>(initialDate);
  const [dateRange, setDateRange] = useState<CalendarVisibleRange>(() =>
    buildVisibleRange("Month", initialDate),
  );
  const [showUnscheduled, setShowUnscheduled] = useState(false);
  const [isUnscheduledDropActive, setIsUnscheduledDropActive] = useState(false);
  const [dragPreview, setDragPreview] = useState<DragPreview | null>(null);
  const [contextMenu, setContextMenu] = useState<CalendarContextMenuState | null>(null);

  const syncVisibleRange = useCallback(() => {
    const viewDates = scheduleRef.current?.getCurrentViewDates?.();
    setDateRange(
      resolveVisibleRangeFromSchedule(currentView, selectedDate, viewDates),
    );
  }, [currentView, selectedDate, scheduleRef]);

  const toggleUnscheduled = useCallback(() => {
    setShowUnscheduled((prev) => !prev);
  }, []);

  return {
    currentView,
    setCurrentView,
    selectedDate,
    setSelectedDate,
    dateRange,
    setDateRange,
    showUnscheduled,
    toggleUnscheduled,
    isUnscheduledDropActive,
    setIsUnscheduledDropActive,
    dragPreview,
    setDragPreview,
    contextMenu,
    setContextMenu,
    syncVisibleRange,
  };
}
