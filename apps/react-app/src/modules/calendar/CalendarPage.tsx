import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CalendarView } from "./components/CalendarView";
import { CalendarSetupWizard } from "./setup/CalendarSetupWizard";
import {
  DEFAULT_CALENDAR_PREFERENCES,
  normalizeCalendarPreferences,
} from "./preferences";
import type { CalendarPreferences } from "./types";

const CALENDAR_PREFERENCES_STORAGE_KEY = "calendarPreferences";

function loadCalendarPreferences(): CalendarPreferences {
  try {
    const stored = window.localStorage.getItem(CALENDAR_PREFERENCES_STORAGE_KEY);
    return stored
      ? normalizeCalendarPreferences(JSON.parse(stored))
      : DEFAULT_CALENDAR_PREFERENCES;
  } catch {
    return DEFAULT_CALENDAR_PREFERENCES;
  }
}

function saveCalendarPreferences(preferences: CalendarPreferences) {
  window.localStorage.setItem(
    CALENDAR_PREFERENCES_STORAGE_KEY,
    JSON.stringify(preferences),
  );
}

export function CalendarPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [preferences, setPreferences] = useState<CalendarPreferences>(
    loadCalendarPreferences,
  );
  const [dismissedWizard, setDismissedWizard] = useState(false);
  const setupRequested = searchParams.get("setup") === "1";
  const shouldShowWizard =
    setupRequested || (!preferences.setup_completed && !dismissedWizard);

  const closeSetupQuery = () => {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.delete("setup");
      return next;
    }, { replace: true });
  };

  const handleFinished = (savedPreferences: CalendarPreferences) => {
    saveCalendarPreferences(savedPreferences);
    setPreferences(savedPreferences);
    setDismissedWizard(false);
    closeSetupQuery();
  };

  const handleDismiss = () => {
    setDismissedWizard(true);
    closeSetupQuery();
  };

  return (
    <>
      <CalendarView preferences={preferences} />
      {shouldShowWizard && (
        <CalendarSetupWizard
          initialPreferences={preferences}
          onFinished={handleFinished}
          onDismiss={handleDismiss}
        />
      )}
    </>
  );
}

export default CalendarPage;
