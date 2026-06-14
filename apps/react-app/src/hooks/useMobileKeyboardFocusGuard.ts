import { useEffect, useState, type RefObject } from "react";

const ROUTE_SCROLL_CONTAINER_SELECTOR =
  ".route-bounded-scroll-root, [data-route-scroll-container]";
const NON_TEXT_INPUT_TYPES = new Set([
  "button",
  "checkbox",
  "color",
  "file",
  "hidden",
  "image",
  "radio",
  "range",
  "reset",
  "submit",
]);

function getRouteScrollContainer(element: HTMLElement) {
  return element.closest<HTMLElement>(ROUTE_SCROLL_CONTAINER_SELECTOR);
}

function clampScrollContainer(container: HTMLElement) {
  const maxScrollTop = Math.max(
    0,
    container.scrollHeight - container.clientHeight,
  );
  if (container.scrollTop > maxScrollTop) {
    container.scrollTop = maxScrollTop;
  }
}

function isKeyboardFocusableElement(element: EventTarget | null) {
  if (!(element instanceof HTMLElement)) return false;
  const tagName = element.tagName.toLowerCase();
  if (element.isContentEditable) return true;
  if (tagName === "textarea" || tagName === "select") return true;
  if (tagName !== "input") return false;

  const inputType = (element.getAttribute("type") || "text").toLowerCase();
  return !NON_TEXT_INPUT_TYPES.has(inputType);
}

function scrollFocusedFieldIntoComfortableView(root: HTMLElement | null) {
  const activeElement = document.activeElement;
  if (!(root instanceof HTMLElement) || !(activeElement instanceof HTMLElement)) {
    return;
  }
  if (!root.contains(activeElement)) return;

  const scrollContainer = getRouteScrollContainer(activeElement);
  if (!scrollContainer) return;

  const containerRect = scrollContainer.getBoundingClientRect();
  const activeRect = activeElement.getBoundingClientRect();
  const viewport = window.visualViewport;
  const viewportBottom = Math.min(
    Math.round(
      (viewport?.offsetTop ?? 0) + (viewport?.height ?? window.innerHeight),
    ),
    Math.round(window.innerHeight * 0.68),
  );
  const targetTop = Math.max(
    containerRect.top + 96,
    viewportBottom - activeRect.height - 80,
  );
  const nextScrollTop = Math.min(
    Math.max(0, scrollContainer.scrollHeight - scrollContainer.clientHeight),
    Math.max(0, scrollContainer.scrollTop + activeRect.top - targetTop),
  );

  if (Math.abs(nextScrollTop - scrollContainer.scrollTop) > 2) {
    scrollContainer.scrollTop = nextScrollTop;
  }
}

/**
 * iOS Safari (and to a lesser extent Android Chrome) auto-scrolls the document
 * when the virtual keyboard opens, which can push the focused field above the
 * visible viewport — and on every keystroke the browser nudges scroll again
 * trying to keep the caret visible. With a nested scroll container the result
 * is that typing makes the input drift out of view entirely.
 *
 * This hook neutralizes that:
 *  - On focus, scroll the focused field into a comfortable mid-viewport slot
 *    (so the keyboard doesn't cover it and Safari doesn't need to nudge).
 *  - While focus is held, lock the scroll container's `scrollTop` to its
 *    initial value so the browser's incremental nudges are reverted on the
 *    next frame. User-initiated touchstart/wheel still updates the lock.
 *  - On blur (focus leaves the form), clamp scroll to the valid range so the
 *    bottom padding we add for keyboard headroom doesn't leave a dead area.
 *
 * Listens to document `focusin`/`focusout` so callers only need to pass a ref
 * to the scroll root (or any ancestor of the fields) — no extra wrapping div
 * with `onFocusCapture` is required.
 */
export function useMobileKeyboardFocusGuard({
  enabled,
  rootRef,
}: {
  enabled: boolean;
  rootRef: RefObject<HTMLElement | null>;
}) {
  const [isKeyboardFocusActive, setIsKeyboardFocusActive] = useState(false);

  useEffect(() => {
    if (!enabled) return;

    const isInsideRoot = (target: EventTarget | null) => {
      const root = rootRef.current;
      if (!(root instanceof HTMLElement)) return false;
      if (!(target instanceof HTMLElement)) return false;
      return root.contains(target);
    };

    const handleFocusIn = (event: FocusEvent) => {
      if (!isInsideRoot(event.target)) return;
      if (!isKeyboardFocusableElement(event.target)) return;

      const root = rootRef.current;
      if (!(root instanceof HTMLElement)) return;
      if (!(event.target instanceof HTMLElement)) return;

      const ownContainer = getRouteScrollContainer(root);
      const fieldContainer = getRouteScrollContainer(event.target);
      if (fieldContainer !== ownContainer) {
        setIsKeyboardFocusActive(false);
        return;
      }

      setIsKeyboardFocusActive(true);

      window.requestAnimationFrame(() => {
        scrollFocusedFieldIntoComfortableView(rootRef.current);
      });
      window.setTimeout(() => {
        scrollFocusedFieldIntoComfortableView(rootRef.current);
      }, 220);
    };

    const handleFocusOut = (event: FocusEvent) => {
      if (!isInsideRoot(event.target)) return;

      window.setTimeout(() => {
        const root = rootRef.current;
        const activeElement = document.activeElement;
        if (root?.contains(activeElement)) return;

        setIsKeyboardFocusActive(false);
        const scrollContainer = root ? getRouteScrollContainer(root) : null;
        if (!scrollContainer) return;

        window.requestAnimationFrame(() => clampScrollContainer(scrollContainer));
        window.setTimeout(() => clampScrollContainer(scrollContainer), 160);
      }, 80);
    };

    document.addEventListener("focusin", handleFocusIn);
    document.addEventListener("focusout", handleFocusOut);

    return () => {
      document.removeEventListener("focusin", handleFocusIn);
      document.removeEventListener("focusout", handleFocusOut);
    };
  }, [enabled, rootRef]);

  useEffect(() => {
    if (!enabled || !isKeyboardFocusActive) return;
    const root = rootRef.current;
    if (!root) return;
    const scrollContainer = getRouteScrollContainer(root);
    if (!scrollContainer) return;

    let lockedScrollTop: number | null = null;
    let lastUserInteraction = 0;
    let restoreFrame: number | null = null;

    const captureLock = () => {
      lockedScrollTop = scrollContainer.scrollTop;
    };
    const captureTimers: Array<ReturnType<typeof setTimeout>> = [
      setTimeout(captureLock, 260),
      setTimeout(captureLock, 540),
    ];

    const markUserInteraction = () => {
      lastUserInteraction = performance.now();
      captureLock();
    };

    const onScroll = () => {
      if (lockedScrollTop === null) return;
      if (performance.now() - lastUserInteraction < 250) {
        captureLock();
        return;
      }
      const drift = scrollContainer.scrollTop - lockedScrollTop;
      if (Math.abs(drift) < 4) return;
      if (restoreFrame !== null) cancelAnimationFrame(restoreFrame);
      restoreFrame = requestAnimationFrame(() => {
        if (lockedScrollTop !== null) {
          scrollContainer.scrollTop = lockedScrollTop;
        }
        restoreFrame = null;
      });
    };

    scrollContainer.addEventListener("scroll", onScroll, { passive: true });
    scrollContainer.addEventListener("touchstart", markUserInteraction, {
      passive: true,
    });
    scrollContainer.addEventListener("wheel", markUserInteraction, {
      passive: true,
    });

    return () => {
      captureTimers.forEach((t) => clearTimeout(t));
      if (restoreFrame !== null) cancelAnimationFrame(restoreFrame);
      scrollContainer.removeEventListener("scroll", onScroll);
      scrollContainer.removeEventListener("touchstart", markUserInteraction);
      scrollContainer.removeEventListener("wheel", markUserInteraction);
    };
  }, [enabled, isKeyboardFocusActive, rootRef]);
}
