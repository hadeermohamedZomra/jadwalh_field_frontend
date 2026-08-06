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
  /** Smallest usable height; below this we flip to the other side. */
  minHeight?: number;
  /**
   * Recompute the position whenever any of these values change (e.g. result
   * count or search text), so the dropdown stays anchored as its size changes.
   */
  deps?: ReadonlyArray<unknown>;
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

/**
 * Computes a `position: fixed` rect for a portaled dropdown that stays inside
 * the **visual viewport** — the area not covered by the iOS/Android virtual
 * keyboard.
 *
 * Key behaviours:
 *  - Measures available space against `window.visualViewport` (falls back to
 *    `window.innerHeight`), so the dropdown never hides behind the keyboard.
 *  - Auto-flips above the anchor when there isn't enough room below (typical
 *    when the keyboard is open and the field sits low in a bottom sheet).
 *  - Clamps `maxHeight` to the available space so the list scrolls internally
 *    and every option stays reachable.
 *  - When opening above, exposes CSS `bottom` so the panel pins to the trigger
 *    even if content is shorter than `maxHeight`.
 *  - Repositions live on viewport resize/scroll and on scroll of modal bodies.
 *
 * Returns `null` while closed or before the anchor has been measured.
 */
export function useAnchoredDropdownPosition({
  enabled,
  anchorRef,
  gap = 4,
  viewportMargin = 8,
  preferredMaxHeight = 280,
  minHeight = 140,
  deps = [],
}: UseAnchoredDropdownPositionOptions): AnchoredDropdownRect | null {
  const [rect, setRect] = useState<AnchoredDropdownRect | null>(null);

  const updatePosition = useCallback(() => {
    const anchor = anchorRef.current;
    if (!enabled || !anchor) {
      setRect(null);
      return;
    }

    const anchorRect = anchor.getBoundingClientRect();

    const vv = window.visualViewport;
    const visibleTop = vv ? vv.offsetTop : 0;
    const visibleBottom = vv ? vv.offsetTop + vv.height : window.innerHeight;

    const spaceBelow = visibleBottom - anchorRect.bottom - gap - viewportMargin;
    const spaceAbove = anchorRect.top - visibleTop - gap - viewportMargin;

    // Prefer opening downward unless it's too cramped and there's more room up.
    const openBelow = spaceBelow >= minHeight || spaceBelow >= spaceAbove;

    const available = Math.max(0, openBelow ? spaceBelow : spaceAbove);
    const maxHeight = Math.min(preferredMaxHeight, available);

    const next: AnchoredDropdownRect = openBelow
      ? {
          left: anchorRect.left,
          top: anchorRect.bottom + gap,
          // Unused when below; keep a stable number for equality checks.
          bottom: 0,
          width: anchorRect.width,
          maxHeight,
          placement: "below",
        }
      : {
          left: anchorRect.left,
          // Unused when above (consumers should use `bottom` / getAnchoredDropdownStyle).
          top: 0,
          // Pin the panel's bottom edge just above the anchor, independent of content height.
          bottom: window.innerHeight - anchorRect.top + gap,
          width: anchorRect.width,
          maxHeight,
          placement: "above",
        };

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
  }, [enabled, anchorRef, gap, viewportMargin, preferredMaxHeight, minHeight]);

  useLayoutEffect(() => {
    updatePosition();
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

  return rect;
}
