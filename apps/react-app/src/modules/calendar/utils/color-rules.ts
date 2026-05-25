import type { ColorRule } from "@/modules/settings/components/calendar/types";
import type { ScheduleVisit } from "../types";

const EVENT_COLOR_BACKGROUND_VAR = "--calendar-event-bg";
const EVENT_COLOR_BORDER_VAR = "--calendar-event-border";

function normalizeHexColor(value: string): string {
  const trimmed = value.trim().toLowerCase();
  if (!trimmed.startsWith("#")) return trimmed;

  let hex = trimmed.slice(1);
  if (/^[0-9a-f]{3}$/.test(hex)) {
    hex = hex
      .split("")
      .map((char) => char + char)
      .join("");
  }

  if (/^[0-9a-f]{6}$/.test(hex)) {
    return `#${hex}`;
  }

  return trimmed;
}

function matchesAssignedToRule(visit: ScheduleVisit, applyValue: string): boolean {
  const targetId = Number(applyValue.trim());
  if (!Number.isFinite(targetId)) return false;

  return (visit.AssigneeIds ?? []).includes(targetId);
}

function matchesTitleContainsRule(visit: ScheduleVisit, applyValue: string): boolean {
  const needle = applyValue.trim().toLowerCase();
  if (!needle) return false;

  return visit.Subject.toLowerCase().includes(needle);
}

function matchesColorRule(visit: ScheduleVisit, rule: ColorRule): boolean {
  if (rule.apply_type === "assigned_to") {
    return matchesAssignedToRule(visit, rule.apply_value);
  }

  if (rule.apply_type === "title_contains") {
    return matchesTitleContainsRule(visit, rule.apply_value);
  }

  return false;
}

export function matchEventColorRule(
  visit: ScheduleVisit,
  rules: ColorRule[],
): ColorRule | null {
  const sortedRules = [...rules].sort((a, b) => a.sort_order - b.sort_order);

  for (const rule of sortedRules) {
    if (matchesColorRule(visit, rule)) {
      return rule;
    }
  }

  return null;
}

function resolveDocumentDirection(element: HTMLElement): "ltr" | "rtl" {
  if (typeof window === "undefined") return "ltr";

  const direction = window.getComputedStyle(element).direction;
  return direction === "rtl" ? "rtl" : "ltr";
}

export function applyEventColorStyles(element: HTMLElement, hex: string): void {
  const normalizedHex = normalizeHexColor(hex);
  const background = `color-mix(in srgb, ${normalizedHex} 12%, white)`;
  const direction = resolveDocumentDirection(element);
  const physicalStartProperty =
    direction === "rtl" ? "border-right-color" : "border-left-color";
  const physicalEndProperty =
    direction === "rtl" ? "border-left-color" : "border-right-color";

  element.style.setProperty(EVENT_COLOR_BACKGROUND_VAR, background, "important");
  element.style.setProperty(EVENT_COLOR_BORDER_VAR, normalizedHex, "important");
  element.style.setProperty("background", background, "important");
  element.style.setProperty("border-inline-start-color", normalizedHex, "important");
  element.style.setProperty(physicalStartProperty, normalizedHex, "important");
  element.style.setProperty(physicalEndProperty, "transparent", "important");
}

export function clearEventColorStyles(element: HTMLElement): void {
  element.style.removeProperty(EVENT_COLOR_BACKGROUND_VAR);
  element.style.removeProperty(EVENT_COLOR_BORDER_VAR);
  element.style.removeProperty("background");
  element.style.removeProperty("border-inline-start-color");
  element.style.removeProperty("border-left-color");
  element.style.removeProperty("border-right-color");
}
