import { useEffect, useRef } from "react";

/**
 * Flex column child that gets a real scrollport: `h-0` + `flex-1` + `min-h-0` keeps the
 * box from growing with content so `overflow-y-auto` scrolls this node (not only `main`).
 */
export const boundedScrollRootClassName =
  "route-bounded-scroll-root thin-scrollbar flex h-0 min-h-0 w-full flex-1 flex-col overflow-y-auto overscroll-y-contain outline-none focus:outline-none";

/**
 * Ref for the bounded scroll root; focuses when `visible` so wheel/trackpad scroll works
 * without an extra click after navigation (e.g. route scroll reset blurs focus).
 */
export function useBoundedScrollRootRef(visible: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!visible) return;
    const el = ref.current;
    if (!el) return;
    const run = () => {
      el.focus({ preventScroll: true });
    };
    run();
    const raf = window.requestAnimationFrame(run);
    const t = window.setTimeout(run, 0);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(t);
    };
  }, [visible]);
  return ref;
}
