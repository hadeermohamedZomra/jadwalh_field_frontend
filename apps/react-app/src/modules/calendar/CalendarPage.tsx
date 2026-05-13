import { useState } from "react";
import { useIntl } from "react-intl";
import { useSearchParams } from "react-router-dom";
import { CalendarView } from "./components/CalendarView";
import { CalendarSetupWizard } from "./setup/CalendarSetupWizard";
import { DEFAULT_CALENDAR_PREFERENCES } from "./preferences";
import type { CalendarPreferences } from "./types";
import { useCalendarPreferences } from "@/services/calendar-service";

export function CalendarPage() {
  const { formatMessage } = useIntl();
  const [searchParams, setSearchParams] = useSearchParams();
  const preferencesQuery = useCalendarPreferences();
  const [completedOverride, setCompletedOverride] =
    useState<CalendarPreferences | null>(null);
  const [dismissedWizard, setDismissedWizard] = useState(false);
  const preferences =
    completedOverride ?? preferencesQuery.data ?? DEFAULT_CALENDAR_PREFERENCES;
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
    setCompletedOverride(savedPreferences);
    setDismissedWizard(false);
    closeSetupQuery();
  };

  const handleDismiss = () => {
    setDismissedWizard(true);
    closeSetupQuery();
  };

  if (preferencesQuery.isPending && !completedOverride) {
    return (
      <div className="flex min-h-full items-center justify-center bg-[#EEEEEE] p-6">
        <div className="rounded-2xl bg-white px-6 py-5 text-sm font-medium text-[#0D2B46] shadow-sm">
          {formatMessage({ id: "calendar.loadingPreferences" })}
        </div>
      </div>
    );
  }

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
