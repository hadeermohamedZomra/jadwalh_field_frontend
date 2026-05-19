import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import instance, { getApiBase } from "../lib/axios-instance";
import { getBackendErrorMessage } from "@/utils/form-errors";
import { useIntl } from "react-intl";
import { toast } from "react-toastify";
import { getAuthTenant } from "@jadwalh-field/utils";
import {
  DEFAULT_CALENDAR_SETTINGS,
  type CalendarPersonalSettings,
  type ColorApplyMode,
  type ColorRule,
  type CompletedStyling,
} from "@/modules/settings/components/calendar/types";

/** PUT body for `member/settings/schedule` — same shape as GET settings object. */
export type CalendarSettingsPayload = CalendarPersonalSettings;

/** Partial PATCH for a single wizard step. */
export type CalendarScheduleStepPatch = Partial<
  Pick<
    CalendarPersonalSettings,
    | "appointment_layout"
    | "completed_styling"
    | "day_view_orientation"
    | "show_weekends"
  >
> & {
  complete_calendar_setup?: boolean;
};

export interface AssignColorRulePayload {
  id: string;
  color: string;
  applyMode: string;
  userId: string;
  titleContains: string;
}

const getCalendarSettingsUrl = () =>
  `${getApiBase()}/${getAuthTenant()}/member/settings/schedule`;

const getAssignColorRuleUrl = () =>
  `${getApiBase()}/${getAuthTenant()}/member/settings/calendar/assign-color-rule`;

function unwrapResponseBody(body: unknown): Record<string, unknown> {
  let cur: unknown = body;
  for (let i = 0; i < 4; i += 1) {
    if (cur != null && typeof cur === "object" && !Array.isArray(cur)) {
      const o = cur as Record<string, unknown>;
      if ("data" in o && o.data != null) {
        cur = o.data;
        continue;
      }
    }
    break;
  }
  return (
    cur != null && typeof cur === "object" && !Array.isArray(cur) ? cur : {}
  ) as Record<string, unknown>;
}

function pickNullableStr(
  obj: Record<string, unknown>,
  ...keys: string[]
): string | null | undefined {
  for (const k of keys) {
    if (!(k in obj)) continue;
    const v = obj[k];
    if (v == null) return v as null | undefined;
    const s = String(v).trim();
    return s === "" ? null : s;
  }
  return undefined;
}

function normalizeCompletedStyling(raw: string | undefined): CompletedStyling {
  if (raw === "strike_through") return "strike_through";
  if (raw === "grayed_out") return "grayed_out";
  return DEFAULT_CALENDAR_SETTINGS.completed_styling;
}

function pickStr(
  obj: Record<string, unknown>,
  ...keys: string[]
): string | undefined {
  for (const k of keys) {
    if (!(k in obj)) continue;
    const v = obj[k];
    if (v == null) continue;
    const s = String(v).trim();
    if (s !== "") return s;
  }
  return undefined;
}

function pickBool(
  obj: Record<string, unknown>,
  ...keys: string[]
): boolean | undefined {
  for (const k of keys) {
    if (!(k in obj)) continue;
    const v = obj[k];
    if (typeof v === "boolean") return v;
    if (v === 0 || v === 1) return Boolean(v);
    if (v === "0" || v === "1") return v === "1";
  }
  return undefined;
}

/** Normalize GET schedule settings (+ optional `color_rules`) for the calendar tab. */
export function parseCalendarSettingsResponse(body: unknown): {
  settings: CalendarPersonalSettings;
  colorRules: ColorRule[];
  hasCompletedCalendarSetup: boolean;
} {
  const root = unwrapResponseBody(body);
  const nested =
    root.settings != null && typeof root.settings === "object"
      ? (root.settings as Record<string, unknown>)
      : root;
  const base =
    root.schedule != null && typeof root.schedule === "object"
      ? (root.schedule as Record<string, unknown>)
      : nested;

  const appointmentLayoutRaw = pickStr(
    base,
    "appointment_layout",
    "appointmentLayout",
  );
  const completedRaw = pickStr(base, "completed_styling");
  const dayViewOrientationRaw = pickStr(base, "day_view_orientation");
  const customText = pickNullableStr(base, "custom_information_text");

  const settings: CalendarPersonalSettings = {
    ...DEFAULT_CALENDAR_SETTINGS,
    appointment_layout:
      appointmentLayoutRaw === "stacked" ? "stacked" : "nested",
    completed_styling: normalizeCompletedStyling(completedRaw),
    day_view_orientation:
      dayViewOrientationRaw === "horizontal" ? "horizontal" : "vertical",
    show_weekends:
      pickBool(base, "show_weekends") ??
      DEFAULT_CALENDAR_SETTINGS.show_weekends,
    show_property_map:
      pickBool(base, "show_property_map") ??
      DEFAULT_CALENDAR_SETTINGS.show_property_map,
    show_notes_area:
      pickBool(base, "show_notes_area") ??
      DEFAULT_CALENDAR_SETTINGS.show_notes_area,
    show_custom_information:
      pickBool(base, "show_custom_information") ??
      DEFAULT_CALENDAR_SETTINGS.show_custom_information,
    custom_information_text:
      customText ?? DEFAULT_CALENDAR_SETTINGS.custom_information_text,
  };

  const rulesRaw =
    (Array.isArray(base.color_rules) ? base.color_rules : null) ?? [];

  const hasCompletedCalendarSetup =
    pickBool(base, "has_completed_calendar_setup") ??
    pickBool(base, "complete_calendar_setup") ??
    false;

  return { settings, colorRules: rulesRaw, hasCompletedCalendarSetup };
}

export function toAssignColorRulePayload(
  rule: ColorRule,
): AssignColorRulePayload {
  return {
    id: rule.id,
    color: rule.color,
    applyMode: rule.applyMode,
    userId: rule.userId,
    titleContains: rule.titleContains,
  };
}

export const getCalendarSettings = async () => {
  const response = await instance.get(getCalendarSettingsUrl());
  return response.data;
};

export const updateCalendarSettings = async (
  payload: CalendarSettingsPayload | CalendarScheduleStepPatch,
) => {
  const response = await instance.patch(getCalendarSettingsUrl(), payload);
  return response.data;
};

export const updateAssignColorRule = async (rule: AssignColorRulePayload) => {
  const response = await instance.put(getAssignColorRuleUrl(), rule);
  return response.data;
};

export const deleteAssignColorRule = async (ruleId: string) => {
  await instance.delete(
    `${getAssignColorRuleUrl()}/${encodeURIComponent(ruleId)}`,
  );
};

export const reorderAssignColorRules = async (ruleIds: string[]) => {
  const response = await instance.post(getAssignColorRuleUrl(), { ruleIds });
  return response.data;
};

export function useGetCalendarSettings() {
  return useQuery({
    queryKey: ["calendarSettings"],
    queryFn: getCalendarSettings,
    enabled: Boolean(getAuthTenant()),
  });
}

export type CalendarMutationOptions = {
  onSuccess?: () => void;
  onError?: (error: unknown) => void;
  showSuccessToast?: boolean;
  invalidateOnSuccess?: boolean;
};

function calendarMutationOnError(
  error: unknown,
  onError?: (error: unknown) => void,
) {
  const status = (error as { response?: { status?: number } })?.response
    ?.status;
  if (status === 422 || status === 409) {
    const msg = getBackendErrorMessage(error);
    if (msg) toast.error(msg);
  }
  onError?.(error);
}

export function useUpdateCalendarSettings(options?: CalendarMutationOptions) {
  const queryClient = useQueryClient();
  const { formatMessage } = useIntl();
  return useMutation({
    mutationFn: (payload: CalendarSettingsPayload) =>
      updateCalendarSettings(payload),
    onSuccess: () => {
      if (options?.invalidateOnSuccess !== false) {
        void queryClient.invalidateQueries({ queryKey: ["calendarSettings"] });
      }
      if (options?.showSuccessToast !== false) {
        toast.success(formatMessage({ id: "changedSuccessfully" }));
      }
      options?.onSuccess?.();
    },
    onError: (error) => {
      calendarMutationOnError(error, options?.onError);
    },
  });
}

/** PATCH a single schedule setting during calendar setup wizard steps. */
export function usePatchCalendarScheduleStep(options?: CalendarMutationOptions) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CalendarScheduleStepPatch) =>
      updateCalendarSettings(payload),
    onSuccess: () => {
      if (options?.invalidateOnSuccess !== false) {
        void queryClient.invalidateQueries({ queryKey: ["calendarSettings"] });
      }
      options?.onSuccess?.();
    },
    onError: (error) => {
      calendarMutationOnError(error, options?.onError);
    },
  });
}

export function useUpdateAssignColorRule(options?: CalendarMutationOptions) {
  const queryClient = useQueryClient();
  const { formatMessage } = useIntl();
  return useMutation({
    mutationFn: (payload: AssignColorRulePayload) =>
      updateAssignColorRule(payload),
    onSuccess: () => {
      if (options?.invalidateOnSuccess !== false) {
        void queryClient.invalidateQueries({ queryKey: ["calendarSettings"] });
      }
      if (options?.showSuccessToast !== false) {
        toast.success(formatMessage({ id: "changedSuccessfully" }));
      }
      options?.onSuccess?.();
    },
    onError: (error) => {
      calendarMutationOnError(error, options?.onError);
    },
  });
}

export function useDeleteAssignColorRule(options?: CalendarMutationOptions) {
  const queryClient = useQueryClient();
  const { formatMessage } = useIntl();
  return useMutation({
    mutationFn: (ruleId: string) => deleteAssignColorRule(ruleId),
    onSuccess: () => {
      if (options?.invalidateOnSuccess !== false) {
        void queryClient.invalidateQueries({ queryKey: ["calendarSettings"] });
      }
      if (options?.showSuccessToast !== false) {
        toast.success(formatMessage({ id: "changedSuccessfully" }));
      }
      options?.onSuccess?.();
    },
    onError: (error) => {
      calendarMutationOnError(error, options?.onError);
    },
  });
}

export function useReorderAssignColorRules(options?: CalendarMutationOptions) {
  const queryClient = useQueryClient();
  const { formatMessage } = useIntl();
  return useMutation({
    mutationFn: (ruleIds: string[]) => reorderAssignColorRules(ruleIds),
    onSuccess: () => {
      if (options?.invalidateOnSuccess !== false) {
        void queryClient.invalidateQueries({ queryKey: ["calendarSettings"] });
      }
      if (options?.showSuccessToast !== false) {
        toast.success(formatMessage({ id: "changedSuccessfully" }));
      }
      options?.onSuccess?.();
    },
    onError: (error) => {
      calendarMutationOnError(error, options?.onError);
    },
  });
}
