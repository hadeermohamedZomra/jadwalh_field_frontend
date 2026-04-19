import { useLayoutEffect } from "react";
import { Outlet } from "react-router-dom";
import { useLayout } from "@/contexts/LayoutContext";

export function HiddenSidebarLayout() {
  const { setHideSidebar } = useLayout();

  useLayoutEffect(() => {
    setHideSidebar(true);
    return () => setHideSidebar(false);
  }, [setHideSidebar]);

  return <Outlet />;
}
