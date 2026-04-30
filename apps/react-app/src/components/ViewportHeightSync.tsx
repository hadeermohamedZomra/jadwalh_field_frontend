import { useLayoutEffect, useRef } from "react";

const VIEWPORT_HEIGHT_VAR = "--app-viewport-height";
const BOTTOM_INSET_VAR = "--app-browser-bottom-inset";
const KEYBOARD_THRESHOLD_PX = 160;
const ROUTE_SCROLL_CONTAINER_SELECTOR =
  ".route-bounded-scroll-root, [data-route-scroll-container]";

function isIOSDevice() {
  if (typeof window === "undefined") return false;
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

function isKeyboardFocusableElement(element: Element | null) {
  if (!(element instanceof HTMLElement)) return false;
  const tagName = element.tagName.toLowerCase();
  return (
    element.isContentEditable ||
    tagName === "input" ||
    tagName === "textarea" ||
    tagName === "select"
  );
}

/**
 * iOS Safari does NOT reliably support interactive-widget=resizes-content, so
 * we polyfill it.  When the virtual keyboard opens, Safari may keep
 * innerHeight at the full-screen value but shrink visualViewport.height, OR
 * on newer iOS it may resize both.  Either way, it can scroll the *document*
 * to keep the focused input visible, which pushes our app shell off-screen
 * and reveals empty space below it.
 *
 * We fix both problems here:
 *  1. Set --app-viewport-height to visualViewport.height so the #root
 *     physically fits the visible area.
 *  2. Force document.scrollTop back to 0 on every viewport change so Safari's
 *     phantom scroll never becomes visible.
 *  3. When a focusable element is active AND the viewport is smaller than
 *     innerHeight, treat the keyboard as open and apply position:fixed via
 *     the data-keyboard-open attribute.
 */
function syncViewportHeight(
  isKeyboardOpenRef: React.RefObject<boolean>,
  prevKeyboardOpenRef: React.MutableRefObject<boolean>,
) {
  const wasKeyboardOpen = prevKeyboardOpenRef.current;
  const viewport = window.visualViewport;
  const fallbackHeight = window.innerHeight;
  const rawHeight = Math.round(viewport?.height ?? fallbackHeight);

  // Detect keyboard via the gap between innerHeight and visualViewport
  const rawBottomInset = viewport
    ? Math.max(
        0,
        Math.round(
          window.innerHeight - viewport.height - viewport.offsetTop,
        ),
      )
    : 0;

  // Primary detection: visualViewport reports a significant gap
  let isKeyboardOpen =
    rawBottomInset > KEYBOARD_THRESHOLD_PX &&
    isKeyboardFocusableElement(document.activeElement);

  // Fallback detection for newer iOS where innerHeight may resize with the
  // keyboard: if a focusable element is active and the viewport shrank
  // significantly compared to screen height, treat as keyboard open.
  if (
    !isKeyboardOpen &&
    isKeyboardFocusableElement(document.activeElement) &&
    window.screen.height - rawHeight > KEYBOARD_THRESHOLD_PX
  ) {
    isKeyboardOpen = true;
  }

  (isKeyboardOpenRef as React.MutableRefObject<boolean>).current =
    isKeyboardOpen;
  prevKeyboardOpenRef.current = isKeyboardOpen;

  document.documentElement.style.setProperty(
    VIEWPORT_HEIGHT_VAR,
    `${rawHeight}px`,
  );
  document.documentElement.style.setProperty(
    BOTTOM_INSET_VAR,
    isKeyboardOpen ? "0px" : `${rawBottomInset}px`,
  );

  if (isKeyboardOpen) {
    document.documentElement.setAttribute("data-keyboard-open", "");
    resetDocumentScroll();
    window.requestAnimationFrame(() => {
      resetDocumentScroll();
      keepFocusedElementInView();
    });
    window.setTimeout(() => {
      resetDocumentScroll();
      keepFocusedElementInView();
    }, 80);
  } else {
    document.documentElement.removeAttribute("data-keyboard-open");
    resetDocumentScroll();
    clampRouteScrollContainers();
    if (wasKeyboardOpen) {
      deferClampRouteScrollUntilLayoutSettled();
    }
  }
}

function resetDocumentScroll() {
  if (window.scrollY !== 0) window.scrollTo(0, 0);
  if (document.documentElement.scrollTop !== 0)
    document.documentElement.scrollTop = 0;
  if (document.body.scrollTop !== 0) document.body.scrollTop = 0;
}

/**
 * While `data-keyboard-open` is set, route scroll roots get large bottom padding
 * (see index.css) so the last field can scroll above the keyboard. After the
 * keyboard closes, scrollHeight shrinks immediately but Safari often keeps a
 * stale scrollTop — leaving empty space where the keyboard was. Clamp to valid
 * range after layout (rAF + timeout) so the gap disappears.
 */
function clampRouteScrollContainers() {
  for (const el of document.querySelectorAll(ROUTE_SCROLL_CONTAINER_SELECTOR)) {
    if (!(el instanceof HTMLElement)) continue;
    const max = Math.max(0, el.scrollHeight - el.clientHeight);
    if (el.scrollTop > max) el.scrollTop = max;
  }
}

function deferClampRouteScrollUntilLayoutSettled() {
  window.requestAnimationFrame(() => {
    resetDocumentScroll();
    clampRouteScrollContainers();
    window.requestAnimationFrame(() => {
      resetDocumentScroll();
      clampRouteScrollContainers();
    });
  });
  window.setTimeout(() => {
    resetDocumentScroll();
    clampRouteScrollContainers();
  }, 120);
}

function keepFocusedElementInView() {
  const activeElement = document.activeElement;
  if (!(activeElement instanceof HTMLElement)) return;

  const scrollContainer = activeElement.closest<HTMLElement>(
    ROUTE_SCROLL_CONTAINER_SELECTOR,
  );
  if (!scrollContainer) return;

  const viewport = window.visualViewport;
  const viewportHeight = Math.round(viewport?.height ?? window.innerHeight);
  const containerRect = scrollContainer.getBoundingClientRect();
  const activeRect = activeElement.getBoundingClientRect();

  // Position the focused element about 1/3 from the top of the visible area.
  // This pushes content below the input into view, eliminating the gray gap
  // between the last visible card and the keyboard.
  const desiredTopInContainer =
    containerRect.top + Math.round(viewportHeight * 0.3);
  const delta = activeRect.top - desiredTopInContainer;

  const maxScrollTop = Math.max(
    0,
    scrollContainer.scrollHeight - scrollContainer.clientHeight,
  );
  const targetScrollTop = Math.min(
    maxScrollTop,
    Math.max(0, scrollContainer.scrollTop + delta),
  );

  if (Math.abs(targetScrollTop - scrollContainer.scrollTop) > 2) {
    scrollContainer.scrollTop = targetScrollTop;
  }
}

export function ViewportHeightSync() {
  const isKeyboardOpenRef = useRef(false);
  const prevKeyboardOpenRef = useRef(false);

  useLayoutEffect(() => {
    if (!isIOSDevice()) return;

    const sync = () =>
      syncViewportHeight(isKeyboardOpenRef, prevKeyboardOpenRef);
    sync();

    const guardScroll = () => {
      if (isKeyboardOpenRef.current) resetDocumentScroll();
    };

    // Sync on focus changes — Safari's visualViewport resize can lag behind
    // focus events, so we re-sync after a short delay to catch the final state.
    const onFocusChange = () => {
      sync();
      window.setTimeout(sync, 100);
      window.setTimeout(sync, 300);
      window.setTimeout(sync, 500);
    };

    window.addEventListener("resize", sync);
    window.addEventListener("orientationchange", sync);
    window.visualViewport?.addEventListener("resize", sync);
    window.visualViewport?.addEventListener("scroll", sync);
    window.addEventListener("scroll", guardScroll, { passive: false });
    document.addEventListener("focusin", onFocusChange);
    document.addEventListener("focusout", onFocusChange);

    return () => {
      window.removeEventListener("resize", sync);
      window.removeEventListener("orientationchange", sync);
      window.visualViewport?.removeEventListener("resize", sync);
      window.visualViewport?.removeEventListener("scroll", sync);
      window.removeEventListener("scroll", guardScroll);
      document.removeEventListener("focusin", onFocusChange);
      document.removeEventListener("focusout", onFocusChange);
      document.documentElement.removeAttribute("data-keyboard-open");
    };
  }, []);

  return null;
}
