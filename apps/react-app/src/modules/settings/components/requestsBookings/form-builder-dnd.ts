import type { FormQuestionCategory } from "./form-builder-catalog";

export const FORM_CANVAS_DROP_ID = "form-canvas-drop";

export function sectionDropId(sectionId: string): string {
  return `section-drop:${sectionId}`;
}

export function parseSectionDropId(id: string | number | undefined): string | null {
  const s = String(id ?? "");
  if (!s.startsWith("section-drop:")) return null;
  return s.slice("section-drop:".length);
}

export function paletteDragId(category: FormQuestionCategory, type: string): string {
  return `palette:${category}:${type}`;
}

export function parsePaletteDragId(id: string | number | undefined): FormBuilderAddQuestionPayload | null {
  const s = String(id ?? "");
  if (!s.startsWith("palette:")) return null;
  const parts = s.split(":");
  if (parts.length !== 3) return null;
  const category = parts[1] as FormQuestionCategory;
  if (category !== "standardized" && category !== "custom" && category !== "action") return null;
  return { category, type: parts[2] };
}

export const SECT_PREFIX = "sect:";
export const QUES_PREFIX = "ques:";

export function sectionSortId(sectionId: string): string {
  return `${SECT_PREFIX}${sectionId}`;
}

export function parseSectionSortId(id: string | number | undefined): string | null {
  const s = String(id ?? "");
  if (!s.startsWith(SECT_PREFIX)) return null;
  return s.slice(SECT_PREFIX.length);
}

export function questionSortId(sectionId: string, questionId: string): string {
  return `${QUES_PREFIX}${sectionId}:${questionId}`;
}

export function parseQuestionSortId(id: string | number | undefined): { sectionId: string; questionId: string } | null {
  const s = String(id ?? "");
  if (!s.startsWith(QUES_PREFIX)) return null;
  const rest = s.slice(QUES_PREFIX.length);
  const colonIdx = rest.indexOf(":");
  if (colonIdx <= 0) return null;
  return {
    sectionId: rest.slice(0, colonIdx),
    questionId: rest.slice(colonIdx + 1),
  };
}

export function questionSortSectionId(id: string | number | undefined): string | null {
  const parsed = parseQuestionSortId(id);
  return parsed ? parsed.sectionId : null;
}

export interface FormBuilderAddQuestionPayload {
  category: FormQuestionCategory;
  type: string;
}
