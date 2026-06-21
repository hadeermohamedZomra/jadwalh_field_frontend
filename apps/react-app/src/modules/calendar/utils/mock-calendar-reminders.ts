import type { CalendarReminderApi } from "@/services/calendar-events-service";
import type { CalendarVisibleRange } from "../types";

/**
 * Dev-only mock invoice reminders for calendar demo.
 * Remove this file (and its import in use-calendar-events) once the backend
 * returns a `reminders` array from GET /calendar/events.
 */
export const USE_MOCK_CALENDAR_REMINDERS =
  import.meta.env.DEV && import.meta.env.VITE_MOCK_CALENDAR_REMINDERS !== "false";

export function buildMockCalendarReminders(
  dateRange: CalendarVisibleRange,
): CalendarReminderApi[] {
  const midDate = dateRange.start_date;

  return [
    {
      module_id: 9001,
      module: "invoice_reminder",
      title: "",
      start_date: midDate,
      end_date: midDate,
      start_time: null,
      end_time: null,
      job_id: 60,
      job_number: "60",
      client: {
        id: 101,
        title_key: 1,
        title_value: "Mr.",
        first_name: "hend",
        last_name: "",
        status_key: 1,
        status_value: "Active",
      },
      location: "2119 الغدير 1 / حي العبير / جدة, Makkah Province 23864",
      description: "This is your periodic reminder to invoice for job #60.",
      assignees: [],
    },
  ];
}
