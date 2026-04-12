import { useState } from "react";
import { Outlet } from "react-router-dom";
import { useIntl } from "react-intl";
import { Header } from "./Header";
import { Sidebar } from "./Sidebar";
import { useGetEnums } from "@/services/global-service";
import { useLogout } from "@/services/auth-service";
import { LayoutProvider, useLayout } from "@/contexts/LayoutContext";
import { useRouteScrollReset } from "./RouteScrollRestoration";

function LayoutInner() {
  const intl = useIntl();
  const isRTL = intl.locale === "ar";
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const { mutate: logout } = useLogout();
  const { hideSidebar } = useLayout();
  useGetEnums();
  useRouteScrollReset();

  const toggleSidebar = () => {
    setIsSidebarOpen((prev) => !prev);
  };

  const closeSidebar = () => {
    setIsSidebarOpen(false);
  };

  return (
    <>
      <style>{`
        .thin-scrollbar::-webkit-scrollbar {
          width: 6px;
          height: 6px;
        }
        .thin-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .thin-scrollbar::-webkit-scrollbar-thumb {
          background: #D1D5DB;
          border-radius: 3px;
        }
        .thin-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #9CA3AF;
        }
        /* Firefox */
        .thin-scrollbar {
          scrollbar-width: thin;
          scrollbar-color: #D1D5DB transparent;
        }
      `}</style>
      <div
        className="flex h-screen max-h-screen min-h-0 w-full flex-col overflow-hidden"
        style={{
          height: "var(--app-viewport-height)",
          maxHeight: "var(--app-viewport-height)",
        }}
        dir={isRTL ? "rtl" : "ltr"}
      >
        <Header onMenuClick={toggleSidebar} onLogout={() => logout()} />
        <div className="flex flex-1 w-full relative overflow-hidden">
          {isSidebarOpen && (
            <button
              type="button"
              aria-label="Close menu overlay"
              onClick={closeSidebar}
              className="fixed inset-0 top-16 bg-black/40 z-[90] lg:hidden border-none p-0 m-0 cursor-pointer"
            />
          )}
          {/* Sidebar - Fixed on desktop, overlay on mobile */}
          {!hideSidebar && (
            <div
              className={`hidden lg:block fixed top-16 h-[calc(100vh-4rem)] w-[256px] shrink-0 bg-[#E6E6E6] z-10
            ${!isRTL ? "left-0 rounded-tl-2xl" : "right-0 rounded-tr-2xl"}`}
            >
              <Sidebar isOpen={true} />
            </div>
          )}

          {/* Mobile Sidebar - Only visible on mobile when open */}
          <div className="lg:hidden">
            <Sidebar isOpen={isSidebarOpen} onClose={closeSidebar} />
          </div>

          {/* Main Content - Scrollable */}
          <div
            className={`flex-1 flex flex-col w-full rounded-t-2xl ${
              !hideSidebar
                ? !isRTL
                  ? "lg:ml-[256px] rounded-tr-2xl"
                  : "lg:mr-[256px] rounded-tl-2xl"
                : ""
            }`}
          >
            <main
              data-route-scroll-container
              className={`flex min-h-0 flex-1 flex-col items-stretch overflow-y-auto overflow-x-hidden overscroll-y-contain bg-[#EEEEEE] p-6 thin-scrollbar h-[calc(100vh-4rem)] ${
                !isRTL ? "rounded-tr-2xl" : "rounded-tl-2xl"
              }`}
              style={{ height: "var(--app-content-height)" }}
            >
              <Outlet />
            </main>
          </div>
        </div>
      </div>
    </>
  );
}

function Layout() {
  return (
    <LayoutProvider>
      <LayoutInner />
    </LayoutProvider>
  );
}

export default Layout;
