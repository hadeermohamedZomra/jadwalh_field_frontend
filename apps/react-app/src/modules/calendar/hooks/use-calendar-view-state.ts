import { useMemo, useState, useCallback, useEffect } from "react";
import { startOfDay } from "../utils/date-helpers";
import {
  buildVisibleRange,
  resolveVisibleRangeFromSchedule,
} from "../utils/calendar-visible-range";
import { isScheduleView, type ScheduleView } from "../utils/schedule-view";
import {
  EMPTY_CALENDAR_FILTERS,
  CALENDAR_EVENT_STATUS_FILTERS,
  type CalendarAppliedFilters,
  type CalendarEventStatusFilter,
  type CalendarEventTypeFilter,
  type CalendarVisibleRange,
} from "../types";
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

export interface CalendarSetupStorage {
  version: number;
  currentView: ScheduleView;
  selectedDate: string;
  showUnscheduled: boolean;
  filters?: CalendarAppliedFilters;
}

export interface CalendarSetupState {
  currentView: ScheduleView;
  selectedDate: Date;
  showUnscheduled: boolean;
  appliedFilters: CalendarAppliedFilters;
}

const VALID_EVENT_TYPES = new Set<CalendarEventTypeFilter>([
  "visit",
  "service_request",
]);
const VALID_EVENT_STATUSES = new Set<CalendarEventStatusFilter>([
  CALENDAR_EVENT_STATUS_FILTERS.completed,
  CALENDAR_EVENT_STATUS_FILTERS.overdue,
  CALENDAR_EVENT_STATUS_FILTERS.upcoming,
  CALENDAR_EVENT_STATUS_FILTERS.today,
]);

const STATUS_SLUG_TO_ID: Record<string, CalendarEventStatusFilter> = {
  completed: CALENDAR_EVENT_STATUS_FILTERS.completed,
  overdue: CALENDAR_EVENT_STATUS_FILTERS.overdue,
  upcoming: CALENDAR_EVENT_STATUS_FILTERS.upcoming,
  today: CALENDAR_EVENT_STATUS_FILTERS.today,
};

function parseStatusFilterValue(value: unknown): CalendarEventStatusFilter | null {
  if (typeof value === "number" && VALID_EVENT_STATUSES.has(value)) {
    return value;
  }

  const numeric = Number(value);
  if (Number.isFinite(numeric) && VALID_EVENT_STATUSES.has(numeric as CalendarEventStatusFilter)) {
    return numeric as CalendarEventStatusFilter;
  }

  const slug = String(value).trim();
  return STATUS_SLUG_TO_ID[slug] ?? null;
}

function parseStoredFilters(raw: unknown): CalendarAppliedFilters {
  if (raw == null || typeof raw !== "object" || Array.isArray(raw)) {
    return EMPTY_CALENDAR_FILTERS;
  }

  const record = raw as Record<string, unknown>;

  const types = Array.isArray(record.types)
    ? record.types
        .map((value) => String(value).trim())
        .filter((value): value is CalendarEventTypeFilter =>
          VALID_EVENT_TYPES.has(value as CalendarEventTypeFilter),
        )
    : [];

  const statuses = Array.isArray(record.statuses)
    ? record.statuses
        .map((value) => parseStatusFilterValue(value))
        .filter((value): value is CalendarEventStatusFilter => value != null)
    : [];

  const userIds = Array.isArray(record.userIds)
    ? record.userIds
        .map((value) => Number(value))
        .filter((value) => Number.isFinite(value) && value > 0)
    : [];

  return { types, statuses, userIds };
}

function getDefaultCalendarSetup(): CalendarSetupState {
  const today = startOfDay(new Date());
  return {
    currentView: "Month",
    selectedDate: today,
    showUnscheduled: false,
    appliedFilters: EMPTY_CALENDAR_FILTERS,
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
    appliedFilters: parseStoredFilters(parsed.filters),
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
      filters: setup.appliedFilters,
    };
    localStorage.setItem(CALENDAR_SETUP_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // ignore quota / private mode errors
  }
}

export function useCalendarViewState(
  scheduleRef: React.RefObject<ScheduleComponent | null>,
  firstDayOfWeek = 0,
) {
  const initialSetup = useMemo(() => readCalendarSetup(), []);

  const [currentView, setCurrentView] = useState<ScheduleView>(
    initialSetup.currentView,
  );
  const [selectedDate, setSelectedDate] = useState<Date>(
    initialSetup.selectedDate,
  );
  const [dateRange, setDateRange] = useState<CalendarVisibleRange>(() =>
    buildVisibleRange(
      initialSetup.currentView,
      initialSetup.selectedDate,
      firstDayOfWeek,
    ),
  );
  const [showUnscheduled, setShowUnscheduled] = useState(
    initialSetup.showUnscheduled,
  );
  const [appliedFilters, setAppliedFilters] = useState<CalendarAppliedFilters>(
    initialSetup.appliedFilters,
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
      appliedFilters,
    });
  }, [currentView, selectedDate, showUnscheduled, appliedFilters]);

  const syncVisibleRange = useCallback(() => {
    const viewDates = scheduleRef.current?.getCurrentViewDates?.();
    setDateRange(
      resolveVisibleRangeFromSchedule(
        currentView,
        selectedDate,
        viewDates,
        firstDayOfWeek,
      ),
    );
  }, [currentView, selectedDate, scheduleRef, firstDayOfWeek]);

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

  const applyFilters = useCallback((filters: CalendarAppliedFilters) => {
    setAppliedFilters(filters);
  }, []);

  const clearFilters = useCallback(() => {
    setAppliedFilters(EMPTY_CALENDAR_FILTERS);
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
    appliedFilters,
    applyFilters,
    clearFilters,
  };
}
