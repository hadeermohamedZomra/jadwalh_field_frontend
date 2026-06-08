import { useMemo, useState, useCallback, useEffect } from "react";
import { startOfDay } from "../utils/date-helpers";
import {
  buildVisibleRange,
  resolveVisibleRangeFromSchedule,
} from "../utils/calendar-visible-range";
import { isScheduleView, type ScheduleView } from "../utils/schedule-view";
import type { CalendarVisibleRange } from "../types";
import type { ScheduleComponent } from "@syncfusion/ej2-react-schedule";
import type { QuickCreateTriggerState } from "../components/quick-create";

export interface DragPreview {
  title: string;
  subtitle?: string;
}

export interface CalendarContextMenuState {
  date: Date;
  left: number;
  top: number;
}

const CALENDAR_SETUP_STORAGE_KEY = "jadwalh_calendar_setup";
const CALENDAR_SETUP_VERSION = 1;

/** Client-only calendar UI setup; extensible for future `filters`. */
export interface CalendarSetupStorage {
  version: number;
  currentView: ScheduleView;
  selectedDate: string;
  showUnscheduled: boolean;
  filters?: Record<string, unknown>;
}

export interface CalendarSetupState {
  currentView: ScheduleView;
  selectedDate: Date;
  showUnscheduled: boolean;
}

function getDefaultCalendarSetup(): CalendarSetupState {
  const today = startOfDay(new Date());
  return {
    currentView: "Month",
    selectedDate: today,
    showUnscheduled: false,
  };
}

function parseStoredSetup(raw: string): CalendarSetupState | null {
  const parsed = JSON.parse(raw) as Partial<CalendarSetupStorage>;

  if (parsed.version !== CALENDAR_SETUP_VERSION) {
    return null;
  }

  const currentView = isScheduleView(parsed.currentView)
    ? parsed.currentView
    : null;
  if (!currentView) {
    return null;
  }

  if (typeof parsed.selectedDate !== "string") {
    return null;
  }

  const restoredDate = new Date(parsed.selectedDate);
  if (Number.isNaN(restoredDate.getTime())) {
    return null;
  }

  return {
    currentView,
    selectedDate: startOfDay(restoredDate),
    showUnscheduled:
      typeof parsed.showUnscheduled === "boolean" ? parsed.showUnscheduled : false,
  };
}

export function readCalendarSetup(): CalendarSetupState {
  if (typeof window === "undefined") {
    return getDefaultCalendarSetup();
  }

  try {
    const raw = localStorage.getItem(CALENDAR_SETUP_STORAGE_KEY);
    if (!raw) {
      return getDefaultCalendarSetup();
    }

    return parseStoredSetup(raw) ?? getDefaultCalendarSetup();
  } catch {
    return getDefaultCalendarSetup();
  }
}

export function writeCalendarSetup(setup: CalendarSetupState): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    const payload: CalendarSetupStorage = {
      version: CALENDAR_SETUP_VERSION,
      currentView: setup.currentView,
      selectedDate: setup.selectedDate.toISOString(),
      showUnscheduled: setup.showUnscheduled,
    };
    localStorage.setItem(CALENDAR_SETUP_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // ignore quota / private mode errors
  }
}

export function useCalendarViewState(
  scheduleRef: React.RefObject<ScheduleComponent | null>,
) {
  const initialSetup = useMemo(() => readCalendarSetup(), []);

  const [currentView, setCurrentView] = useState<ScheduleView>(
    initialSetup.currentView,
  );
  const [selectedDate, setSelectedDate] = useState<Date>(
    initialSetup.selectedDate,
  );
  const [dateRange, setDateRange] = useState<CalendarVisibleRange>(() =>
    buildVisibleRange(initialSetup.currentView, initialSetup.selectedDate),
  );
  const [showUnscheduled, setShowUnscheduled] = useState(
    initialSetup.showUnscheduled,
  );
  const [isUnscheduledDropActive, setIsUnscheduledDropActive] = useState(false);
  const [dragPreview, setDragPreview] = useState<DragPreview | null>(null);
  const [contextMenu, setContextMenu] = useState<CalendarContextMenuState | null>(null);
  const [quickCreate, setQuickCreate] = useState<QuickCreateTriggerState>({
    isOpen: false,
    slot: null,
    anchorLeft: 0,
    anchorTop: 0,
  });

  useEffect(() => {
    writeCalendarSetup({
      currentView,
      selectedDate,
      showUnscheduled,
    });
  }, [currentView, selectedDate, showUnscheduled]);

  const syncVisibleRange = useCallback(() => {
    const viewDates = scheduleRef.current?.getCurrentViewDates?.();
    setDateRange(
      resolveVisibleRangeFromSchedule(currentView, selectedDate, viewDates),
    );
  }, [currentView, selectedDate, scheduleRef]);

  const toggleUnscheduled = useCallback(() => {
    setShowUnscheduled((prev) => !prev);
  }, []);

  const openQuickCreate = useCallback(
    (trigger: Omit<QuickCreateTriggerState, "isOpen">) => {
      setQuickCreate({ isOpen: true, ...trigger });
    },
    [],
  );

  const closeQuickCreate = useCallback(() => {
    setQuickCreate((prev) => ({ ...prev, isOpen: false }));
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
    quickCreate,
    openQuickCreate,
    closeQuickCreate,
  };
}
