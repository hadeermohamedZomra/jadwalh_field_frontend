import { useMemo, useState } from "react";
import dayjs from "dayjs";
import { useIntl } from "react-intl";
import type { CalendarEvent, CalendarPreferences } from "../types";
import { useCalendarEvents } from "@/services/calendar-service";
import {
  eventDayKey,
  eventMinutesFromMidnight,
  isCompletedCalendarEvent,
} from "./calendarEventUtils";

interface CalendarViewProps {
  preferences: CalendarPreferences;
}

const HOURS = Array.from({ length: 10 }, (_, index) => 8 + index);
const WORK_WEEK_DAYS = [1, 2, 3, 4, 5];
const FULL_WEEK_DAYS = [0, 1, 2, 3, 4, 5, 6];

const SAMPLE_EVENTS: CalendarEvent[] = [
  {
    id: "sample-1",
    title: "Assessment visit",
    start_date: dayjs().startOf("week").add(1, "day").format("YYYY-MM-DD"),
    start_time: "09:00",
    end_time: "11:00",
    status_key: 5,
    status_value: "Completed",
    color: "green",
    assignee_name: "Faisal",
  },
  {
    id: "sample-2",
    title: "Repair follow-up",
    start_date: dayjs().startOf("week").add(1, "day").format("YYYY-MM-DD"),
    start_time: "10:30",
    end_time: "12:00",
    color: "orange",
    assignee_name: "Sara",
  },
  {
    id: "sample-3",
    title: "Maintenance route",
    start_date: dayjs().startOf("week").add(3, "day").format("YYYY-MM-DD"),
    start_time: "12:00",
    end_time: "15:00",
    color: "blue",
    assignee_name: "Team A",
  },
  {
    id: "sample-4",
    title: "Anytime inspection",
    start_date: dayjs().startOf("week").add(5, "day").format("YYYY-MM-DD"),
    start_time: null,
    end_time: null,
    color: "yellow",
  },
];

const colorClass: Record<NonNullable<CalendarEvent["color"]>, string> = {
  green: "bg-[#E6F1E5] border-[#CEE4CC]",
  orange: "bg-[#FAEBDC] border-[#F0D3B6]",
  blue: "bg-[#E4F1FE] border-[#CAE0F3]",
  yellow: "bg-[#F4F0CB] border-[#E8DF9D]",
  slate: "bg-[#D9E1E5] border-[#C8D3D8]",
};

function startOfDisplayWeek() {
  return dayjs().startOf("week");
}

function formatHour(hour: number): string {
  if (hour === 12) return "12 PM";
  if (hour > 12) return `${hour - 12} PM`;
  return `${hour} AM`;
}

function eventTop(event: CalendarEvent): number {
  const minutes = eventMinutesFromMidnight(event.start_time);
  if (minutes == null) return 0;
  return Math.max(0, ((minutes - 8 * 60) / 60) * 72);
}

function eventHeight(event: CalendarEvent): number {
  const start = eventMinutesFromMidnight(event.start_time);
  const end = eventMinutesFromMidnight(event.end_time);
  if (start == null || end == null) return 44;
  return Math.max(44, ((end - start) / 60) * 72);
}

function CalendarEventCard({
  event,
  index,
  preferences,
}: {
  event: CalendarEvent;
  index: number;
  preferences: CalendarPreferences;
}) {
  const completed = isCompletedCalendarEvent(event);
  const greyOut =
    completed && preferences.completed_appointments_style === "grey_out";
  const strike =
    completed && preferences.completed_appointments_style === "strikethrough";
  const nested = preferences.appointment_layout === "nested";
  const left = nested ? `${8 + (index % 2) * 16}%` : `${4 + (index % 3) * 12}%`;
  const width = nested ? "82%" : "72%";

  return (
    <button
      type="button"
      className={`absolute overflow-hidden rounded-lg border p-2 text-start shadow-sm transition-transform hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D2B46] ${
        colorClass[event.color ?? "slate"]
      } ${greyOut ? "grayscale opacity-50" : ""}`}
      style={{
        top: event.start_time ? `${eventTop(event)}px` : "8px",
        height: event.start_time ? `${eventHeight(event)}px` : "44px",
        left,
        width,
      }}
      aria-label={event.title}
    >
      <div className="flex items-start gap-2">
        <div className="mt-0.5 h-3 w-3 rounded-full bg-white shadow-sm" />
        <div className="min-w-0">
          <div
            className={`truncate text-xs font-semibold text-[#2B4650] ${
              strike ? "line-through decoration-[#153B2B] decoration-2" : ""
            }`}
          >
            {event.title}
          </div>
          <div className="mt-1 truncate text-[10px] text-[#617782]">
            {event.start_time ?? "Any time"}
            {event.assignee_name ? ` · ${event.assignee_name}` : ""}
          </div>
        </div>
      </div>
    </button>
  );
}

function EmptyCalendarState() {
  const { formatMessage } = useIntl();
  return (
    <div className="absolute inset-x-8 top-28 rounded-2xl border border-dashed border-[#C9D4D8] bg-white/70 p-8 text-center">
      <h2 className="text-base font-semibold text-[#0D2B46]">
        {formatMessage({ id: "calendar.emptyTitle" })}
      </h2>
      <p className="mx-auto mt-2 max-w-sm text-sm text-[#64777F]">
        {formatMessage({ id: "calendar.emptyDescription" })}
      </p>
    </div>
  );
}

export function CalendarView({ preferences }: CalendarViewProps) {
  const { formatMessage, locale } = useIntl();
  const [view, setView] = useState<"week" | "day">("week");
  const weekStart = useMemo(() => startOfDisplayWeek(), []);
  const dayOffsets = preferences.show_weekends ? FULL_WEEK_DAYS : WORK_WEEK_DAYS;
  const days = dayOffsets.map((offset) => weekStart.add(offset, "day"));
  const queryStart = days[0]?.format("YYYY-MM-DD") ?? weekStart.format("YYYY-MM-DD");
  const queryEnd =
    days[days.length - 1]?.format("YYYY-MM-DD") ?? weekStart.add(6, "day").format("YYYY-MM-DD");
  const eventsQuery = useCalendarEvents({ start: queryStart, end: queryEnd });
  const events = eventsQuery.data?.length ? eventsQuery.data : SAMPLE_EVENTS;
  const visibleDays = view === "day" ? [dayjs()] : days;
  const isHorizontalDay =
    view === "day" && preferences.day_view_orientation === "horizontal";
  const isRtl = locale === "ar";

  return (
    <div className="flex min-h-full flex-col bg-[#EEEEEE] p-4 md:p-6" dir={isRtl ? "rtl" : "ltr"}>
      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-[#0D2B46]">
            {formatMessage({ id: "calendar.title" })}
          </h1>
          <p className="mt-1 text-sm text-[#64777F]">
            {formatMessage({ id: "calendar.subtitle" })}
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-xl bg-white p-1 shadow-sm">
          {(["week", "day"] as const).map((item) => (
            <button
              key={item}
              type="button"
              className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                view === item
                  ? "bg-[#0D2B46] text-white"
                  : "text-[#47616B] hover:bg-[#EEF3F4]"
              }`}
              onClick={() => setView(item)}
            >
              {formatMessage({ id: `calendar.view.${item}` })}
            </button>
          ))}
        </div>
      </div>

      <div className="relative min-h-0 flex-1 overflow-hidden rounded-2xl bg-white shadow-sm">
        {eventsQuery.isError && (
          <div className="border-b border-[#E4EAEC] bg-[#FFF8EA] px-4 py-2 text-sm text-[#755118]">
            {formatMessage({ id: "calendar.eventsFallback" })}
          </div>
        )}
        {isHorizontalDay ? (
          <div className="grid h-full min-h-[620px] grid-cols-[150px_1fr] overflow-auto thin-scrollbar">
            <div className="border-r border-[#E4EAEC] bg-[#F6F8F8] p-4">
              {Array.from({ length: 6 }, (_, index) => (
                <div key={index} className="mb-9 flex items-center gap-3">
                  <div className="h-8 w-8 rounded-full bg-[#DDE6E9]" />
                  <div className="h-4 w-16 rounded bg-[#DDE6E9]" />
                </div>
              ))}
            </div>
            <div className="relative min-w-[720px] bg-[linear-gradient(to_right,transparent_71px,#E8EEF0_72px)] bg-[length:72px_100%] p-4">
              <div className="mb-3 flex justify-between text-xs text-[#64777F]">
                {HOURS.map((hour) => (
                  <span key={hour}>{formatHour(hour)}</span>
                ))}
              </div>
              {events.map((event, index) => (
                <CalendarEventCard
                  key={event.id}
                  event={event}
                  index={index}
                  preferences={preferences}
                />
              ))}
            </div>
          </div>
        ) : (
          <div
            className="grid h-full min-h-[660px] overflow-auto thin-scrollbar"
            style={{
              gridTemplateColumns: `64px repeat(${visibleDays.length}, minmax(132px, 1fr))`,
            }}
          >
            <div className="sticky left-0 top-0 z-10 border-r border-[#E4EAEC] bg-white" />
            {visibleDays.map((day) => (
              <div
                key={day.format("YYYY-MM-DD")}
                className="sticky top-0 z-10 border-b border-l border-[#E4EAEC] bg-white px-3 py-4 text-center"
              >
                <div className="text-sm font-semibold text-[#0D2B46]">
                  {day.format("ddd")}
                </div>
                <div className="mx-auto mt-2 h-2 w-10 rounded-full bg-[#DDE6E9]" />
              </div>
            ))}
            <div className="relative border-r border-[#E4EAEC] bg-white text-[11px] text-[#788B92]">
              <div className="absolute left-2 top-4">{formatMessage({ id: "calendar.anyTime" })}</div>
              {HOURS.map((hour, index) => (
                <div
                  key={hour}
                  className="absolute left-2 -translate-y-1/2"
                  style={{ top: 64 + index * 72 }}
                >
                  {formatHour(hour)}
                </div>
              ))}
            </div>
            {visibleDays.map((day) => {
              const dayKey = day.format("YYYY-MM-DD");
              const dayEvents = events.filter((event) => eventDayKey(event) === dayKey);
              return (
                <div
                  key={dayKey}
                  className="relative min-h-[640px] border-l border-[#E4EAEC] bg-[linear-gradient(to_bottom,transparent_71px,#E8EEF0_72px)] bg-[length:100%_72px]"
                >
                  <div className="absolute inset-x-0 top-0 h-14 bg-[#EEF5F6]" />
                  {dayEvents.map((event, index) => (
                    <CalendarEventCard
                      key={event.id}
                      event={event}
                      index={index}
                      preferences={preferences}
                    />
                  ))}
                  {!dayEvents.length && visibleDays.length === 1 && <EmptyCalendarState />}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
