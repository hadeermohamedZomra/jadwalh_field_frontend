import { Outlet } from "react-router-dom";
import { useEffect } from "react";
import Cookies from "js-cookie";
import { COOKIES_KEYS } from "@/constants/globalConstants";
import { useDispatch } from "react-redux";
import { setLang } from "@/store/lang.slice";

/**
 * Two-column auth layout matching Jadwalh main app.
 * Form on start side (left in LTR, right in RTL); image/branding on end side.
 * Single column on mobile with logo above form.
 */
export function AuthLayout() {
  const getLangSelected = Cookies.get(COOKIES_KEYS.Language);
  const dispatch = useDispatch();
  console.log(getLangSelected);
  useEffect(() => {
    dispatch(setLang({ lang: getLangSelected || "ar" }));
  }, [getLangSelected]);

  return (
    <div className="min-h-screen bg-[#f4f4f4] flex flex-col">
      <main className="flex-1 flex flex-col md:min-h-[90vh] md:bg-[#e6e6e6]">
        <div className="flex flex-1 flex-col md:flex-row md:min-h-0">
          {/* Form column: logical start (left in LTR, right in RTL) */}
          <div className="flex-1 flex flex-col w-full md:max-w-[460px] md:min-w-0 bg-white md:rounded-tr-2xl md:rounded-tl-none rtl:md:rounded-tl-2xl rtl:md:rounded-tr-none overflow-y-auto overflow-x-hidden">
            {/* Logo on mobile only */}
            <div className="flex justify-center py-6 md:hidden">
              <div className="text-xl font-semibold text-gray-800">Field</div>
            </div>
            <div className="flex-1 flex items-center justify-center px-4 py-6 md:px-10 md:py-10 min-w-0">
              <div className="w-full max-w-md min-w-0">
                <Outlet />
              </div>
            </div>
          </div>

          {/* Image/Branding column: logical end; hidden on mobile */}
          <div className="hidden md:flex flex-1 bg-[#e5e7eb] items-center justify-center p-8 md:rounded-tl-2xl rtl:md:rounded-tr-2xl rtl:md:rounded-tl-none min-h-[280px]">
            <div className="flex flex-col items-center justify-center gap-6 text-center max-w-md">
              <div className="w-24 h-24 rounded-2xl bg-gray-200 flex items-center justify-center">
                <span className="text-3xl font-bold text-[#060606]">F</span>
              </div>
              <p className="text-gray-600 text-lg">
                Manage your field operations in one place.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
