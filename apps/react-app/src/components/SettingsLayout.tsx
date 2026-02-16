import { useState } from "react";
import { Outlet } from "react-router-dom";
import { useIntl } from "react-intl";
import { Header } from "./Header";
import { Sidebar } from "./Sidebar";
import { useLogout } from "@/services/auth-service";

function SettingsLayout() {
  const intl = useIntl();
  const isRTL = intl.locale === "ar";
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const { mutate: logout } = useLogout();

  const toggleSidebar = () => {
    setIsSidebarOpen((prev) => !prev);
  };

  const closeSidebar = () => {
    setIsSidebarOpen(false);
  };

  return (
    <div
      className="min-h-screen flex flex-col w-full"
      dir={isRTL ? "rtl" : "ltr"}
    >
      <Header onMenuClick={toggleSidebar} onLogout={() => logout()} />
      <div className="flex-1 relative">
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
        <Outlet />
      </div>
    </div>
  );
}

export default SettingsLayout;
