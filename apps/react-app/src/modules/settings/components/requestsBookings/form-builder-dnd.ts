import type {
  Collision,
  CollisionDetection,
  DroppableContainer,
} from "@dnd-kit/core";
import { closestCorners, pointerWithin, rectIntersection } from "@dnd-kit/core";
import {
  isBookingActionType,
  type FormQuestionCategory,
} from "./form-builder-catalog";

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

/** Sections that must not accept dropped questions (booking / confirmation). */
export function isQuestionDropLockedSection(section: {
  sectionType?: string | null;
  key?: string | null;
}): boolean {
  const type = String(section.sectionType ?? "").toLowerCase();
  const key = String(section.key ?? "").toLowerCase();
  if (type === "booking" || type === "confirmation") return true;
  if (key === "booking" || key === "confirmation") return true;
  return false;
}

type DragKind = "section" | "question" | "palette" | "unknown";

/** Job / assessment palette items create a booking section, not an inline question. */
export function isBookingPaletteDragId(
  activeId: string | number | undefined,
): boolean {
  const palette = parsePaletteDragId(activeId);
  return palette != null && isBookingActionType(palette.type);
}

function activeDragKind(activeId: string | number | undefined): DragKind {
  if (activeId == null) return "unknown";
  if (
    String(activeId) === ADD_SECTION_DRAG_ID ||
    parseSectionSortId(activeId) ||
    isBookingPaletteDragId(activeId)
  ) {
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
    return s === FORM_CANVAS_DROP_ID || parseSectionGapId(s) != null;
  }
  if (kind === "question") {
    return (
      s === FORM_CANVAS_DROP_ID ||
      parseQuestionGapId(s) != null ||
      parseSectionDropId(s) != null
    );
  }
  return true;
}

function isConcreteInsertTarget(id: string | number): boolean {
  const s = String(id);
  return (
    parseQuestionGapId(s) != null ||
    parseSectionGapId(s) != null ||
    parseSectionDropId(s) != null
  );
}

function withoutCanvas(
  collisions: ReturnType<CollisionDetection>,
): ReturnType<CollisionDetection> {
  return collisions.filter((c) => String(c.id) !== FORM_CANVAS_DROP_ID);
}

function getPointerY(args: Parameters<CollisionDetection>[0]): number | null {
  if (args.pointerCoordinates?.y != null) return args.pointerCoordinates.y;
  if (args.collisionRect) {
    return args.collisionRect.top + args.collisionRect.height / 2;
  }
  const translated = args.active.rect.current.translated;
  if (translated) {
    return translated.top + translated.height / 2;
  }
  return null;
}

/** Pick the gap whose vertical center is closest to the pointer / drag rect. */
function closestGapByPointerY(
  args: Parameters<CollisionDetection>[0],
  containers: DroppableContainer[],
): Collision[] {
  const pointerY = getPointerY(args);
  if (pointerY == null) return [];

  let bestId: string | number | null = null;
  let bestDistance = Number.POSITIVE_INFINITY;

  for (const container of containers) {
    const rect = container.rect.current;
    if (!rect) continue;
    const centerY = rect.top + rect.height / 2;
    const distance = Math.abs(pointerY - centerY);
    if (distance < bestDistance) {
      bestDistance = distance;
      bestId = container.id;
    }
  }

  return bestId != null ? [{ id: bestId }] : [];
}

/**
 * Assign the pointer to exactly one question gap using midpoints between
 * consecutive gaps. The first gap owns everything above the midpoint to the
 * next gap — including the section header — so index 0 inserts work.
 * Hysteresis reduces flicker when the pointer sits near a midpoint.
 */
let lastQuestionGapCollisionId: string | number | null = null;

function closestQuestionGapByMidpoint(
  args: Parameters<CollisionDetection>[0],
  containers: DroppableContainer[],
): Collision[] {
  const pointerY = getPointerY(args);
  if (pointerY == null) return [];

  const gaps = containers
    .map((container) => {
      const parsed = parseQuestionGapId(container.id);
      const rect = container.rect.current;
      if (!parsed || !rect) return null;
      return {
        id: container.id,
        sectionId: parsed.sectionId,
        index: parsed.index,
        top: rect.top,
        center: rect.top + rect.height / 2,
      };
    })
    .filter((g): g is NonNullable<typeof g> => g != null)
    .sort((a, b) => a.top - b.top || a.index - b.index);

  if (gaps.length === 0) {
    lastQuestionGapCollisionId = null;
    return [];
  }

  const bySection = new Map<string, typeof gaps>();
  for (const gap of gaps) {
    const list = bySection.get(gap.sectionId) ?? [];
    list.push(gap);
    bySection.set(gap.sectionId, list);
  }

  let bestSectionId: string | null = null;
  let bestSectionDist = Number.POSITIVE_INFINITY;
  for (const [sectionId, sectionGaps] of bySection) {
    const minTop = sectionGaps[0]!.top;
    const maxBottom = sectionGaps[sectionGaps.length - 1]!.center;
    const clamped =
      pointerY < minTop ? minTop : pointerY > maxBottom ? maxBottom : pointerY;
    const dist = Math.abs(pointerY - clamped);
    if (dist < bestSectionDist) {
      bestSectionDist = dist;
      bestSectionId = sectionId;
    }
  }

  const sectionGaps =
    (bestSectionId != null ? bySection.get(bestSectionId) : null) ?? gaps;

  let chosen = sectionGaps[0]!;
  for (let i = 0; i < sectionGaps.length - 1; i++) {
    const mid = (sectionGaps[i]!.center + sectionGaps[i + 1]!.center) / 2;
    if (pointerY >= mid) {
      chosen = sectionGaps[i + 1]!;
    } else {
      break;
    }
  }

  // Stick to the previous gap near midpoints to avoid placeholder flicker.
  if (lastQuestionGapCollisionId != null) {
    const prevIndex = sectionGaps.findIndex(
      (g) => g.id === lastQuestionGapCollisionId,
    );
    const nextIndex = sectionGaps.findIndex((g) => g.id === chosen.id);
    if (prevIndex >= 0 && nextIndex >= 0 && prevIndex !== nextIndex) {
      const HYSTERESIS_PX = 16;
      if (nextIndex === prevIndex + 1) {
        const mid =
          (sectionGaps[prevIndex]!.center + sectionGaps[nextIndex]!.center) / 2;
        if (pointerY < mid + HYSTERESIS_PX) {
          chosen = sectionGaps[prevIndex]!;
        }
      } else if (nextIndex === prevIndex - 1) {
        const mid =
          (sectionGaps[nextIndex]!.center + sectionGaps[prevIndex]!.center) / 2;
        if (pointerY > mid - HYSTERESIS_PX) {
          chosen = sectionGaps[prevIndex]!;
        }
      }
    }
  }

  lastQuestionGapCollisionId = chosen.id;
  return [{ id: chosen.id }];
}

export function resetFormBuilderDndCollisionState() {
  lastQuestionGapCollisionId = null;
}

/**
 * Gap-only targeting so the gray full-row placeholder appears between items.
 * The full-canvas droppable wraps everything and must not win over gaps.
 */
export const formBuilderCollisionDetection: CollisionDetection = (args) => {
  const kind = activeDragKind(args.active.id);
  const filteredContainers = args.droppableContainers.filter(
    (container: DroppableContainer) =>
      isAllowedDroppable(kind, container.id) && !container.disabled,
  );

  const concreteContainers = filteredContainers.filter((c) =>
    isConcreteInsertTarget(c.id),
  );
  const containers =
    concreteContainers.length > 0 ? concreteContainers : filteredContainers;
  const nextArgs = { ...args, droppableContainers: containers };

  if (kind === "question" && concreteContainers.length > 0) {
    const questionGaps = concreteContainers.filter(
      (c) => parseQuestionGapId(c.id) != null,
    );
    const sectionDrops = concreteContainers.filter(
      (c) => parseSectionDropId(c.id) != null,
    );

    // Prefer targets the pointer is actually inside so placeholders line up
    // with the hovered gap / empty section (not a distant nearest gap).
    const pointerHits = withoutCanvas(
      pointerWithin({
        ...args,
        droppableContainers: [...questionGaps, ...sectionDrops],
      }),
    );
    const pointerGap = pointerHits.find(
      (c) => parseQuestionGapId(c.id) != null,
    );
    if (pointerGap) {
      lastQuestionGapCollisionId = pointerGap.id;
      return [pointerGap];
    }
    const pointerSectionDrop = pointerHits.find(
      (c) => parseSectionDropId(c.id) != null,
    );
    if (pointerSectionDrop) {
      const sectionId = parseSectionDropId(pointerSectionDrop.id);
      const emptyGap =
        sectionId == null
          ? null
          : questionGaps.find((c) => {
              const parsed = parseQuestionGapId(c.id);
              return parsed?.sectionId === sectionId && parsed.index === 0;
            });
      const chosen = emptyGap ?? pointerSectionDrop;
      if (parseQuestionGapId(chosen.id) != null) {
        lastQuestionGapCollisionId = chosen.id;
      }
      return [chosen];
    }

    if (questionGaps.length > 0) {
      const nearest = closestQuestionGapByMidpoint(args, questionGaps);
      if (nearest.length > 0) return nearest;
    }
    if (sectionDrops.length > 0) {
      const nearestDrop = closestGapByPointerY(args, sectionDrops);
      if (nearestDrop.length > 0) return nearestDrop;
    }
  }

  if (kind === "section" && concreteContainers.length > 0) {
    const nearest = closestGapByPointerY(args, concreteContainers);
    if (nearest.length > 0) return nearest;
  }

  const pointerCollisions = withoutCanvas(pointerWithin(nextArgs));
  if (pointerCollisions.length > 0) return pointerCollisions;

  const rectCollisions = withoutCanvas(rectIntersection(nextArgs));
  if (rectCollisions.length > 0) return rectCollisions;

  const cornerCollisions = withoutCanvas(closestCorners(nextArgs));
  if (cornerCollisions.length > 0) return cornerCollisions;

  if (containers === filteredContainers) {
    return closestCorners(nextArgs);
  }
  return closestCorners({
    ...args,
    droppableContainers: filteredContainers,
  });
};
