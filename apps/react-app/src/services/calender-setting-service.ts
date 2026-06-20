import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import instance, { getApiBase } from "../lib/axios-instance";
import { getBackendErrorMessage } from "@/utils/form-errors";
import { useIntl } from "react-intl";
import { toast } from "react-toastify";
import { getAuthTenant } from "@jadwalh-field/utils";
import {
  DEFAULT_CALENDAR_SETTINGS,
  type CalendarPersonalSettings,
  type ColorApplyType,
  type ColorRule,
  type ColorRuleFormValues,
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

/** Request body for `POST/PUT .../member/settings/schedule/colors` (no id in body). */
export interface ScheduleColorRuleBody {
  color: string;
  apply_type: ColorApplyType;
  apply_value: string;
}

/** Create vs update: `id` present → `PUT .../colors/:id`; omitted → `POST .../colors`. */
export type AssignColorRulePayload = ScheduleColorRuleBody & {
  id?: number;
};

const getCalendarSettingsUrl = () =>
  `${getApiBase()}/${getAuthTenant()}/member/settings/schedule`;

const getScheduleColorsUrl = () =>
  `${getApiBase()}/${getAuthTenant()}/member/settings/schedule/colors`;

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

function normalizeColorApplyType(raw: unknown): ColorApplyType | null {
  const s = String(raw ?? "")
    .trim()
    .toLowerCase()
    .replace(/-/g, "_");
  if (s === "assigned_to" || s === "assignedto") return "assigned_to";
  if (s === "title_contains" || s === "titlecontains") return "title_contains";
  return null;
}

function parseColorRuleRow(raw: unknown): ColorRule | null {
  if (raw == null || typeof raw !== "object" || Array.isArray(raw)) return null;
  const o = raw as Record<string, unknown>;

  const idRaw = o.id;
  const id =
    typeof idRaw === "number" && Number.isFinite(idRaw) ? idRaw : Number(idRaw);
  if (!Number.isFinite(id)) return null;

  const color = String(o.color ?? "").trim();
  if (!color) return null;

  const apply_type =
    normalizeColorApplyType(o.apply_type) ??
    normalizeColorApplyType(o.applyMode);
  if (!apply_type) return null;

  const legacyValue =
    apply_type === "assigned_to"
      ? (o.userId ?? o.apply_value)
      : (o.titleContains ?? o.apply_value);
  const apply_value = String(legacyValue ?? "").trim();

  const sortRaw = o.sort_order;
  const sort_order =
    typeof sortRaw === "number" && Number.isFinite(sortRaw)
      ? sortRaw
      : Number(sortRaw) || 0;

  return { id, color, apply_type, apply_value, sort_order };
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
  const firstDayOfWeekRaw = pickStr(base, "first_day_of_week");
  const customText = pickNullableStr(base, "custom_information_text");

  const settings: CalendarPersonalSettings = {
    ...DEFAULT_CALENDAR_SETTINGS,
    appointment_layout:
      appointmentLayoutRaw === "stacked"
        ? "stacked"
        : appointmentLayoutRaw === "nested"
          ? "nested"
          : DEFAULT_CALENDAR_SETTINGS.appointment_layout,
    completed_styling: normalizeCompletedStyling(completedRaw),
    day_view_orientation:
      dayViewOrientationRaw === "horizontal"
        ? "horizontal"
        : dayViewOrientationRaw === "vertical"
          ? "vertical"
          : DEFAULT_CALENDAR_SETTINGS.day_view_orientation,
    first_day_of_week:
      firstDayOfWeekRaw ?? DEFAULT_CALENDAR_SETTINGS.first_day_of_week,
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

  const colorRules = rulesRaw
    .map(parseColorRuleRow)
    .filter((r): r is ColorRule => r != null)
    .sort((a, b) => a.sort_order - b.sort_order);

  const hasCompletedCalendarSetup =
    pickBool(base, "has_completed_calendar_setup") ??
    pickBool(base, "complete_calendar_setup") ??
    false;

  return { settings, colorRules, hasCompletedCalendarSetup };
}

export function toAssignColorRulePayload(
  draft: ColorRuleFormValues,
): AssignColorRulePayload {
  const apply_type: ColorApplyType =
    draft.applyMode === "titleContains" ? "title_contains" : "assigned_to";
  const apply_value =
    apply_type === "assigned_to"
      ? String(draft.userId ?? "").trim()
      : String(draft.titleContains ?? "").trim();

  const idNum =
    draft.id !== undefined && draft.id !== "" ? Number(draft.id) : Number.NaN;

  const payload: AssignColorRulePayload = {
    color: draft.color,
    apply_type,
    apply_value,
  };
  if (Number.isFinite(idNum)) {
    payload.id = idNum;
  }
  return payload;
}

function scheduleColorRuleBodyFromPayload(
  payload: AssignColorRulePayload,
): ScheduleColorRuleBody {
  return {
    color: payload.color,
    apply_type: payload.apply_type,
    apply_value: payload.apply_value,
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

/** `POST` new rule (body only) or `PUT` existing `.../colors/:id` (same body). */
export const saveScheduleColorRule = async (
  payload: AssignColorRulePayload,
) => {
  const body = scheduleColorRuleBodyFromPayload(payload);
  const base = getScheduleColorsUrl();
  if (payload.id != null && Number.isFinite(payload.id)) {
    const response = await instance.put(
      `${base}/${encodeURIComponent(String(payload.id))}`,
      body,
    );
    return response.data;
  }
  const response = await instance.post(base, body);
  return response.data;
};

export const deleteAssignColorRule = async (ruleId: string) => {
  await instance.delete(
    `${getScheduleColorsUrl()}/${encodeURIComponent(ruleId)}`,
  );
};

export const reorderAssignColorRules = async (ruleIds: string[]) => {
  const response = await instance.patch(`${getScheduleColorsUrl()}/reorder`, {
    color_rules: ruleIds,
  });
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
      saveScheduleColorRule(payload),
    onSuccess: () => {
      if (options?.showSuccessToast !== false) {
        toast.success(formatMessage({ id: "changedSuccessfully" }));
      }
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
  const { formatMessage } = useIntl();
  return useMutation({
    mutationFn: (ruleIds: string[]) => reorderAssignColorRules(ruleIds),
    onSuccess: () => {
      toast.success(formatMessage({ id: "changedSuccessfully" }));
      options?.onSuccess?.();
    },
    onError: (error) => {
      calendarMutationOnError(error, options?.onError);
    },
  });
}
