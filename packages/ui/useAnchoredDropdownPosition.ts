import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useState,
  type CSSProperties,
  type RefObject,
} from "react";

export type DropdownPlacement = "below" | "above";

export interface AnchoredDropdownRect {
  left: number;
  /**
   * Distance from the viewport top. Used when `placement` is `"below"`.
   * When `"above"`, prefer `bottom` so short panels sit flush against the anchor.
   */
  top: number;
  /**
   * Distance from the viewport bottom. Used when `placement` is `"above"` so the
   * panel's bottom edge pins to the anchor regardless of content height.
   */
  bottom: number;
  width: number;
  maxHeight: number;
  placement: DropdownPlacement;
}

interface UseAnchoredDropdownPositionOptions {
  /** Whether the dropdown is currently open. When false the rect is cleared. */
  enabled: boolean;
  /** The element the dropdown is anchored to (usually the input wrapper). */
  anchorRef: RefObject<HTMLElement | null>;
  /** Gap between the anchor and the dropdown. */
  gap?: number;
  /** Margin kept between the dropdown and the viewport edge / keyboard. */
  viewportMargin?: number;
  /** Preferred maximum height before clamping to available space. */
  preferredMaxHeight?: number;
  /**
   * Minimum space needed below to prefer opening downward. Keep this modest so
   * short lists open under the field (and scroll) instead of flipping above.
   */
  minHeight?: number;
  /**
   * Minimum menu width. When wider than the anchor, the menu aligns to the
   * inline-start edge (right in RTL, left in LTR).
   */
  minWidth?: number;
  /**
   * Force RTL horizontal alignment. When omitted, reads `direction` from the
   * anchor (or `document.documentElement`).
   */
  isRTL?: boolean;
  /**
   * Recompute the position whenever any of these values change (e.g. result
   * count or search text), so the dropdown stays anchored as its size changes.
   */
  deps?: ReadonlyArray<unknown>;
  /** When set, remeasure after the panel mounts / resizes. */
  panelRef?: RefObject<HTMLElement | null>;
}

function isScrollableElement(element: HTMLElement) {
  const style = getComputedStyle(element);
  return /(auto|scroll|overlay)/.test(
    `${style.overflow}${style.overflowY}${style.overflowX}`,
  );
}

/** Scroll does not bubble; attach listeners to every scrollable ancestor. */
export function getScrollableAncestors(element: HTMLElement | null): HTMLElement[] {
  const ancestors: HTMLElement[] = [];
  let current = element?.parentElement ?? null;
  while (current) {
    if (isScrollableElement(current)) {
      ancestors.push(current);
    }
    current = current.parentElement;
  }
  return ancestors;
}

/**
 * Fixed-position styles for a portaled anchored dropdown.
 * Uses `bottom` when placed above so content shorter than `maxHeight` still
 * sits flush against the trigger (not floating with a gap).
 */
export function getAnchoredDropdownStyle(
  rect: AnchoredDropdownRect,
): CSSProperties {
  const base: CSSProperties = {
    position: "fixed",
    left: rect.left,
    width: rect.width,
    maxHeight: rect.maxHeight,
  };
  if (rect.placement === "above") {
    return { ...base, bottom: rect.bottom, top: "auto" };
  }
  return { ...base, top: rect.top, bottom: "auto" };
}

function getVisibleViewport() {
  const vv = window.visualViewport;
  // Prefer layout viewport for fixed positioning coords; use visual viewport
  // height when it is meaningfully smaller (e.g. mobile keyboard).
  const layoutHeight = window.innerHeight;
  const layoutWidth = window.innerWidth;
  if (!vv) {
    return { top: 0, left: 0, width: layoutWidth, height: layoutHeight };
  }
  const height =
    vv.height > 0 && vv.height < layoutHeight - 1 ? vv.height : layoutHeight;
  const width =
    vv.width > 0 && vv.width < layoutWidth - 1 ? vv.width : layoutWidth;
  // When using layout height/width, offsets must be 0 so we do not double-count.
  const usingVisual = height !== layoutHeight || width !== layoutWidth;
  return {
    top: usingVisual ? vv.offsetTop : 0,
    left: usingVisual ? vv.offsetLeft : 0,
    width,
    height,
  };
}

function resolveIsRTL(
  isRTL: boolean | undefined,
  anchor: HTMLElement | null,
): boolean {
  if (typeof isRTL === "boolean") return isRTL;
  if (anchor) {
    return getComputedStyle(anchor).direction === "rtl";
  }
  if (typeof document !== "undefined") {
    return getComputedStyle(document.documentElement).direction === "rtl";
  }
  return false;
}

export function computeAnchoredDropdownRect(
  anchorRect: DOMRect,
  options: {
    gap?: number;
    viewportMargin?: number;
    preferredMaxHeight?: number;
    minHeight?: number;
    /** Match anchor width; override with a minimum when needed. */
    width?: number;
    /** Expand menu to at least this width (aligned to inline-start). */
    minWidth?: number;
    /** When true, align menu to the anchor's right edge. */
    isRTL?: boolean;
  } = {},
): AnchoredDropdownRect {
  const gap = options.gap ?? 4;
  const viewportMargin = options.viewportMargin ?? 8;
  const preferredMaxHeight = options.preferredMaxHeight ?? 280;
  const minHeight = options.minHeight ?? 96;
  const isRTL = options.isRTL ?? false;
  const viewport = getVisibleViewport();

  const rawWidth = Math.max(
    options.width ?? anchorRect.width,
    options.minWidth ?? 0,
  );
  const width = Math.min(
    rawWidth,
    Math.max(0, viewport.width - viewportMargin * 2),
  );
  // Inline-start alignment: left edge in LTR, right edge in RTL.
  let left = isRTL ? anchorRect.right - width : anchorRect.left;
  left = Math.max(
    viewport.left + viewportMargin,
    Math.min(left, viewport.left + viewport.width - width - viewportMargin),
  );

  const visibleBottom = viewport.top + viewport.height;
  const spaceBelow = visibleBottom - anchorRect.bottom - gap - viewportMargin;
  const spaceAbove = anchorRect.top - viewport.top - gap - viewportMargin;

  // Prefer below whenever a modest list can fit; only flip when below is
  // clearly worse than above.
  const openBelow = spaceBelow >= minHeight || spaceBelow >= spaceAbove;

  const available = Math.max(0, openBelow ? spaceBelow : spaceAbove);
  const maxHeight = Math.min(preferredMaxHeight, available);

  if (openBelow) {
    return {
      left,
      top: anchorRect.bottom + gap,
      bottom: 0,
      width,
      maxHeight,
      placement: "below",
    };
  }

  return {
    left,
    top: 0,
    // Pin to layout viewport so CSS `position: fixed; bottom` matches
    // getBoundingClientRect (do not mix visualViewport offsets here).
    bottom: window.innerHeight - anchorRect.top + gap,
    width,
    maxHeight,
    placement: "above",
  };
}

/**
 * Computes a `position: fixed` rect for a portaled dropdown that stays inside
 * the viewport and pins flush to the trigger when flipped above.
 */
export function useAnchoredDropdownPosition({
  enabled,
  anchorRef,
  gap = 4,
  viewportMargin = 8,
  preferredMaxHeight = 280,
  minHeight = 96,
  minWidth,
  isRTL,
  deps = [],
  panelRef,
}: UseAnchoredDropdownPositionOptions): AnchoredDropdownRect | null {
  const [rect, setRect] = useState<AnchoredDropdownRect | null>(null);

  const updatePosition = useCallback(() => {
    const anchor = anchorRef.current;
    if (!enabled || !anchor) {
      setRect(null);
      return;
    }

    const next = computeAnchoredDropdownRect(anchor.getBoundingClientRect(), {
      gap,
      viewportMargin,
      preferredMaxHeight,
      minHeight,
      minWidth,
      isRTL: resolveIsRTL(isRTL, anchor),
    });

    setRect((prev) =>
      prev &&
      prev.left === next.left &&
      prev.top === next.top &&
      prev.bottom === next.bottom &&
      prev.width === next.width &&
      prev.maxHeight === next.maxHeight &&
      prev.placement === next.placement
        ? prev
        : next,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    enabled,
    anchorRef,
    gap,
    viewportMargin,
    preferredMaxHeight,
    minHeight,
    minWidth,
    isRTL,
  ]);

  useLayoutEffect(() => {
    if (!enabled) {
      setRect(null);
      return;
    }
    updatePosition();
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      updatePosition();
      raf2 = requestAnimationFrame(updatePosition);
    });
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [updatePosition, ...deps]);

  useEffect(() => {
    if (!enabled) return;

    const onReposition = () => updatePosition();
    const scrollParents = getScrollableAncestors(anchorRef.current);

    window.addEventListener("resize", onReposition);
    window.addEventListener("scroll", onReposition, true);
    window.visualViewport?.addEventListener("resize", onReposition);
    window.visualViewport?.addEventListener("scroll", onReposition);
    window.addEventListener("orientationchange", onReposition);
    scrollParents.forEach((el) => {
      el.addEventListener("scroll", onReposition, { passive: true });
    });

    return () => {
      window.removeEventListener("resize", onReposition);
      window.removeEventListener("scroll", onReposition, true);
      window.visualViewport?.removeEventListener("resize", onReposition);
      window.visualViewport?.removeEventListener("scroll", onReposition);
      window.removeEventListener("orientationchange", onReposition);
      scrollParents.forEach((el) => {
        el.removeEventListener("scroll", onReposition);
      });
    };
  }, [enabled, updatePosition, anchorRef]);

  useLayoutEffect(() => {
    if (!enabled || !panelRef?.current) return;
    const node = panelRef.current;
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => updatePosition());
    ro.observe(node);
    return () => ro.disconnect();
  }, [enabled, panelRef, updatePosition, rect?.placement, rect?.maxHeight]);

  return rect;
}
