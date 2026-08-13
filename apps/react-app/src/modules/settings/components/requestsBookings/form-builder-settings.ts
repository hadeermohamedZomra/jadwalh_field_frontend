import type { FormEfficientSchedulingConfig } from "@/services/forms-service";

export type EfficientSchedulingMode =
  | "drive_time_limit"
  | "fixed_buffer"
  | "none";

export type BookingIntervalMinutes = 30 | 60 | 120 | 180 | 240;

const BOOKING_INTERVAL_MINUTES = new Set<number>([30, 60, 120, 180, 240]);

export interface FormBuilderSettingsValues {
  title: string;
  description: string;
  formPagesEnabled: boolean;
  isDefault: boolean;
  requireAssessmentApproval: boolean;
  serviceAreaEnabled: boolean;
  earliestBusinessDays: number;
  bookingIntervalMinutes: BookingIntervalMinutes;
  efficientSchedulingMode: EfficientSchedulingMode;
  driveTimeMinutes: number;
  fixedBufferMinutes: 30 | 60;
}

export function normalizeBookingIntervalMinutes(
  value: unknown,
  fallback: BookingIntervalMinutes = 30,
): BookingIntervalMinutes {
  if (value == null || value === "") return fallback;
  const n = Number(value);
  if (BOOKING_INTERVAL_MINUTES.has(n)) {
    return n as BookingIntervalMinutes;
  }
  return fallback;
}

export function normalizeEarliestBusinessDays(
  value: unknown,
  fallback = 1,
): number {
  if (value == null || value === "") return fallback;
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(1, Math.min(30, Math.round(n)));
}

export function normalizeDriveTimeMinutes(value: unknown, fallback = 30): number {
  if (value == null || value === "") return fallback;
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(1, Math.min(240, Math.round(n)));
}

export function normalizeFixedBufferMinutes(
  value: unknown,
  fallback: 30 | 60 = 30,
): 30 | 60 {
  if (value == null || value === "") return fallback;
  const n = Number(value);
  if (n === 60) return 60;
  if (n === 30) return 30;
  return fallback;
}

export function resolveEfficientSchedulingMode(
  config: FormEfficientSchedulingConfig | null | undefined,
): EfficientSchedulingMode {
  if (!config?.is_enabled) return "none";
  if (config.mode === "drive_time_limit") return "drive_time_limit";
  if (config.mode === "fixed_buffer") return "fixed_buffer";
  if (config.drive_time_minutes != null) return "drive_time_limit";
  if (config.buffer_minutes != null) return "fixed_buffer";
  return "none";
}

export function buildEfficientSchedulingPayload(
  values: Pick<
    FormBuilderSettingsValues,
    "efficientSchedulingMode" | "driveTimeMinutes" | "fixedBufferMinutes"
  >,
): FormEfficientSchedulingConfig {
  const mode = values.efficientSchedulingMode;
  if (mode === "none") {
    return {
      is_enabled: false,
      mode: null,
      drive_time_minutes: null,
      buffer_minutes: null,
    };
  }
  if (mode === "drive_time_limit") {
    return {
      is_enabled: true,
      mode: "drive_time_limit",
      drive_time_minutes: values.driveTimeMinutes,
      buffer_minutes: null,
    };
  }
  return {
    is_enabled: true,
    mode: "fixed_buffer",
    drive_time_minutes: null,
    buffer_minutes: values.fixedBufferMinutes,
  };
}
