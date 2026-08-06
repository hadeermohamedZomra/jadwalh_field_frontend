import type {
  Collision,
  CollisionDetection,
  DroppableContainer,
} from "@dnd-kit/core";
import { closestCorners, pointerWithin, rectIntersection } from "@dnd-kit/core";
import type { FormQuestionCategory } from "./form-builder-catalog";

export const FORM_CANVAS_DROP_ID = "form-canvas-drop";
export const ADD_SECTION_DRAG_ID = "add-section";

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

const SECTION_GAP_PREFIX = "section-gap:";
const QUESTION_GAP_PREFIX = "question-gap:";

export function sectionGapId(index: number): string {
  return `${SECTION_GAP_PREFIX}${index}`;
}

export function parseSectionGapId(id: string | number | undefined): number | null {
  const s = String(id ?? "");
  if (!s.startsWith(SECTION_GAP_PREFIX)) return null;
  const n = Number(s.slice(SECTION_GAP_PREFIX.length));
  return Number.isFinite(n) && n >= 0 ? n : null;
}

export function questionGapId(sectionId: string, index: number): string {
  return `${QUESTION_GAP_PREFIX}${sectionId}:${index}`;
}

export function parseQuestionGapId(
  id: string | number | undefined,
): { sectionId: string; index: number } | null {
  const s = String(id ?? "");
  if (!s.startsWith(QUESTION_GAP_PREFIX)) return null;
  const rest = s.slice(QUESTION_GAP_PREFIX.length);
  const colonIdx = rest.indexOf(":");
  if (colonIdx <= 0) return null;
  const index = Number(rest.slice(colonIdx + 1));
  if (!Number.isFinite(index) || index < 0) return null;
  return { sectionId: rest.slice(0, colonIdx), index };
}

export interface FormBuilderAddQuestionPayload {
  category: FormQuestionCategory;
  type: string;
}

type DragKind = "section" | "question" | "palette" | "unknown";

function activeDragKind(activeId: string | number | undefined): DragKind {
  if (activeId == null) return "unknown";
  if (String(activeId) === ADD_SECTION_DRAG_ID || parseSectionSortId(activeId)) {
    return "section";
  }
  if (parsePaletteDragId(activeId) || parseQuestionSortId(activeId)) {
    return "question";
  }
  return "unknown";
}

function isAllowedDroppable(kind: DragKind, id: string | number): boolean {
  const s = String(id);
  if (kind === "section") {
    return (
      s === FORM_CANVAS_DROP_ID ||
      parseSectionGapId(s) != null ||
      parseSectionSortId(s) != null
    );
  }
  if (kind === "question") {
    return (
      s === FORM_CANVAS_DROP_ID ||
      parseQuestionGapId(s) != null ||
      parseQuestionSortId(s) != null ||
      parseSectionDropId(s) != null
    );
  }
  return true;
}

function isInsertGap(id: string | number): boolean {
  const s = String(id);
  return parseQuestionGapId(s) != null || parseSectionGapId(s) != null;
}

function preferInsertTargets(collisions: Collision[]): Collision[] {
  const gaps = collisions.filter((c) => isInsertGap(c.id));
  if (gaps.length > 0) return gaps;

  const sectionDrops = collisions.filter(
    (c) => parseSectionDropId(c.id) != null,
  );
  if (sectionDrops.length > 0) return sectionDrops;

  const withoutCanvas = collisions.filter(
    (c) => String(c.id) !== FORM_CANVAS_DROP_ID,
  );
  return withoutCanvas.length > 0 ? withoutCanvas : collisions;
}

/**
 * Prefer insert gaps / empty-section drops so the gray full-row placeholder
 * lights up on the insert line. Canvas is a fallback for empty forms.
 */
export const formBuilderCollisionDetection: CollisionDetection = (args) => {
  const kind = activeDragKind(args.active.id);
  const filteredContainers = args.droppableContainers.filter(
    (container: DroppableContainer) => isAllowedDroppable(kind, container.id),
  );
  const nextArgs = { ...args, droppableContainers: filteredContainers };

  const pointerCollisions = preferInsertTargets(pointerWithin(nextArgs));
  if (pointerCollisions.length > 0) return pointerCollisions;

  const rectCollisions = preferInsertTargets(rectIntersection(nextArgs));
  if (rectCollisions.length > 0) return rectCollisions;

  return preferInsertTargets(closestCorners(nextArgs));
};
