import { useMemo } from "react";
import type { CalendarEvent, CalendarPreferences } from "../types";
import { isCompletedCalendarEvent } from "./calendarEventUtils";

interface CalendarPreviewProps {
  preferences: CalendarPreferences;
  mode?: "week" | "day";
}

const PREVIEW_EVENTS: CalendarEvent[] = [
  {
    id: "preview-1",
    title: "Kitchen repair",
    start_date: "2026-05-04",
    start_time: "09:00",
    end_time: "11:00",
    color: "green",
    status_key: 5,
  },
  {
    id: "preview-2",
    title: "Pool service",
    start_date: "2026-05-04",
    start_time: "10:30",
    end_time: "12:30",
    color: "orange",
  },
  {
    id: "preview-3",
    title: "Garden visit",
    start_date: "2026-05-05",
    start_time: "09:00",
    end_time: "13:00",
    color: "green",
    status_key: 5,
  },
  {
    id: "preview-4",
    title: "AC inspection",
    start_date: "2026-05-05",
    start_time: "13:00",
    end_time: "15:00",
    color: "yellow",
  },
  {
    id: "preview-5",
    title: "Roof check",
    start_date: "2026-05-06",
    start_time: "09:00",
    end_time: "10:30",
    color: "blue",
  },
  {
    id: "preview-6",
    title: "Install visit",
    start_date: "2026-05-06",
    start_time: "09:00",
    end_time: "13:00",
    color: "green",
    status_key: 5,
  },
  {
    id: "preview-7",
    title: "Route stop",
    start_date: "2026-05-07",
    start_time: "09:00",
    end_time: "15:00",
    color: "orange",
  },
  {
    id: "preview-8",
    title: "Follow up",
    start_date: "2026-05-07",
    start_time: "12:00",
    end_time: "13:00",
    color: "green",
    status_key: 5,
  },
  {
    id: "preview-9",
    title: "Maintenance",
    start_date: "2026-05-08",
    start_time: "09:00",
    end_time: "11:00",
    color: "green",
  },
  {
    id: "preview-10",
    title: "Site handoff",
    start_date: "2026-05-08",
    start_time: "11:00",
    end_time: "15:30",
    color: "blue",
    status_key: 5,
  },
];

const WEEK_DAYS = [
  { key: "2026-05-04", label: "Mon" },
  { key: "2026-05-05", label: "Tue" },
  { key: "2026-05-06", label: "Wed" },
  { key: "2026-05-07", label: "Thu" },
  { key: "2026-05-08", label: "Fri" },
];

const WEEKEND_DAYS = [
  { key: "2026-05-03", label: "Sun" },
  ...WEEK_DAYS,
  { key: "2026-05-09", label: "Sat" },
];

const TIME_ROWS = ["Any time", "9 AM", "10 AM", "11 AM", "12 PM", "1 PM", "2 PM", "3 PM", "4 PM"];

const colorClass: Record<NonNullable<CalendarEvent["color"]>, string> = {
  green: "bg-[#E7F3E6]",
  orange: "bg-[#FBECDC]",
  blue: "bg-[#E5F2FE]",
  yellow: "bg-[#F4F0CB]",
  slate: "bg-[#D8E0E4]",
};

function hourPosition(time: string | null): number {
  if (!time) return 0;
  const [hourRaw, minuteRaw] = time.split(":");
  const hour = Number(hourRaw);
  const minute = Number(minuteRaw);
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return 0;
  return Math.max(0, (hour - 9) * 52 + (minute / 60) * 52);
}

function durationHeight(start: string | null, end: string | null): number {
  const top = hourPosition(start);
  const bottom = end ? hourPosition(end) : top + 52;
  return Math.max(42, bottom - top);
}

function PreviewEventCard({
  event,
  index,
  preferences,
}: {
  event: CalendarEvent;
  index: number;
  preferences: CalendarPreferences;
}) {
  const completed = isCompletedCalendarEvent(event);
  const nested = preferences.appointment_layout === "nested";
  const greyOut =
    completed && preferences.completed_appointments_style === "grey_out";
  const strike =
    completed && preferences.completed_appointments_style === "strikethrough";
  const width = nested ? "84%" : "74%";
  const left = nested ? `${8 + (index % 2) * 17}%` : `${4 + (index % 3) * 9}%`;

  return (
    <div
      className={`absolute rounded-md p-2 shadow-sm ring-1 ring-white/70 ${
        colorClass[event.color ?? "slate"]
      } ${greyOut ? "grayscale opacity-45" : "opacity-90"}`}
      style={{
        top: `${48 + hourPosition(event.start_time)}px`,
        height: `${durationHeight(event.start_time, event.end_time)}px`,
        width,
        left,
      }}
    >
      <div className="mb-2 h-3 w-3 rounded-full bg-white/80" />
      <div
        className={`h-1.5 w-12 rounded-full bg-[#728993] ${
          strike ? "line-through decoration-[#153B2B] decoration-2" : ""
        }`}
      />
      <div
        className={`mt-2 h-1.5 w-8 rounded-full bg-[#728993] ${
          strike ? "line-through decoration-[#153B2B] decoration-2" : ""
        }`}
      />
      {strike && (
        <div className="absolute left-2 right-5 top-[35px] h-0.5 rounded-full bg-[#153B2B]" />
      )}
    </div>
  );
}

function WeekPreview({ preferences }: { preferences: CalendarPreferences }) {
  const days = preferences.show_weekends ? WEEKEND_DAYS : WEEK_DAYS;

  return (
    <div className="w-full max-w-[1180px] rounded-lg bg-white p-3 shadow-sm">
      <div
        className="grid h-[44px] items-end gap-px"
        style={{ gridTemplateColumns: `42px repeat(${days.length}, minmax(0, 1fr))` }}
      >
        <div />
        {days.map((day) => (
          <div key={day.key} className="text-center text-xs font-semibold text-[#0D2B46]">
            <div>{day.label}</div>
            <div className="mx-auto mt-2 h-2 w-10 rounded-full bg-[#DCE3E5]" />
          </div>
        ))}
      </div>
      <div
        className="grid h-[680px] overflow-hidden border-t border-[#DDE4E6]"
        style={{ gridTemplateColumns: `42px repeat(${days.length}, minmax(0, 1fr))` }}
      >
        <div className="relative text-[10px] text-[#84939A]">
          {TIME_ROWS.map((row, index) => (
            <div
              key={row}
              className="absolute -translate-y-1/2"
              style={{ top: index === 0 ? 18 : 48 + (index - 1) * 52 }}
            >
              {row}
            </div>
          ))}
        </div>
        {days.map((day) => {
          const dayEvents = PREVIEW_EVENTS.filter((event) => event.start_date === day.key);
          return (
            <div
              key={day.key}
              className="relative border-l border-[#E6ECEE] bg-[linear-gradient(to_bottom,transparent_51px,#E6ECEE_52px)] bg-[length:100%_52px]"
            >
              <div className="absolute inset-x-0 top-0 h-12 bg-[#EAF2F4]" />
              <div className="absolute inset-x-0 bottom-0 h-12 bg-[#EAF2F4]" />
              {dayEvents.map((event, index) => (
                <PreviewEventCard
                  key={event.id}
                  event={event}
                  index={index}
                  preferences={preferences}
                />
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function DayPreview({ preferences }: { preferences: CalendarPreferences }) {
  const horizontal = preferences.day_view_orientation === "horizontal";
  const rows = useMemo(() => Array.from({ length: 6 }, (_, index) => index), []);

  if (!horizontal) {
    return <WeekPreview preferences={{ ...preferences, show_weekends: false }} />;
  }

  return (
    <div className="w-full max-w-[1180px] rounded-lg bg-white p-4 shadow-sm">
      <div className="mb-3 text-center text-xs font-semibold text-[#0D2B46]">Mon</div>
      <div className="grid h-[680px] grid-cols-[152px_1fr] overflow-hidden">
        <div className="flex flex-col justify-around border-r border-[#E2E8EA] py-4">
          {rows.map((row) => (
            <div key={row} className="flex items-center gap-4 opacity-60">
              <div className="h-7 w-7 rounded-full bg-[#DCE3E5]" />
              <div className="h-4 w-12 rounded bg-[#DCE3E5]" />
            </div>
          ))}
        </div>
        <div className="relative bg-[linear-gradient(to_right,transparent_59px,#E6ECEE_60px)] bg-[length:60px_100%]">
          <div className="absolute inset-y-0 left-0 w-16 bg-[#EAF2F4]" />
          <div className="absolute inset-y-0 right-0 w-16 bg-[#EAF2F4]" />
          {PREVIEW_EVENTS.slice(0, 7).map((event, index) => {
            const completed = isCompletedCalendarEvent(event);
            const greyOut =
              completed && preferences.completed_appointments_style === "grey_out";
            const strike =
              completed && preferences.completed_appointments_style === "strikethrough";
            return (
              <div
                key={event.id}
                className={`absolute h-10 rounded-md px-3 py-2 ${
                  colorClass[event.color ?? "slate"]
                } ${greyOut ? "grayscale opacity-45" : "opacity-90"}`}
                style={{
                  top: `${32 + index * 58}px`,
                  left: `${84 + (index % 4) * 82}px`,
                  width: `${140 + (index % 3) * 44}px`,
                }}
              >
                <div className="flex items-center gap-2">
                  <div className="h-3 w-3 rounded-full bg-white/80" />
                  <div
                    className={`h-1.5 w-11 rounded-full bg-[#728993] ${
                      strike ? "line-through decoration-[#153B2B] decoration-2" : ""
                    }`}
                  />
                </div>
                {strike && (
                  <div className="absolute left-8 right-10 top-5 h-0.5 rounded-full bg-[#153B2B]" />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function CalendarPreview({ preferences, mode = "week" }: CalendarPreviewProps) {
  return (
    <div className="flex min-h-full items-center justify-center bg-[#EEEEEE] p-4 xl:p-6">
      {mode === "day" ? (
        <DayPreview preferences={preferences} />
      ) : (
        <WeekPreview preferences={preferences} />
      )}
    </div>
  );
}
