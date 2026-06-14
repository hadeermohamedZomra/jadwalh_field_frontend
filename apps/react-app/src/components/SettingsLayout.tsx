import { useRef, useState } from "react";
import { Outlet } from "react-router-dom";
import { useIntl } from "react-intl";
import { useMediaQuery } from "usehooks-ts";
import { Header } from "./Header";
import { Sidebar } from "./Sidebar";
import { useLogout } from "@/services/auth-service";
import { useRouteScrollReset } from "./RouteScrollRestoration";
import { useMobileKeyboardFocusGuard } from "@/hooks/useMobileKeyboardFocusGuard";

function SettingsLayout() {
  const intl = useIntl();
  const isRTL = intl.locale === "ar";
  const isMobile = useMediaQuery("(max-width: 1000px)");
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const { mutate: logout } = useLogout();
  useRouteScrollReset();
  useMobileKeyboardFocusGuard({
    enabled: isMobile,
    rootRef: scrollContainerRef,
  });

  const toggleSidebar = () => {
    setIsSidebarOpen((prev) => !prev);
  };

  const closeSidebar = () => {
    setIsSidebarOpen(false);
  };

  return (
    <div
      className="flex h-screen max-h-screen min-h-0 w-full flex-col overflow-hidden"
      style={{
        height: "var(--app-viewport-height)",
        maxHeight: "var(--app-viewport-height)",
      }}
      dir={isRTL ? "rtl" : "ltr"}
    >
      <Header onMenuClick={toggleSidebar} onLogout={() => logout()} />
      <div className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        {isSidebarOpen && (
          <button
            type="button"
            aria-label="Close menu overlay"
            onClick={closeSidebar}
            className="fixed inset-0 top-16 bg-black/40 z-[90] lg:hidden border-none p-0 m-0 cursor-pointer"
          />
        )}
        <div className="lg:hidden">
          <Sidebar isOpen={isSidebarOpen} onClose={closeSidebar} />
        </div>
        <div
          ref={scrollContainerRef}
          data-route-scroll-container
          className="thin-scrollbar flex min-h-0 min-w-0 flex-1 basis-0 flex-col items-start overflow-y-auto overflow-x-hidden bg-[#f5f5f5]"
        >
          <Outlet />
        </div>
      </div>
    </div>
  );
}

export default SettingsLayout;
