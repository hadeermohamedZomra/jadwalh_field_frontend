import { Outlet } from "react-router-dom";
import { useEffect, useRef } from "react";
import Cookies from "js-cookie";
import { useQueryClient } from "@tanstack/react-query";
import { useMediaQuery } from "usehooks-ts";
import { COOKIES_KEYS } from "@/constants/globalConstants";
import { useDispatch, useSelector } from "react-redux";
import { getLangState, setLang } from "@/store/lang.slice";
import { DropdownMenu } from "@jadwalh-field/ui";
import { useRouteScrollReset } from "@/components/RouteScrollRestoration";
import { useMobileKeyboardFocusGuard } from "@/hooks/useMobileKeyboardFocusGuard";

/**
 * Two-column auth layout matching Jadwalh main app.
 * Form on start side (left in LTR, right in RTL); image/branding on end side.
 * Single column on mobile with logo above form.
 */
export function AuthLayout() {
  const getLangSelected = Cookies.get(COOKIES_KEYS.Language);
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const { lang } = useSelector(getLangState);
  const isRTL = lang === "ar";
  const isMobile = useMediaQuery("(max-width: 1000px)");
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  useRouteScrollReset();
  useMobileKeyboardFocusGuard({
    enabled: isMobile,
    rootRef: scrollContainerRef,
  });

  useEffect(() => {
    const storedLang = localStorage.getItem('lang');
    dispatch(setLang({ lang: getLangSelected || storedLang || "ar" }));
  }, [getLangSelected, dispatch]);

  const otherLang = lang === "en" ? "ar" : "en";
  const currentLabel = lang === "en" ? "English" : "العربية";
  const otherLabel = lang === "en" ? "العربية" : "English";

  return (
    <div
      className="flex flex-col bg-[#f4f4f4]"
      style={{ minHeight: "var(--app-viewport-height)" }}
    >
      <main className="flex-1 flex flex-col md:min-h-[90vh] md:bg-[#e6e6e6]">
        <div className="flex flex-1 flex-col md:flex-row md:min-h-0">
          {/* Form column: logical start (left in LTR, right in RTL) */}
          <div
            ref={scrollContainerRef}
            data-route-scroll-container
            className="flex-1 flex flex-col w-full md:max-w-[460px] md:min-w-0 bg-white md:rounded-tr-2xl md:rounded-tl-none rtl:md:rounded-tl-2xl rtl:md:rounded-tr-none overflow-y-auto overflow-x-hidden"
          >
            {/* Language switch at top: right for Arabic, left for English (start = right in RTL, left in LTR) */}
            <div className="flex px-4 pt-4 md:px-10 md:pt-6 justify-start">
              <DropdownMenu
                className="shadow-none! border border-[#d1d5db] rounded"
                trigger={
                  <button
                    type="button"
                    className="inline-flex items-center gap-1.5 rounded border border-[#d1d5db] bg-[#f9fafb] px-3 py-2 text-sm font-medium text-gray-700 hover:bg-[#f3f4f6] focus:outline-none focus:ring-0 min-h-[34px]"
                    aria-label={currentLabel}
                  >
                    {isRTL ? (
                      <>
                        <span aria-hidden>{currentLabel}</span>
                        <svg
                          className="h-4 w-4 text-gray-500 shrink-0"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          aria-hidden
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M19 9l-7 7-7-7"
                          />
                        </svg>
                      </>
                    ) : (
                      <>
                        <svg
                          className="h-4 w-4 text-gray-500 shrink-0"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          aria-hidden
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M19 9l-7 7-7-7"
                          />
                        </svg>
                        <span aria-hidden>{currentLabel}</span>
                      </>
                    )}
                  </button>
                }
                isRTL={isRTL}
                matchTriggerWidth
              >
                {(close) => (
                  <button
                    type="button"
                    onClick={() => {
                      localStorage.setItem('lang', otherLang);
                      Cookies.set(COOKIES_KEYS.Language, otherLang, { sameSite: 'Lax' });
                      dispatch(setLang({ lang: otherLang }));
                      queryClient.invalidateQueries();
                      close();
                    }}
                    className={`w-full cursor-pointer py-2.5 px-3 text-sm text-[#111827] hover:bg-gray-100 transition-colors whitespace-nowrap ${isRTL ? "text-right" : "text-left"}`}
                  >
                    {otherLabel}
                  </button>
                )}
              </DropdownMenu>
            </div>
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
