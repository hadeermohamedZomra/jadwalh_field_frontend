import { useLayoutEffect, useRef } from "react";
import { Outlet, useLocation, type Location } from "react-router-dom";

const SCROLL_CONTAINER_SELECTOR =
  ".route-bounded-scroll-root, [data-route-scroll-container]";

function scrollElementToTop(element: HTMLElement) {
  element.scrollTo({ top: 0, left: 0, behavior: "auto" });
  element.scrollTop = 0;
  element.scrollLeft = 0;
}

export function resetScrollPosition() {
  window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  document.scrollingElement?.scrollTo({ top: 0, left: 0, behavior: "auto" });
  document.scrollingElement?.scrollTo(0, 0);
  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;

  document
    .querySelectorAll<HTMLElement>(SCROLL_CONTAINER_SELECTOR)
    .forEach(scrollElementToTop);
}

export function useRouteScrollReset() {
  const location = useLocation();
  const prevPathnameRef = useRef(location.pathname);
  const prevLocationRef = useRef<Pick<Location, "pathname" | "search"> | null>(
    null,
  );

  useLayoutEffect(() => {
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }

    const prevLoc = prevLocationRef.current;
    prevLocationRef.current = {
      pathname: location.pathname,
      search: location.search,
    };

    // List filters use `setSearchParams(..., { replace: true })` on the same path.
    // Do not jump scroll to top on query-only changes; filter UIs use `preserveScrollAroundAnchor`.
    const isQueryOnlySamePath =
      prevLoc != null &&
      prevLoc.pathname === location.pathname &&
      prevLoc.search !== location.search;

    if (isQueryOnlySamePath) {
      return;
    }

    // Blur only on real route changes. In-page filter updates (`?search=…`, etc.) change
    // `location.search` and must not steal focus from inputs (e.g. jobs list search).
    const pathnameChanged = prevPathnameRef.current !== location.pathname;
    prevPathnameRef.current = location.pathname;
    if (pathnameChanged && document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }

    resetScrollPosition();
    const frameId = window.requestAnimationFrame(() => {
      resetScrollPosition();
    });
    const timeoutId = window.setTimeout(() => {
      resetScrollPosition();
    }, 120);

    return () => {
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(timeoutId);
    };
  }, [location.key, location.pathname, location.search]);
}

export function RouteScrollRestoration() {
  useRouteScrollReset();

  return <Outlet />;
}
