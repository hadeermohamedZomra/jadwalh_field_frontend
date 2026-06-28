import React, { useEffect, useRef, useState } from "react";
import Cookies from "js-cookie";
import { COOKIES_KEYS } from "@/constants/globalConstants";
import { FiSearch } from "react-icons/fi";
import { RxAvatar } from "react-icons/rx";
import { HiOutlineMenu } from "react-icons/hi";
import { GoBell } from "react-icons/go";
import { BsInfoCircle } from "react-icons/bs";
import { useIntl } from "react-intl";
import { useMediaQuery } from "usehooks-ts";
import { useQueryClient } from "@tanstack/react-query";
import { useDispatch, useSelector } from "react-redux";
import { getLangState, setLang } from "@/store/lang.slice";
import { DropdownMenu } from "@jadwalh-field/ui";
import Logo from "@/assets/svg/logo.svg?react";
import { useNavigate } from "react-router-dom";
import { useGetProfileData } from "@/services/client-service";
import { setProfile } from "@/store/profile.slice";
import { resolveProfileCompanyName } from "@/utils/profile-company";

export interface HeaderProps {
  onSearch?: (query: string) => void;
  onNotificationsClick?: () => void;
  onSettingsClick?: () => void;
  onUserClick?: () => void;
  onSupportClick?: () => void;
  onLogout?: () => void;
  onMenuClick?: () => void;
}

export function Header({
  onSearch,
  onNotificationsClick,
  onSupportClick,
  onLogout,
  onMenuClick,
}: HeaderProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const intl = useIntl();
  const queryClient = useQueryClient();
  const { lang } = useSelector(getLangState);
  const isRTL = intl.locale === "ar";
  const isMobile = useMediaQuery("(max-width: 1024px)");
  const { data: profileData } = useGetProfileData();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const onLogoutRef = useRef(onLogout);
  onLogoutRef.current = onLogout;

  useEffect(() => {
    if (!profileData) return;

    dispatch(setProfile(profileData));

    // Only redirect when the API explicitly says workspace is not ready (3).
    // If `provisioning_status` is omitted/null, `!== 3` was true and users on
    // deep links (e.g. /requests) were sent through RegisterReferral → WorkspaceLoader → "/".
    const provisioningStatus = profileData.provisioning_status;
    const needsProvisioningFlow =
      typeof provisioningStatus === "number" && provisioningStatus !== 3;

    // Team member status: 2 = active. Omitting `status_key` must not log everyone out.
    const statusKey = profileData.status_key;
    const isInactiveAccount =
      typeof statusKey === "number" && statusKey !== 2;

    if (needsProvisioningFlow) {
      navigate("/register/referral?showLoaderPage=true");
    } else if (isInactiveAccount) {
      onLogoutRef.current?.();
    }
  }, [profileData, dispatch, navigate]);

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchQuery(value);
    onSearch?.(value);
  };

  return (
    <header className="relative z-[1000] flex h-16 min-h-16 shrink-0 items-center justify-between gap-2 overflow-visible bg-black px-[24px] py-[15px] text-white shadow-md">
      <div className={`flex items-center gap-4`}>
        {/* Mobile Menu Button */}
        <button
          onClick={onMenuClick}
          aria-label="Toggle menu"
          className="lg:hidden bg-transparent border-none text-white cursor-pointer p-2 rounded-lg flex items-center justify-center transition-colors duration-200 w-[34px] h-[34px] hover:bg-transparent focus:outline-none focus-visible:outline-none [&_svg]:w-5 [&_svg]:h-5"
        >
          <HiOutlineMenu />
        </button>

        {!isMobile && (
          <div
            className="flex items-center cursor-pointer gap-4"
            onClick={() => navigate("/")}
          >
            <Logo />
            <h1
              className={`text-lg min-w-0 truncate font-semibold m-0 leading-7 text-white`}
            >
              {resolveProfileCompanyName(profileData)}
            </h1>
          </div>
        )}
      </div>

      <div className={`flex items-center gap-2`}>
        {!isMobile && (
          <div className="relative flex items-center">
            <div
              className={`absolute ${isRTL ? "right-4" : "left-4"} text-white pointer-events-none flex items-center text-base`}
            >
              <FiSearch />
            </div>
            <div className="w-[321px] h-[34px] bg-black border border-gray-700 rounded-lg">
              <input
                type="text"
                placeholder={intl.formatMessage({ id: "header.search" })}
                value={searchQuery}
                onChange={handleSearchChange}
                className={`bg-black border border-gray-700 rounded-lg ${isRTL ? "pr-10 pl-4" : "pl-10 pr-4"} py-2 text-white text-sm w-[321px] transition-all duration-200 h-[34px] focus:outline-none focus:border-gray-600 focus:bg-black placeholder:text-gray-500 placeholder:text-sm placeholder:leading-5`}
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
              className="bg-transparent text-white cursor-pointer p-2 rounded-lg flex items-center justify-center transition-colors duration-200 w-[34px] h-[34px] text-xl hover:bg-transparent active:border-none focus:outline-none focus-visible:outline-none [&_svg]:w-5 [&_svg]:h-5"
            >
              <FiSearch />
            </button>
          </div>
        )}

        {isMobile && <div className="w-[1px] h-[16px] bg-[#2D2D2D]"></div>}

        <button
          onClick={onNotificationsClick}
          aria-label="Notifications"
          className=" bg-transparent text-white cursor-pointer p-2 rounded-lg flex items-center justify-center transition-colors duration-200 w-[34px] h-[34px] text-xl hover:bg-transparent active:border-none focus:outline-none focus-visible:outline-none [&_svg]:w-5 [&_svg]:h-5"
        >
          <GoBell />
        </button>
        <div className="w-[1px] h-[16px] bg-[#2D2D2D]"></div>

        <button
          onClick={onNotificationsClick}
          aria-label="Notifications"
          className="bg-transparent text-white cursor-pointer p-2 rounded-lg flex items-center justify-center transition-colors duration-200 w-[34px] h-[34px] text-xl hover:bg-transparent active:border-none focus:outline-none focus-visible:outline-none [&_svg]:w-5 [&_svg]:h-5"
        >
          <BsInfoCircle />
        </button>
        <div className="w-[1px] h-[16px] bg-[#2D2D2D] "></div>
        <DropdownMenu
          trigger={
            <div
              aria-label="User profile"
              className="w-[34px] h-[34px] rounded-full flex items-center justify-center cursor-pointer"
            >
              <RxAvatar size={"32px"} />
            </div>
          }
          isRTL={isRTL}
          width={256}
        >
          {(close) => (
            <>
              {/* User Info Section */}
              <div className="p-4 border-b border-gray-200">
                <div className="flex items-center gap-3">
                  {profileData?.image_url ? (
                    <img
                      src={profileData.image_url}
                      alt="Profile"
                      className="w-10 h-10 rounded-full"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center flex-shrink-0">
                      <span className="text-gray-700 font-semibold text-sm">
                        {getInitials(profileData?.full_name ?? "")}
                      </span>
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-gray-900 font-medium text-sm truncate">
                      {profileData?.full_name}
                    </p>
                    <p className="text-gray-500 text-xs truncate">
                      {profileData?.email}
                    </p>
                  </div>
                </div>
              </div>

              {/* Menu Items */}
              <div className="py-2 px-4">
                <button
                  onClick={() => {
                    onSupportClick?.();
                    close();
                  }}
                  className="w-full cursor-pointer py-2 text-left text-sm text-[#111827] hover:bg-white transition-colors"
                >
                  {intl.formatMessage({ id: "header.support" })}
                </button>

                <button
                  onClick={() => {
                    const newLang = lang === "en" ? "ar" : "en";
                    window.location.reload();
                    localStorage.setItem("lang", newLang);
                    Cookies.set(COOKIES_KEYS.Language, newLang, {
                      sameSite: "Lax",
                    });
                    dispatch(setLang({ lang: newLang }));
                    queryClient.invalidateQueries();
                    close();
                  }}
                  className="w-full cursor-pointer py-2 text-left text-sm text-[#111827] hover:bg-white transition-colors"
                >
                  {intl.locale === "en" ? "العربية" : "English"}
                </button>

                <div className="border-t border-gray-200 my-2"></div>

                <button
                  onClick={() => {
                    onLogout?.();
                    close();
                  }}
                  className="w-full cursor-pointer py-2 text-left text-sm text-[#111827] hover:bg-white transition-colors"
                >
                  {intl.formatMessage({ id: "header.logout" })}
                </button>
              </div>
            </>
          )}
        </DropdownMenu>
      </div>
      {isMobile && isMobileSearchOpen && (
        <>
          <div
            className="fixed inset-0 z-[999]"
            onClick={() => setIsMobileSearchOpen(false)}
            aria-hidden
          />
          <div className="absolute left-0 right-0 top-full z-[1001] px-4 pt-2">
            <div className="relative bg-black">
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
                autoFocus
                className={`w-full bg-black border border-gray-700 rounded-lg ${isRTL ? "pr-10 pl-4" : "pl-10 pr-4"} py-2 text-white text-sm h-[38px] focus:outline-none focus:border-gray-600 focus:bg-black placeholder:text-gray-500 placeholder:text-sm placeholder:leading-5`}
              />
            </div>
          </div>
        </>
      )}
    </header>
  );
}
