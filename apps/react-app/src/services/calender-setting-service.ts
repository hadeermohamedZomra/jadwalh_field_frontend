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
} from "@/modules/settings/components/calendar/types";

export interface CalendarSettingsPayload {
  daySheetPropertyMap: boolean;
  daySheetNotes: boolean;
  daySheetCustomInfo: boolean;
  daySheetCustomInfoText: string;
  appointmentLayout: string;
  completedStyle: string;
  dayOrientation: string;
  showWeekends: boolean;
}

export interface AssignColorRulePayload {
  id: string;
  color: string;
  applyMode: string;
  userId: string;
  titleContains: string;
}

const getCalendarSettingsUrl = () =>
  `${getApiBase()}/${getAuthTenant()}/member/settings/calendar`;

const getAssignColorRuleUrl = () =>
  `${getApiBase()}/${getAuthTenant()}/member/settings/calendar/assign-color-rule`;

// --- Dummy calendar API (until `member/settings/calendar` is deployed) ---
/** Set `VITE_CALENDAR_SETTINGS_DUMMY=1` to always use dummy data (no GET). */
const FORCE_DUMMY_CALENDAR =
  import.meta.env.VITE_CALENDAR_SETTINGS_DUMMY === "true" ||
  import.meta.env.VITE_CALENDAR_SETTINGS_DUMMY === "1";

let calendarSettingsDummyMode = false;

type DummyCalendarState = {
  settings: CalendarPersonalSettings;
  colorRules: ColorRule[];
};

let dummyCalendarState: DummyCalendarState | null = null;

/** Sample GET body shape (snake_case + `data` wrap) for `parseCalendarSettingsResponse`. */
export const DUMMY_CALENDAR_SETTINGS_SEED: unknown = {
  data: {
    appointment_layout: "nested",
    completed_style: "strikethrough",
    day_orientation: "horizontal",
    show_weekends: true,
    day_sheet_property_map: true,
    day_sheet_notes: true,
    day_sheet_custom_info: true,
    day_sheet_custom_info_text: "Sample day sheet line (dummy API)",
    color_rules: [
      {
        id: "dummy-rule-1",
        color: "#1565C0",
        apply_mode: "assignedTo",
        user_id: "1",
        title_contains: "",
      },
      {
        id: "dummy-rule-2",
        color: "#C2185B",
        apply_mode: "titleContains",
        user_id: "",
        title_contains: "HV",
      },
    ],
  },
};

function isCalendarSettingsEndpointMissing(error: unknown): boolean {
  const status = (error as { response?: { status?: number } })?.response
    ?.status;
  return status === 404 || status === 405 || status === 501;
}

function ensureDummyState(): DummyCalendarState {
  if (!dummyCalendarState) {
    const parsed = parseCalendarSettingsResponse(DUMMY_CALENDAR_SETTINGS_SEED);
    dummyCalendarState = {
      settings: { ...parsed.settings },
      colorRules: parsed.colorRules.map((r) => ({ ...r })),
    };
  }
  return dummyCalendarState;
}

function dummyStateToApiBody(): unknown {
  const { settings: s, colorRules } = ensureDummyState();
  return {
    data: {
      appointment_layout: s.appointmentLayout,
      completed_style: s.completedStyle,
      day_orientation: s.dayOrientation,
      show_weekends: s.showWeekends,
      day_sheet_property_map: s.daySheetPropertyMap,
      day_sheet_notes: s.daySheetNotes,
      day_sheet_custom_info: s.daySheetCustomInfo,
      day_sheet_custom_info_text: s.daySheetCustomInfoText,
      color_rules: colorRules.map((r) => ({
        id: r.id,
        color: r.color,
        apply_mode: r.applyMode,
        user_id: r.userId,
        title_contains: r.titleContains,
      })),
    },
  };
}

function mergeSettingsPayload(
  s: CalendarPersonalSettings,
  p: CalendarSettingsPayload,
): CalendarPersonalSettings {
  return {
    ...s,
    daySheetPropertyMap: p.daySheetPropertyMap,
    daySheetNotes: p.daySheetNotes,
    daySheetCustomInfo: p.daySheetCustomInfo,
    daySheetCustomInfoText: p.daySheetCustomInfoText,
    appointmentLayout: p.appointmentLayout === "stacked" ? "stacked" : "nested",
    completedStyle:
      p.completedStyle === "strikethrough" ? "strikethrough" : "grayed",
    dayOrientation:
      p.dayOrientation === "horizontal" ? "horizontal" : "vertical",
    showWeekends: p.showWeekends,
  };
}

/** True while GET fell back to dummy or `VITE_CALENDAR_SETTINGS_DUMMY` is set. */
export function isCalendarSettingsDummyMode(): boolean {
  return calendarSettingsDummyMode;
}

/** Laravel / nested `{ data: ... }` unwrap (max depth). */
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
  return (cur != null && typeof cur === "object" && !Array.isArray(cur)
    ? cur
    : {}) as Record<string, unknown>;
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

function mapRuleRow(row: Record<string, unknown>): ColorRule | null {
  const id = pickStr(row, "id", "rule_id");
  if (!id) return null;
  const modeRaw = pickStr(row, "apply_mode", "applyMode") ?? "assignedTo";
  const applyMode: ColorApplyMode =
    modeRaw === "titleContains" ? "titleContains" : "assignedTo";
  return {
    id,
    color: pickStr(row, "color", "hex") ?? "#1565C0",
    applyMode,
    userId: pickStr(row, "user_id", "userId") ?? "",
    titleContains: pickStr(row, "title_contains", "titleContains") ?? "",
  };
}

/** Normalize GET `.../settings/calendar` into UI models. */
export function parseCalendarSettingsResponse(body: unknown): {
  settings: CalendarPersonalSettings;
  colorRules: ColorRule[];
} {
  const root = unwrapResponseBody(body);
  const nested =
    root.settings != null && typeof root.settings === "object"
      ? (root.settings as Record<string, unknown>)
      : root;
  const base =
    root.calendar != null && typeof root.calendar === "object"
      ? (root.calendar as Record<string, unknown>)
      : nested;

  const appointmentLayout = pickStr(
    base,
    "appointmentLayout",
    "appointment_layout",
  );
  const completedStyle = pickStr(
    base,
    "completedStyle",
    "completed_style",
  );
  const dayOrientation = pickStr(base, "dayOrientation", "day_orientation");

  const settings: CalendarPersonalSettings = {
    ...DEFAULT_CALENDAR_SETTINGS,
    appointmentLayout:
      appointmentLayout === "stacked" ? "stacked" : "nested",
    completedStyle:
      completedStyle === "strikethrough" ? "strikethrough" : "grayed",
    dayOrientation:
      dayOrientation === "horizontal" ? "horizontal" : "vertical",
    showWeekends:
      pickBool(base, "showWeekends", "show_weekends") ??
      DEFAULT_CALENDAR_SETTINGS.showWeekends,
    daySheetPropertyMap:
      pickBool(base, "daySheetPropertyMap", "day_sheet_property_map") ??
      DEFAULT_CALENDAR_SETTINGS.daySheetPropertyMap,
    daySheetNotes:
      pickBool(base, "daySheetNotes", "day_sheet_notes") ??
      DEFAULT_CALENDAR_SETTINGS.daySheetNotes,
    daySheetCustomInfo:
      pickBool(base, "daySheetCustomInfo", "day_sheet_custom_info") ??
      DEFAULT_CALENDAR_SETTINGS.daySheetCustomInfo,
    daySheetCustomInfoText:
      pickStr(
        base,
        "daySheetCustomInfoText",
        "day_sheet_custom_info_text",
      ) ?? DEFAULT_CALENDAR_SETTINGS.daySheetCustomInfoText,
  };

  const rulesRaw =
    (Array.isArray(root.color_rules) ? root.color_rules : null) ??
    (Array.isArray(root.colorRules) ? root.colorRules : null) ??
    (Array.isArray(root.assign_color_rules) ? root.assign_color_rules : null) ??
    (Array.isArray(base.color_rules) ? base.color_rules : null) ??
    (Array.isArray(base.colorRules) ? base.colorRules : null) ??
    (Array.isArray(base.assign_color_rules) ? base.assign_color_rules : null) ??
    [];

  const colorRules = (rulesRaw as unknown[])
    .map((r) =>
      r != null && typeof r === "object" && !Array.isArray(r)
        ? mapRuleRow(r as Record<string, unknown>)
        : null,
    )
    .filter((r): r is ColorRule => r != null);

  return { settings, colorRules };
}

export function toCalendarSettingsPayload(
  s: CalendarPersonalSettings,
): CalendarSettingsPayload {
  return {
    daySheetPropertyMap: s.daySheetPropertyMap,
    daySheetNotes: s.daySheetNotes,
    daySheetCustomInfo: s.daySheetCustomInfo,
    daySheetCustomInfoText: s.daySheetCustomInfoText,
    appointmentLayout: s.appointmentLayout,
    completedStyle: s.completedStyle,
    dayOrientation: s.dayOrientation,
    showWeekends: s.showWeekends,
  };
}

export function toAssignColorRulePayload(rule: ColorRule): AssignColorRulePayload {
  return {
    id: rule.id,
    color: rule.color,
    applyMode: rule.applyMode,
    userId: rule.userId,
    titleContains: rule.titleContains,
  };
}

export const getCalendarSettings = async () => {
  if (FORCE_DUMMY_CALENDAR) {
    calendarSettingsDummyMode = true;
    return dummyStateToApiBody();
  }
  try {
    const response = await instance.get(getCalendarSettingsUrl());
    calendarSettingsDummyMode = false;
    dummyCalendarState = null;
    return response.data;
  } catch (e) {
    if (isCalendarSettingsEndpointMissing(e)) {
      calendarSettingsDummyMode = true;
      return dummyStateToApiBody();
    }
    throw e;
  }
};

export const updateCalendarSettings = async (payload: CalendarSettingsPayload) => {
  if (calendarSettingsDummyMode) {
    const st = ensureDummyState();
    st.settings = mergeSettingsPayload(st.settings, payload);
    return dummyStateToApiBody();
  }
  const response = await instance.put(getCalendarSettingsUrl(), payload);
  return response.data;
};

export const updateAssignColorRule = async (rule: AssignColorRulePayload) => {
  if (calendarSettingsDummyMode) {
    const st = ensureDummyState();
    const id =
      rule.id?.trim() !== ""
        ? rule.id
        : `dummy-rule-${typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : Date.now()}`;
    const next: ColorRule = {
      id,
      color: rule.color,
      applyMode:
        rule.applyMode === "titleContains" ? "titleContains" : "assignedTo",
      userId: rule.userId,
      titleContains: rule.titleContains,
    };
    const i = st.colorRules.findIndex((r) => r.id === id);
    if (i >= 0) st.colorRules[i] = next;
    else st.colorRules.push(next);
    return dummyStateToApiBody();
  }
  const response = await instance.put(getAssignColorRuleUrl(), rule);
  return response.data;
};

export const deleteAssignColorRule = async (ruleId: string) => {
  if (calendarSettingsDummyMode) {
    const st = ensureDummyState();
    st.colorRules = st.colorRules.filter((r) => r.id !== ruleId);
    return;
  }
  await instance.delete(
    `${getAssignColorRuleUrl()}/${encodeURIComponent(ruleId)}`,
  );
};

export const reorderAssignColorRules = async (ruleIds: string[]) => {
  if (calendarSettingsDummyMode) {
    const st = ensureDummyState();
    const byId = new Map(st.colorRules.map((r) => [r.id, r]));
    st.colorRules = ruleIds
      .map((id) => byId.get(id))
      .filter((r): r is ColorRule => Boolean(r));
    return dummyStateToApiBody();
  }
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
  /** When false, skip the generic success toast (e.g. calendar settings autosave). Default true. */
  showSuccessToast?: boolean;
  /** When false, do not invalidate `calendarSettings` (avoids refetch wiping local form state). Default true. */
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
