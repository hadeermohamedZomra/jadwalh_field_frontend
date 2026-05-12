import { useState } from "react";
import { useIntl } from "react-intl";
import { CalendarView } from "./components/CalendarView";
import { CalendarSetupWizard } from "./setup/CalendarSetupWizard";
import { DEFAULT_CALENDAR_PREFERENCES } from "./preferences";
import type { CalendarPreferences } from "./types";
import { useCalendarPreferences } from "@/services/calendar-service";

export function CalendarPage() {
  const { formatMessage } = useIntl();
  const preferencesQuery = useCalendarPreferences();
  const [completedOverride, setCompletedOverride] =
    useState<CalendarPreferences | null>(null);
  const preferences =
    completedOverride ?? preferencesQuery.data ?? DEFAULT_CALENDAR_PREFERENCES;
  const shouldShowWizard = !preferences.setup_completed;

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
          onFinished={setCompletedOverride}
        />
      )}
    </>
  );
}

export default CalendarPage;
