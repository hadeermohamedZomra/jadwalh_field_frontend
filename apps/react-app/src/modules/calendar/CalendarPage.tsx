import { useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useIntl } from "react-intl";
import { CalendarView } from "./components/CalendarView";
import { CalendarSetupWizard } from "./setup/CalendarSetupWizard";
import { calendarPreferencesFromScheduleSettings } from "./schedule-settings-mapper";
import {
  parseCalendarSettingsResponse,
  useGetCalendarSettings,
} from "@/services/calender-setting-service";

export function CalendarPage() {
  const { formatMessage } = useIntl();
  const queryClient = useQueryClient();
  const {
    data: calendarApiData,
    isPending,
    isError,
    error,
    refetch,
    isFetching,
  } = useGetCalendarSettings();

  const parsed = useMemo(
    () =>
      calendarApiData != null
        ? parseCalendarSettingsResponse(calendarApiData)
        : null,
    [calendarApiData],
  );

  const preferences = useMemo(() => {
    if (!parsed) return null;
    return calendarPreferencesFromScheduleSettings(
      parsed.settings,
      parsed.hasCompletedCalendarSetup,
    );
  }, [parsed]);

  if (isPending) {
    return (
      <div className="flex min-h-full flex-col items-center justify-center bg-[#EEEEEE] p-6">
        <p className="text-sm text-[#6B7280]">
          {formatMessage({ id: "calendar.loadingPreferences" })}
        </p>
      </div>
    );
  }

  if (isError || !parsed || !preferences) {
    const message =
      error instanceof Error
        ? error.message
        : formatMessage({ id: "calendar.loadFailed" });

    return (
      <div className="flex min-h-full flex-col items-center justify-center gap-4 bg-[#EEEEEE] p-6">
        <p className="max-w-md text-center text-sm text-[#6B7280]">{message}</p>
        <button
          type="button"
          className="h-9 rounded-lg border border-[#D1D5DB] bg-white px-4 text-sm font-medium text-[#111827] shadow-sm hover:bg-[#F9FAFB] disabled:opacity-60"
          onClick={() => void refetch()}
          disabled={isFetching}
        >
          {formatMessage({ id: "settings.workSettings.retry" })}
        </button>
      </div>
    );
  }

  if (!parsed.hasCompletedCalendarSetup) {
    return (
      <CalendarSetupWizard
        initialPreferences={preferences}
        onFinished={() => {
          void queryClient.invalidateQueries({ queryKey: ["calendarSettings"] });
        }}
      />
    );
  }

  return <CalendarView preferences={preferences} colorRules={parsed.colorRules} />;
}

export default CalendarPage;
