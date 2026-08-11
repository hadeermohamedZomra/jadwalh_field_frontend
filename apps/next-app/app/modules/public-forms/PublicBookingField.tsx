import { useMemo, useState } from "react";
import { useIntl } from "react-intl";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";
import { getBrowserTimezone } from "@jadwalh-field/utils";
import { useGetProfileData } from "@/app/services/public-profile-service";
import type { HydratedBuilderQuestion } from "@/app/modules/form-builder-shared/form-builder-hydrate";
import type { PublicBookingValue } from "./public-form-values";

export interface PublicBookingFieldProps {
  question: HydratedBuilderQuestion;
  value: PublicBookingValue | null;
  onChange: (value: PublicBookingValue | null) => void;
}

interface BookingTimeSlot {
  id: string;
  startHour: number;
  durationMinutes: number;
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function monthStart(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function sameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function buildMonthGrid(date: Date): Date[] {
  const firstDay = monthStart(date);
  const gridStart = addDays(firstDay, -firstDay.getDay());
  return Array.from({ length: 35 }, (_, index) => addDays(gridStart, index));
}

function buildBookingSlots(): BookingTimeSlot[] {
  return Array.from({ length: 8 }, (_, index) => ({
    id: `slot-${index + 9}`,
    startHour: index + 9,
    durationMinutes: 60,
  }));
}

export function PublicBookingField({
  value,
  onChange,
}: PublicBookingFieldProps) {
  const intl = useIntl();
  const isRTL = intl.locale.toLowerCase().startsWith("ar");
  const { data: profileData } = useGetProfileData();

  const today = useMemo(() => startOfDay(new Date()), []);
  const [visibleMonth, setVisibleMonth] = useState<Date>(() => monthStart(today));
  const bookingSlots = useMemo(() => buildBookingSlots(), []);

  const tenantTimezone = profileData?.regional_settings?.timezone?.trim() ?? "";
  const resolvedTimezone = useMemo(
    () => getBrowserTimezone(tenantTimezone || "Africa/Cairo"),
    [tenantTimezone],
  );

  const monthDays = useMemo(() => buildMonthGrid(visibleMonth), [visibleMonth]);
  const weekDays = useMemo(() => {
    const sunday = new Date(2026, 7, 2);
    return Array.from({ length: 7 }, (_, index) =>
      intl.formatDate(addDays(sunday, index), {
        weekday: "short",
        timeZone: resolvedTimezone,
      }),
    );
  }, [intl, resolvedTimezone]);

  const selectedDate = useMemo(() => {
    if (!value?.date) return today;
    const parsed = new Date(`${value.date}T00:00:00`);
    return Number.isNaN(parsed.getTime()) ? today : parsed;
  }, [value?.date, today]);

  const selectedDateLabel = useMemo(
    () =>
      intl.formatDate(selectedDate, {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
        timeZone: resolvedTimezone,
      }),
    [intl, resolvedTimezone, selectedDate],
  );

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(240px,0.9fr)]">
      <div className="rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-sm">
        <p className="text-sm font-semibold text-[#4F46E5]">
          {intl.formatMessage({
            id: "settings.requestsBookings.questionTitle.chooseDateTime",
          })}
        </p>

        <div className="mt-4 rounded-xl border border-[#E5E7EB] bg-[#FBFCFD] p-3">
          <div className="mb-3 flex items-center justify-between">
            <button
              type="button"
              onClick={() =>
                setVisibleMonth(
                  new Date(
                    visibleMonth.getFullYear(),
                    visibleMonth.getMonth() - 1,
                    1,
                  ),
                )
              }
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[#C7D2FE] bg-[#EEF2FF] text-[#4F46E5] transition hover:border-[#4F46E5] hover:bg-[#E0E7FF]"
              aria-label={intl.formatMessage({
                id: "settings.requestsBookings.booking.previousMonth",
              })}
            >
              {isRTL ? <FiChevronRight size={16} /> : <FiChevronLeft size={16} />}
            </button>
            <p className="text-sm font-semibold text-[#111827]">
              {intl.formatDate(visibleMonth, {
                month: "long",
                year: "numeric",
                timeZone: resolvedTimezone,
              })}
            </p>
            <button
              type="button"
              onClick={() =>
                setVisibleMonth(
                  new Date(
                    visibleMonth.getFullYear(),
                    visibleMonth.getMonth() + 1,
                    1,
                  ),
                )
              }
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[#C7D2FE] bg-[#EEF2FF] text-[#4F46E5] transition hover:border-[#4F46E5] hover:bg-[#E0E7FF]"
              aria-label={intl.formatMessage({
                id: "settings.requestsBookings.booking.nextMonth",
              })}
            >
              {isRTL ? <FiChevronLeft size={16} /> : <FiChevronRight size={16} />}
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">
            {weekDays.map((dayLabel, index) => (
              <span key={`${dayLabel}-${index}`} className="py-1">
                {dayLabel}
              </span>
            ))}
          </div>

          <div className="mt-2 grid grid-cols-7 gap-1">
            {monthDays.map((day) => {
              const inMonth = day.getMonth() === visibleMonth.getMonth();
              const isPast = day.getTime() < today.getTime();
              const isSelected = sameDay(day, selectedDate);
              const isToday = sameDay(day, today);
              return (
                <button
                  key={day.toISOString()}
                  type="button"
                  disabled={isPast}
                  onClick={() => {
                    const date = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
                    onChange({
                      date,
                      slotId: value?.slotId ?? "",
                    });
                    setVisibleMonth(monthStart(day));
                  }}
                  className={`flex h-9 items-center justify-center rounded-lg text-sm transition disabled:cursor-not-allowed disabled:opacity-30 ${
                    isSelected
                      ? "bg-[#4F46E5] font-semibold text-white"
                      : inMonth
                        ? "text-[#111827] hover:bg-[#EEF2F6]"
                        : "text-[#9CA3AF] hover:bg-[#F3F4F6]"
                  } ${isToday && !isSelected ? "border border-[#4F46E5]" : ""}`}
                >
                  {day.getDate()}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-[#E5E7EB] bg-white px-4 py-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#6B7280]">
            {intl.formatMessage({ id: "settings.timezone" })}
          </p>
          <p className="mt-1 text-sm font-medium text-[#111827]">{resolvedTimezone}</p>
        </div>
      </div>

      <div className="rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wide text-[#6B7280]">
          {intl.formatMessage({
            id: "settings.requestsBookings.booking.selectedDateLabel",
          })}
        </p>
        <p className="mt-1 text-sm font-semibold text-[#111827]">{selectedDateLabel}</p>
        <p className="mt-2 text-sm text-[#6B7280]">
          {intl.formatMessage({
            id: "settings.requestsBookings.booking.estimatedDuration",
          })}
        </p>

        <div className="mt-4 flex max-h-[320px] flex-col gap-2 overflow-y-auto pe-1">
          {bookingSlots.map((slot) => {
            const start = new Date(selectedDate);
            start.setHours(slot.startHour, 0, 0, 0);
            const end = new Date(start);
            end.setMinutes(end.getMinutes() + slot.durationMinutes);
            const slotLabel = `${intl.formatDate(start, {
              hour: "numeric",
              minute: "2-digit",
              timeZone: resolvedTimezone,
            })} - ${intl.formatDate(end, {
              hour: "numeric",
              minute: "2-digit",
              timeZone: resolvedTimezone,
            })}`;
            const selected = value?.slotId === slot.id;

            return (
              <button
                key={slot.id}
                type="button"
                onClick={() =>
                  onChange({
                    date: value?.date ?? "",
                    slotId: slot.id,
                  })
                }
                className={`rounded-xl border px-4 py-3 text-start text-sm transition ${
                  selected
                    ? "border-[#4F46E5] bg-[#EEF2FF] font-semibold text-[#4F46E5]"
                    : "border-[#E5E7EB] bg-white text-[#111827] hover:bg-[#F9FAFB]"
                }`}
              >
                {slotLabel}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
