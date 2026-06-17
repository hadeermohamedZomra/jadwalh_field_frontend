import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";

dayjs.extend(utc);
dayjs.extend(timezone);

function formatTimezoneOffsetLabel(tz: string | undefined): string {
  if (!tz?.trim()) return "";
  try {
    const offsetMinutes = dayjs().tz(tz).utcOffset();
    const sign = offsetMinutes >= 0 ? "+" : "-";
    const abs = Math.abs(offsetMinutes);
    const hours = Math.floor(abs / 60);
    const minutes = abs % 60;
    if (minutes === 0) return `GMT${sign}${hours}`;
    return `GMT${sign}${hours}:${String(minutes).padStart(2, "0")}`;
  } catch {
    return "";
  }
}

/** e.g. Jun 14, 2026, 4:24 PM GMT+3 */
export function formatQuoteTemplateLastChanged(
  isoDate: string | null | undefined,
  timezoneCode: string | undefined,
  locale: string,
): string {
  if (!isoDate?.trim()) return "—";
  const displayLocale = locale.startsWith("ar") ? "ar" : "en-US";
  const tz = timezoneCode?.trim() || undefined;
  try {
    const parsed = tz ? dayjs(isoDate).tz(tz) : dayjs(isoDate);
    if (!parsed.isValid()) return "—";
    const datePart = parsed.locale(displayLocale).format("MMM D, YYYY");
    const timePart = parsed.locale(displayLocale).format("h:mm A");
    const tzLabel = formatTimezoneOffsetLabel(tz);
    return tzLabel
      ? `${datePart}, ${timePart} ${tzLabel}`
      : `${datePart}, ${timePart}`;
  } catch {
    return "—";
  }
}
