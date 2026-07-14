"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Menu,
  Search,
  Bell,
  CircleHelp,
  User,
  Settings,
  LogOut,
  Globe,
  X,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { useLang } from "../contexts/LangContext";
import { useTenant } from "../hooks/useTenant";
import { useClientLogout } from "../hooks/useClientLogout";
import { useSelector } from "react-redux";
import {
  selectClientProfile,
  selectCompanySettings,
} from "../store/profile.slice";

export interface HeaderProps {
  onMenuClick?: () => void;
}

export function Header({ onMenuClick }: HeaderProps) {
  const { t } = useTranslation();
  const { lang, setLang, isRTL } = useLang();
  const { tenant, path } = useTenant();
  const logout = useClientLogout(tenant);
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const client = useSelector(selectClientProfile);
  const business = useSelector(selectCompanySettings);


  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setAccountMenuOpen(false);
      }
    }
    if (accountMenuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [accountMenuOpen]);

  return (
    <header className="relative z-[1000] flex h-14 shrink-0 items-center gap-4 bg-black px-4 text-white">
      {!mobileSearchOpen && (
        <>
          <button
            onClick={onMenuClick}
            aria-label="Open menu"
            className="inline-flex lg:hidden items-center justify-center rounded-full w-8 h-8 text-[#D1D5DB] hover:text-white hover:bg-white/8 border-none bg-transparent cursor-pointer flex-shrink-0"
          >
            <Menu className="w-5 h-5 stroke-[1.6]" />
          </button>

          <Link
            href={path("/clienthub")}
            className="flex items-center gap-3 no-underline text-white flex-shrink-0"
          >
            {business?.logo_url ? (
              <img
                src={business?.logo_url}
                alt={business?.company_name}
                className="w-8 h-8 rounded-full object-cover"
              />
            ) : (
              <div className="flex size-8 items-center justify-center rounded-full bg-[#E2BA63] text-black text-sm font-bold">
                {business?.company_name?.charAt(0).toLocaleUpperCase()}
              </div>
            )}
            <span className="hidden lg:inline text-sm font-semibold">
              {business?.company_name}
            </span>
          </Link>

          <div className="hidden lg:flex items-center w-[320px] max-w-[36vw] ml-auto relative">
            <div className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#D1D5DB]">
              <Search size={18} strokeWidth={1.5} />
            </div>
            <input
              type="text"
              placeholder={t("listPage.searchPlaceholder")}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="min-w-0 flex-1 text-white text-[13px] bg-transparent border-none outline-none placeholder:text-gray-300 placeholder:text-[13px] py-1.5 pl-9 pr-3"
            />
          </div>

          <button
            aria-label="Search"
            onClick={() => setMobileSearchOpen(true)}
            className={`inline-flex lg:hidden items-center justify-center rounded-full w-[38px] h-[38px] text-[#D1D5DB] hover:text-white hover:bg-white/8 border-none bg-transparent cursor-pointer ${mobileSearchOpen ? "hidden" : "inline-flex"} ml-auto`}
          >
            <Search className="w-5 h-5 stroke-[1.6]" />
          </button>

          <div
            className={`flex items-center gap-3 ${mobileSearchOpen ? "hidden lg:flex" : "flex"}`}
          >
            <div className="relative inline-flex">
              <button
                aria-label="Notifications"
                className="relative inline-flex items-center justify-center rounded-full w-9 h-9 text-[#D1D5DB] hover:text-white hover:bg-white/8 border-none bg-transparent cursor-pointer"
              >
                <Bell size={18} strokeWidth={1.5} />
              </button>
              <span className="rounded-full bg-[#F0323B] min-w-[15px] h-[15px] px-[4px] text-[10px] font-bold leading-[15px] text-white text-center absolute top-[3px] right-[3px]">
                2
              </span>
            </div>

            <button
              aria-label="Help"
              className="hidden lg:inline-flex items-center justify-center rounded-full w-9 h-9 text-[#D1D5DB] hover:text-white hover:bg-white/8 border-none bg-transparent cursor-pointer"
            >
              <CircleHelp size={18} strokeWidth={1.5} />
            </button>

            <div ref={menuRef} className="relative inline-flex">
              <button
                aria-label="Account"
                onClick={() => setAccountMenuOpen((prev) => !prev)}
                className="inline-flex items-center justify-center rounded-full p-0 border-none bg-transparent cursor-pointer focus-visible:outline-none focus-visible:shadow-[0_0_0_2px_#4F46E5]"
              >
                <span
                  className="flex items-center pt-1 justify-center rounded-full bg-[#EFEEFF] text-[#4F46E5] font-semibold select-none flex-shrink-0 overflow-hidden"
                  title={`${client?.first_name} ${client?.last_name}`}
                  style={{ width: 32, height: 32, fontSize: 12.8 }}
                >
                  {client?.first_name?.charAt(0).toLocaleUpperCase()}{" "}
                  {client?.last_name?.charAt(0).toLocaleUpperCase()}
                </span>
              </button>

              {accountMenuOpen && (
                <div
                  className={`absolute ${isRTL ? "left-0" : "right-0"} top-full mt-2 w-[280px] bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden`}
                  style={{ zIndex: 9999 }}
                >
                  <div className="flex items-center gap-3 px-4 py-4">
                    <span
                      className="flex items-center justify-center w-10 h-10 rounded-full bg-gray-300 text-gray-700 text-sm font-semibold"
                      title={`${client?.first_name} ${client?.last_name}`}
                    >
                      {client?.first_name?.charAt(0).toLocaleUpperCase()}{" "}
                      {client?.last_name?.charAt(0).toLocaleUpperCase()}
                    </span>
                    <div>
                      <div className="text-sm font-semibold text-gray-900">
                        {client?.first_name} {client?.last_name}
                      </div>
                      <div className="text-xs text-gray-500">
                        {client?.email}
                      </div>
                    </div>
                  </div>

                  {/* <button
                    onClick={() => {
                      setAccountMenuOpen(false);
                      router.push('/clienthub/profile');
                    }}
                    className="flex items-center gap-3 w-full px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 border-none bg-transparent cursor-pointer text-left"
                  >
                    <User className="w-5 h-5 text-gray-500" />
                    My profile
                  </button> */}

                  {/* <button
                    onClick={() => {
                      setAccountMenuOpen(false);
                      router.push('/clienthub/settings');
                    }}
                    className="flex items-center gap-3 w-full px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 border-none bg-transparent cursor-pointer text-left"
                  >
                    <Settings className="w-5 h-5 text-gray-500" />
                    Settings
                  </button> */}

                  <div className="h-px bg-gray-200 mx-4" />

                  <button
                    onClick={() => {
                      setAccountMenuOpen(false);
                      setLang(lang === "en" ? "ar" : "en");
                    }}
                    className="flex items-center gap-3 w-full px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 border-none bg-transparent cursor-pointer text-left"
                  >
                    <Globe className="w-5 h-5 text-gray-500" />
                    {lang === "en" ? "العربية" : "English"}
                  </button>

                  <button
                    onClick={() => {
                      setAccountMenuOpen(false);
                      logout();
                    }}
                    className="flex items-center gap-3 w-full px-4 py-3 text-sm text-red-600 hover:bg-red-50 border-none bg-transparent cursor-pointer text-left"
                  >
                    <LogOut className="w-5 h-5 text-red-500" />
                    {t("auth.logout")}
                  </button>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {mobileSearchOpen && (
        <div
          className={`flex-1 lg:hidden ${mobileSearchOpen ? "flex" : "hidden"}`}
        >
          <div className="flex items-center w-full ml-2 relative">
            <div className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#D1D5DB]">
              <Search size={18} strokeWidth={1.5} />
            </div>
            <input
              type="text"
              placeholder={t("listPage.searchPlaceholder")}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="min-w-0 flex-1 text-white text-[13px] bg-transparent border-none outline-none placeholder:text-gray-300 placeholder:text-[13px] py-1.5 pl-9 pr-3"
            />
            <button
              aria-label="Close search"
              onClick={() => setMobileSearchOpen(false)}
              className="inline-flex items-center justify-center rounded-full w-[34px] h-[34px] text-[#D1D5DB] hover:text-white hover:bg-white/8 border-none bg-transparent cursor-pointer ml-1"
            >
              <X size={18} strokeWidth={1.5} />
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
