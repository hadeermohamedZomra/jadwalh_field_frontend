/**
 * Service duration dropdown — product spec: 15m–45m in 15m steps, then 1h default,
 * then 30m steps through 12h. Values are always **minutes as string** for API/form consistency.
 */

export const DEFAULT_SERVICE_DURATION_MINUTES = "60";

/** Ordered minute values (matches FALLBACK_DURATION_TO_MINUTES in mappers). */
export const SERVICE_DURATION_MINUTES_ORDER = [
  15, 30, 45, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330, 360, 390, 420, 450, 480, 510, 540,
  570, 600, 630, 660, 690, 720,
] as const;

export function serviceDurationLabelEn(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

/** Arabic labels aligned with product spec (15m–12h). */
const AR_LABEL: Record<number, string> = {
  15: "15 دقيقة",
  30: "30 دقيقة",
  45: "45 دقيقة",
  60: "ساعة",
  90: "ساعة و 30 دقيقة",
  120: "ساعتان",
  150: "ساعتان و 30 دقيقة",
  180: "3 ساعات",
  210: "3 ساعات و 30 دقيقة",
  240: "4 ساعات",
  270: "4 ساعات و 30 دقيقة",
  300: "5 ساعات",
  330: "5 ساعات و 30 دقيقة",
  360: "6 ساعات",
  390: "6 ساعات و 30 دقيقة",
  420: "7 ساعات",
  450: "7 ساعات و 30 دقيقة",
  480: "8 ساعات",
  510: "8 ساعات و 30 دقيقة",
  540: "9 ساعات",
  570: "9 ساعات و 30 دقيقة",
  600: "10 ساعات",
  630: "10 ساعات و 30 دقيقة",
  660: "11 ساعات",
  690: "11 ساعات و 30 دقيقة",
  720: "12 ساعة",
};

export function serviceDurationLabelAr(minutes: number): string {
  return AR_LABEL[minutes] ?? serviceDurationLabelEn(minutes);
}

export function buildServiceDurationSelectOptions(
  locale: string,
): { value: string; text: string }[] {
  const useAr = locale.toLowerCase().startsWith("ar");
  return SERVICE_DURATION_MINUTES_ORDER.map((m) => ({
    value: String(m),
    text: useAr ? serviceDurationLabelAr(m) : serviceDurationLabelEn(m),
  }));
}
