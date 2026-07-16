import { useEffect, useRef, type RefObject } from "react";

/**
 * Margins applied when scrolling the focused input into the visible portion
 * of a dialog/popover so the keyboard never crops the field the user is typing in.
 */
const FOCUS_TOP_MARGIN_PX = 24;
const FOCUS_BOTTOM_MARGIN_PX = 24;
/**
 * Tall textareas should not be scrolled fully into view — only keep the top
 * portion visible so focusing a message field doesn't jump the modal wildly.
 */
const TEXTAREA_FOCUS_VISIBLE_PX = 140;

/**
 * iOS Safari may report the final `visualViewport.height` a beat after
 * `focusin` fires, so we retry the scroll a couple of times.
 */
export const FOCUS_SCROLL_RETRY_DELAYS_MS = [0, 120, 260, 500];

function isEditableElement(element: Element | null) {
  if (!(element instanceof HTMLElement)) return false;
  const tagName = element.tagName.toLowerCase();
  return (
    element.isContentEditable ||
    tagName === "input" ||
    tagName === "textarea" ||
    tagName === "select"
  );
}

function getScrollFocusRect(
  scrollTarget: HTMLElement,
  focusedElement: HTMLElement,
): DOMRect {
  const rect = scrollTarget.getBoundingClientRect();
  const focusingTextarea =
    focusedElement.tagName === "TEXTAREA" &&
    (scrollTarget === focusedElement || scrollTarget.contains(focusedElement));
  if (focusingTextarea && rect.height > TEXTAREA_FOCUS_VISIBLE_PX) {
    return new DOMRect(rect.x, rect.y, rect.width, TEXTAREA_FOCUS_VISIBLE_PX);
  }
  return rect;
}

/**
 * Scroll the focused element into the *visible* viewport (the area not
 * covered by the keyboard). We scroll the nearest scrollable ancestor inside
 * the root so the overlay itself doesn't have to move.
 */
export function scrollFocusedElementIntoVisibleViewport(
  scrollContainer: HTMLElement,
  focusedElement: HTMLElement,
) {
  const containerRect = scrollContainer.getBoundingClientRect();
  // Prefer a marked field wrapper (e.g. email chips) so the whole control
  // stays visible, not only the caret/input at the end of a wrapped row.
  const scrollTarget =
    focusedElement.closest<HTMLElement>("[data-keyboard-scroll-target]") ??
    focusedElement;
  const focusedRect = getScrollFocusRect(scrollTarget, focusedElement);

  const vv = window.visualViewport;
  const visibleTop = vv ? vv.offsetTop : 0;
  const visibleBottom = vv
    ? vv.offsetTop + vv.height
    : window.innerHeight;

  const topBound = Math.max(containerRect.top, visibleTop) + FOCUS_TOP_MARGIN_PX;
  const bottomBound =
    Math.min(containerRect.bottom, visibleBottom) - FOCUS_BOTTOM_MARGIN_PX;

  if (bottomBound <= topBound) return;

  if (focusedRect.bottom > bottomBound) {
    scrollContainer.scrollTop += focusedRect.bottom - bottomBound;
    return;
  }
  if (focusedRect.top < topBound) {
    scrollContainer.scrollTop += focusedRect.top - topBound;
  }
}

function isScrollableContainer(element: HTMLElement) {
  const style = window.getComputedStyle(element);
  const overflowY = style.overflowY;
  const canScroll =
    overflowY === "auto" || overflowY === "scroll" || overflowY === "overlay";
  return canScroll && element.scrollHeight - element.clientHeight > 2;
}

function getFocusableScrollContainer(
  rootElement: HTMLElement,
  focusedElement: HTMLElement,
  fallback: HTMLElement,
) {
  let current: HTMLElement | null = focusedElement;
  while (current && current !== rootElement) {
    if (isScrollableContainer(current)) {
      return current;
    }
    current = current.parentElement;
  }
  return fallback;
}

type UseModalKeyboardScrollOptions = {
  enabled: boolean;
  rootRef: RefObject<HTMLElement | null>;
  /** When omitted, uses `.e-dlg-content` inside root or the root itself. */
  fallbackScrollRef?: RefObject<HTMLElement | null>;
};

/**
 * Keeps the focused input visible above the iOS virtual keyboard inside a
 * modal, popover, or any fixed overlay with an internal scroll container.
 */
export function useModalKeyboardScroll({
  enabled,
  rootRef,
  fallbackScrollRef,
}: UseModalKeyboardScrollOptions) {
  const focusScrollRafRef = useRef<number | null>(null);

  useEffect(() => {
    const cancelFocusScroll = () => {
      if (focusScrollRafRef.current != null) {
        cancelAnimationFrame(focusScrollRafRef.current);
        focusScrollRafRef.current = null;
      }
    };

    if (!enabled) {
      cancelFocusScroll();
      return;
    }

    const scrollFocusedInputIntoView = () => {
      const rootElement = rootRef.current;
      if (!rootElement) return;

      const activeElement = document.activeElement;
      if (
        !(activeElement instanceof HTMLElement) ||
        !rootElement.contains(activeElement) ||
        !isEditableElement(activeElement)
      ) {
        return;
      }

      const fallback =
        fallbackScrollRef?.current ??
        rootElement.querySelector<HTMLElement>(".e-dlg-content") ??
        rootElement;

      const scrollContainer = getFocusableScrollContainer(
        rootElement,
        activeElement,
        fallback,
      );

      FOCUS_SCROLL_RETRY_DELAYS_MS.forEach((delayMs) => {
        window.setTimeout(() => {
          if (document.activeElement === activeElement) {
            scrollFocusedElementIntoVisibleViewport(
              scrollContainer,
              activeElement,
            );
          }
        }, delayMs);
      });
    };

    const scheduleScroll = () => {
      cancelFocusScroll();
      focusScrollRafRef.current = requestAnimationFrame(() => {
        focusScrollRafRef.current = null;
        scrollFocusedInputIntoView();
      });
    };

    scheduleScroll();
    window.visualViewport?.addEventListener("resize", scheduleScroll);
    window.visualViewport?.addEventListener("scroll", scheduleScroll);
    window.addEventListener("orientationchange", scheduleScroll);
    document.addEventListener("focusin", scheduleScroll);

    return () => {
      cancelFocusScroll();
      window.visualViewport?.removeEventListener("resize", scheduleScroll);
      window.visualViewport?.removeEventListener("scroll", scheduleScroll);
      window.removeEventListener("orientationchange", scheduleScroll);
      document.removeEventListener("focusin", scheduleScroll);
    };
  }, [enabled, rootRef, fallbackScrollRef]);
}
