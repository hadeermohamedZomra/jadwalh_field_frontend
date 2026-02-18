import React, { useState, useRef, useEffect } from "react";
import { FiSearch, FiShield } from "react-icons/fi";
import { RxAvatar } from "react-icons/rx";
import { HiOutlineMenu } from "react-icons/hi";
import { GoBell } from "react-icons/go";
import { BsInfoCircle } from "react-icons/bs";
import { useIntl } from "react-intl";
import { useLocale } from "../hooks/useLocale";
import { useCurrentUser } from "../services/auth-service";
import { useMediaQuery } from "usehooks-ts";
import { useNavigate } from "react-router-dom";

export interface HeaderProps {
  companyName?: string;
  onSearch?: (query: string) => void;
  onNotificationsClick?: () => void;
  onSettingsClick?: () => void;
  onUserClick?: () => void;
  onSupportClick?: () => void;
  onLogout?: () => void;
  onMenuClick?: () => void;
}

export function Header({
  companyName = "Company Name",
  onSearch,
  onNotificationsClick,
  onSettingsClick,
  onUserClick,
  onSupportClick,
  onLogout,
  onMenuClick,
}: HeaderProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const intl = useIntl();
  const { locale, changeLocale } = useLocale();
  const { data: currentUser } = useCurrentUser();
  const isRTL = intl.locale === "ar";
  const isMobile = useMediaQuery("(max-width: 1024px)");
  const navigate = useNavigate();
  // Default user data if not available
  const user = currentUser || {
    name: "Nesma Nader",
    email: "cool.cloth1896@fastmail.com",
  };

  // Get user initials
  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false);
      }
    };

    if (isUserMenuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isUserMenuOpen]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchQuery(value);
    onSearch?.(value);
  };

  const handleUserClick = () => {
    setIsUserMenuOpen(!isUserMenuOpen);
    onUserClick?.();
  };

  const handleLanguageChange = (newLocale: string) => {
    changeLocale(newLocale);
    setIsUserMenuOpen(false);
  };

  const handleSupportClick = () => {
    onSupportClick?.();
    setIsUserMenuOpen(false);
  };

  const handleLogout = () => {
    onLogout?.();
    setIsUserMenuOpen(false);
  };

  return (
    <header className="relative overflow-visible bg-black text-white py-[15px] px-[24px] flex items-center justify-between gap-2 shadow-md sticky top-0 z-[1000] h-16 m-h-16 ">
      <div className={`flex items-center gap-4`}>
        {/* Mobile Menu Button */}
        <button
          onClick={onMenuClick}
          aria-label="Toggle menu"
          className="lg:hidden bg-transparent border-none text-white cursor-pointer p-2 rounded-md flex items-center justify-center transition-colors duration-200 w-[34px] h-[34px] hover:bg-transparent focus:outline-none focus-visible:outline-none [&_svg]:w-5 [&_svg]:h-5"
        >
          <HiOutlineMenu />
        </button>

        <div className="flex items-center gap-4" onClick={() => navigate("/")}>
          <div className="w-8 h-8 bg-gradient-to-br from-amber-500 to-orange-500 rounded flex items-center justify-center border border-white/20 text-white [&_svg]:w-[18px] [&_svg]:h-[18px]">
            <FiShield />
          </div>
          <h1 
            className={`${isMobile ? "text-sm" : "text-lg"} font-semibold m-0 leading-7 text-white`}
          >
            {companyName}
          </h1>
        </div>
      </div>

      <div className={`flex items-center gap-2`}>
        {!isMobile && (
          <div className="relative flex items-center">
            <div
              className={`absolute ${isRTL ? "right-4" : "left-4"} text-white pointer-events-none flex items-center text-base`}
            >
              <FiSearch />
            </div>
            <div className="w-[321px] h-[34px] bg-black border border-gray-700 rounded-md">
              <input
                type="text"
                placeholder={intl.formatMessage({ id: "header.search" })}
                value={searchQuery}
                onChange={handleSearchChange}
                className={`bg-black border border-gray-700 rounded-md ${isRTL ? "pr-10 pl-4" : "pl-10 pr-4"} py-2 text-white text-sm w-[321px] transition-all duration-200 h-[34px] focus:outline-none focus:border-gray-600 focus:bg-black placeholder:text-gray-500 placeholder:text-sm placeholder:leading-5`}
              />
            </div>
          </div>
        )}

        {isMobile && (
          <div className="relative flex items-center">
            <button
              type="button"
              aria-label={intl.formatMessage({ id: "header.search" })}
              onClick={() => setIsMobileSearchOpen((prev) => !prev)}
              className="bg-transparent text-white cursor-pointer p-2 rounded-md flex items-center justify-center transition-colors duration-200 w-[34px] h-[34px] text-xl hover:bg-transparent active:border-none focus:outline-none focus-visible:outline-none [&_svg]:w-5 [&_svg]:h-5"
            >
              <FiSearch />
            </button>
          </div>
        )}

        <button
          onClick={onNotificationsClick}
          aria-label="Notifications"
          className=" bg-transparent text-white cursor-pointer p-2 rounded-md flex items-center justify-center transition-colors duration-200 w-[34px] h-[34px] text-xl hover:bg-transparent active:border-none focus:outline-none focus-visible:outline-none [&_svg]:w-5 [&_svg]:h-5"
        >
          <GoBell />
        </button>
        <div className="w-[1px] h-[16px] bg-[#2D2D2D]"></div>

        <button
          onClick={onNotificationsClick}
          aria-label="Notifications"
          className="bg-transparent text-white cursor-pointer p-2 rounded-md flex items-center justify-center transition-colors duration-200 w-[34px] h-[34px] text-xl hover:bg-transparent active:border-none focus:outline-none focus-visible:outline-none [&_svg]:w-5 [&_svg]:h-5"
        >
          <BsInfoCircle />
        </button>
        <div className="w-[1px] h-[16px] bg-[#2D2D2D] "></div>
        <div className="relative" ref={menuRef}>
          <div
            onClick={handleUserClick}
            aria-label="User profile"
            className="w-[34px] h-[34px] rounded-full  flex items-center justify-center cursor-pointer"
          >
            <RxAvatar size={"32px"} />
          </div>

          {/* User Dropdown Menu */}
          {isUserMenuOpen && (
            <div
              className={`absolute ${isRTL ? "left-0" : "right-0"} top-full mt-2 w-64 bg-white rounded-lg shadow-lg z-[2000] overflow-hidden`}
            >
              {/* User Info Section */}
              <div className="p-4 border-b border-gray-200">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center flex-shrink-0">
                    <span className="text-gray-700 font-semibold text-sm">
                      {getInitials(user.name)}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-gray-900 font-medium text-sm truncate">
                      {user.name}
                    </p>
                    <p className="text-gray-500 text-xs truncate">
                      {user.email}
                    </p>
                  </div>
                </div>
              </div>

              {/* Menu Items */}
              <div className="py-2 px-4">
                <button
                  onClick={handleSupportClick}
                  className="w-full cursor-pointer py-2 text-left text-sm text-[#111827] hover:bg-white transition-colors"
                >
                  {intl.formatMessage({ id: "header.support" })}
                </button>

                <button
                  onClick={() =>
                    handleLanguageChange(locale === "en" ? "ar" : "en")
                  }
                  className="w-full cursor-pointer py-2 text-left text-sm text-[#111827] hover:bg-white transition-colors"
                >
                  {intl.locale === "en" ? "العربية" : "English"}
                </button>

                {/* Separator */}
                <div className="border-t border-gray-200 my-2"></div>

                <button
                  onClick={handleLogout}
                  className="w-full cursor-pointer py-2 text-left text-sm text-[#111827] hover:bg-white transition-colors"
                >
                  {intl.formatMessage({ id: "header.logout" })}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      {isMobile && isMobileSearchOpen && (
        <div className="absolute left-0 right-0 top-full z-[1001] px-4 pt-2">
          <div className="relative">
            <div
              className={`absolute ${isRTL ? "right-4" : "left-4"} top-1/2 -translate-y-1/2 text-white pointer-events-none flex items-center text-base`}
            >
              <FiSearch />
            </div>
            <input
              type="text"
              placeholder={intl.formatMessage({ id: "header.search" })}
              value={searchQuery}
              onChange={handleSearchChange}
              onBlur={() => setIsMobileSearchOpen(false)}
              autoFocus
              className={`w-full bg-black border border-gray-700 rounded-md ${isRTL ? "pr-10 pl-4" : "pl-10 pr-4"} py-2 text-white text-sm h-[38px] focus:outline-none focus:border-gray-600 focus:bg-black placeholder:text-gray-500 placeholder:text-sm placeholder:leading-5`}
            />
          </div>
        </div>
      )}
    </header>
  );
}
