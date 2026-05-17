import { useLayoutEffect, useRef } from "react";

const VIEWPORT_HEIGHT_VAR = "--app-viewport-height";
const BOTTOM_INSET_VAR = "--app-browser-bottom-inset";
const KEYBOARD_THRESHOLD_PX = 160;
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

type RouteScrollSnapshot = Array<{
  element: HTMLElement;
  scrollTop: number;
  scrollLeft: number;
}>;

function isIOSDevice() {
  if (typeof window === "undefined") return false;
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

/** Android / ColorOS (e.g. OPPO): 100vh/100dvh often exceed the visible area; sync from visualViewport. */
function needsMobileViewportPolyfill() {
  if (typeof window === "undefined") return false;
  if (isIOSDevice()) return false;
  return window.matchMedia("(max-width: 1024px)").matches;
}

function syncMobileViewportHeightFromVisualViewport() {
  const viewport = window.visualViewport;
  const rawHeight = Math.round(viewport?.height ?? window.innerHeight);
  const rawBottomInset = viewport
    ? Math.max(
        0,
        Math.round(
          window.innerHeight - viewport.height - viewport.offsetTop,
        ),
      )
    : 0;

  document.documentElement.style.setProperty(
    VIEWPORT_HEIGHT_VAR,
    `${rawHeight}px`,
  );
  document.documentElement.style.setProperty(
    BOTTOM_INSET_VAR,
    `${rawBottomInset}px`,
  );
}

function isKeyboardFocusableElement(element: Element | null) {
  if (!(element instanceof HTMLElement)) return false;
  const tagName = element.tagName.toLowerCase();
  if (element.isContentEditable) return true;
  if (tagName === "textarea" || tagName === "select") return true;
  if (tagName !== "input") return false;

  const inputType = (element.getAttribute("type") || "text").toLowerCase();
  return !NON_TEXT_INPUT_TYPES.has(inputType);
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
  routeScrollSnapshotRef: React.MutableRefObject<RouteScrollSnapshot>,
  options: { adjustFocusedElement: boolean } = { adjustFocusedElement: false },
) {
  const wasKeyboardOpen = prevKeyboardOpenRef.current;
  const viewport = window.visualViewport;
  const fallbackHeight = window.innerHeight;
  const rawHeight = Math.round(viewport?.height ?? fallbackHeight);
  const activeFocusableElement = isKeyboardFocusableElement(
    document.activeElement,
  );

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
    activeFocusableElement && rawBottomInset > KEYBOARD_THRESHOLD_PX;

  // Fallback detection for newer iOS where innerHeight may resize with the
  // keyboard: if a focusable element is active and the viewport shrank
  // significantly compared to screen height, treat as keyboard open.
  if (
    !isKeyboardOpen &&
    activeFocusableElement &&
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
    if (!wasKeyboardOpen) {
      routeScrollSnapshotRef.current = captureRouteScrollContainers();
    }
    document.documentElement.setAttribute("data-keyboard-open", "");
    resetDocumentScroll();
    window.requestAnimationFrame(() => {
      resetDocumentScroll();
      if (options.adjustFocusedElement) keepFocusedElementInView();
    });
    if (options.adjustFocusedElement) {
      window.setTimeout(() => {
        resetDocumentScroll();
        keepFocusedElementInView();
      }, 80);
    }
  } else {
    document.documentElement.removeAttribute("data-keyboard-open");
    resetDocumentScroll();
    restoreRouteScrollContainers(routeScrollSnapshotRef.current);
    if (wasKeyboardOpen) {
      deferRestoreRouteScrollUntilLayoutSettled(routeScrollSnapshotRef.current);
    }
    routeScrollSnapshotRef.current = [];
  }
}

function resetDocumentScroll() {
  if (window.scrollY !== 0) window.scrollTo(0, 0);
  if (document.documentElement.scrollTop !== 0)
    document.documentElement.scrollTop = 0;
  if (document.body.scrollTop !== 0) document.body.scrollTop = 0;
}

function captureRouteScrollContainers(): RouteScrollSnapshot {
  const seen = new Set<HTMLElement>();
  const snapshot: RouteScrollSnapshot = [];

  for (const el of document.querySelectorAll(ROUTE_SCROLL_CONTAINER_SELECTOR)) {
    if (!(el instanceof HTMLElement) || seen.has(el)) continue;
    seen.add(el);
    snapshot.push({
      element: el,
      scrollTop: el.scrollTop,
      scrollLeft: el.scrollLeft,
    });
  }

  return snapshot;
}

function restoreRouteScrollContainers(snapshot: RouteScrollSnapshot) {
  if (snapshot.length === 0) {
    clampRouteScrollContainers();
    return;
  }

  for (const { element, scrollTop, scrollLeft } of snapshot) {
    if (!element.isConnected) continue;
    const maxTop = Math.max(0, element.scrollHeight - element.clientHeight);
    const maxLeft = Math.max(0, element.scrollWidth - element.clientWidth);
    element.scrollTop = Math.min(maxTop, Math.max(0, scrollTop));
    element.scrollLeft = Math.min(maxLeft, Math.max(0, scrollLeft));
  }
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

function deferRestoreRouteScrollUntilLayoutSettled(
  snapshot: RouteScrollSnapshot,
) {
  window.requestAnimationFrame(() => {
    resetDocumentScroll();
    restoreRouteScrollContainers(snapshot);
    window.requestAnimationFrame(() => {
      resetDocumentScroll();
      restoreRouteScrollContainers(snapshot);
    });
  });
  window.setTimeout(() => {
    resetDocumentScroll();
    restoreRouteScrollContainers(snapshot);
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

  const safeTop = containerRect.top + 16;
  const safeBottom = Math.min(containerRect.bottom, viewportHeight) - 96;
  let delta = 0;

  if (activeRect.bottom > safeBottom) {
    delta = activeRect.bottom - safeBottom;
  } else if (activeRect.top < safeTop) {
    delta = activeRect.top - safeTop;
  }

  if (Math.abs(delta) <= 2) return;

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
  const routeScrollSnapshotRef = useRef<RouteScrollSnapshot>([]);

  useLayoutEffect(() => {
    if (needsMobileViewportPolyfill()) {
      const sync = () => syncMobileViewportHeightFromVisualViewport();
      sync();
      window.addEventListener("resize", sync);
      window.addEventListener("orientationchange", sync);
      window.visualViewport?.addEventListener("resize", sync);
      window.visualViewport?.addEventListener("scroll", sync);

      return () => {
        window.removeEventListener("resize", sync);
        window.removeEventListener("orientationchange", sync);
        window.visualViewport?.removeEventListener("resize", sync);
        window.visualViewport?.removeEventListener("scroll", sync);
      };
    }

    if (!isIOSDevice()) return;

    const sync = () =>
      syncViewportHeight(
        isKeyboardOpenRef,
        prevKeyboardOpenRef,
        routeScrollSnapshotRef,
      );
    /**
     * Use this only when the focused element actually changed. Adjusting on
     * every visualViewport event makes the focused input jump while the user
     * is typing, because Safari constantly fires viewport scroll/resize events
     * to reflect the cursor position.
     */
    const syncWithFocusAdjust = () =>
      syncViewportHeight(
        isKeyboardOpenRef,
        prevKeyboardOpenRef,
        routeScrollSnapshotRef,
        { adjustFocusedElement: true },
      );
    sync();

    const guardScroll = () => {
      if (isKeyboardOpenRef.current) resetDocumentScroll();
    };

    // Sync on focus changes — Safari's visualViewport resize can lag behind
    // focus events, so we re-sync after a short delay to catch the final state.
    const onFocusChange = () => {
      syncWithFocusAdjust();
      window.setTimeout(syncWithFocusAdjust, 100);
      window.setTimeout(syncWithFocusAdjust, 200);
      window.setTimeout(syncWithFocusAdjust, 300);
      window.setTimeout(syncWithFocusAdjust, 500);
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
