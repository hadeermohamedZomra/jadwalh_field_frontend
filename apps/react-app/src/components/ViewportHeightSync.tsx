import { useLayoutEffect, useRef } from "react";

const VIEWPORT_HEIGHT_VAR = "--app-viewport-height";
const BOTTOM_INSET_VAR = "--app-browser-bottom-inset";
const KEYBOARD_THRESHOLD_PX = 160;

function isSafariBrowser() {
  if (typeof window === "undefined") return false;

  const { userAgent, vendor } = window.navigator;
  const isSafariEngine = /Safari/i.test(userAgent);
  const isAppleVendor = vendor === "Apple Computer, Inc.";
  const isExcludedBrowser =
    /Chrome|Chromium|CriOS|FxiOS|EdgiOS|OPiOS|YaBrowser|DuckDuckGo/i.test(
      userAgent,
    );

  return isSafariEngine && isAppleVendor && !isExcludedBrowser;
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

function syncViewportHeight(lastStableViewportHeightRef: { current: number }) {
  const viewport = window.visualViewport;
  const fallbackHeight = window.innerHeight;
  const rawViewportHeight = Math.round(viewport?.height ?? fallbackHeight);
  const rawBottomInset = viewport
    ? Math.max(
        0,
        Math.round(window.innerHeight - viewport.height - viewport.offsetTop),
      )
    : 0;
  const isKeyboardOpen =
    rawBottomInset > KEYBOARD_THRESHOLD_PX &&
    isKeyboardFocusableElement(document.activeElement);
  const viewportHeight = isKeyboardOpen
    ? lastStableViewportHeightRef.current
    : rawViewportHeight;
  const bottomInset = isKeyboardOpen ? 0 : rawBottomInset;

  if (!isKeyboardOpen) {
    lastStableViewportHeightRef.current = viewportHeight;
  }

  document.documentElement.style.setProperty(
    VIEWPORT_HEIGHT_VAR,
    `${viewportHeight}px`,
  );
  document.documentElement.style.setProperty(
    BOTTOM_INSET_VAR,
    `${bottomInset}px`,
  );
}

export function ViewportHeightSync() {
  const lastStableViewportHeightRef = useRef(
    typeof window !== "undefined" ? window.innerHeight : 0,
  );

  useLayoutEffect(() => {
    if (!isSafariBrowser()) return;

    syncViewportHeight(lastStableViewportHeightRef);

    const handleViewportChange = () => {
      syncViewportHeight(lastStableViewportHeightRef);
    };

    window.addEventListener("resize", handleViewportChange);
    window.addEventListener("orientationchange", handleViewportChange);
    window.visualViewport?.addEventListener("resize", handleViewportChange);
    window.visualViewport?.addEventListener("scroll", handleViewportChange);

    return () => {
      window.removeEventListener("resize", handleViewportChange);
      window.removeEventListener("orientationchange", handleViewportChange);
      window.visualViewport?.removeEventListener("resize", handleViewportChange);
      window.visualViewport?.removeEventListener("scroll", handleViewportChange);
    };
  }, []);

  return null;
}
