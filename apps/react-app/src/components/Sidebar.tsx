import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useIntl } from "react-intl";
import { SlSettings } from "react-icons/sl";
import {
  HiOutlineClipboardDocumentCheck,
  HiOutlineInboxArrowDown,
  HiOutlineMegaphone,
  HiOutlineChartBar,
  HiOutlineUserGroup,
  HiOutlineWrenchScrewdriver,
  HiOutlineBanknotes,
  HiOutlinePuzzlePiece,
  HiOutlineXMark,
  HiOutlineCalendar,
} from "react-icons/hi2";
import { IoChevronDown } from "react-icons/io5";
import logoImg from "@/assets/svg/logo.svg?url";
import { useNavigate } from "react-router-dom";
import { useGetProfileData } from "@/services/client-service";
import { useMediaQuery } from "usehooks-ts";
import { useSelector } from "react-redux";
import { getFeatureFlags } from "@/store/profile.slice";
import { useHasPermission } from "@/hooks/usePermission";

function isSafariBrowser() {
  if (typeof window === "undefined") return false;

  const { userAgent, vendor } = window.navigator;
  const isSafariEngine = /Safari/i.test(userAgent);
  const isAppleVendor = vendor === "Apple Computer, Inc.";
  const isExcludedBrowser =
    /Chrome|Chromium|CriOS|FxiOS|EdgiOS|OPiOS|YaBrowser|DuckDuckGo/i.test(
      userAgent,
    );

  return isSafariEngine && isAppleVendor && !isExcludedBrowser;
}

interface NavItemConfig {
  id: string;
  labelKey: string;
  icon: React.ReactNode;
  path: string;
  activePath?: string;
  visible: boolean;
  subItems?: Array<{
    id: string;
    labelKey: string;
    icon: React.ReactNode;
    path: string;
    activePath?: string;
    visible?: boolean;
  }>;
}

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export function Sidebar({ isOpen = true, onClose }: SidebarProps) {
  const featureFlags = useSelector(getFeatureFlags);
  const hasClientsIndex = useHasPermission("clients.index");
  const hasServiceRequestsIndex = useHasPermission("clients.service_requests.index");
  const hasJobsIndex = useHasPermission("jobs.index");
  const isFeatureEnabled = (key: string) => Boolean(featureFlags?.[key]);

  const navItems: NavItemConfig[] = [
    {
      id: "calendar",
      labelKey: "sidebar.calendar",
      icon: <HiOutlineCalendar color="#0D2B46" />,
      path: "/calendar?setup=1",
      activePath: "/calendar",
      visible: true,
    },
    {
      id: "clients",
      labelKey: "sidebar.clients",
      icon: <HiOutlineUserGroup color="#0D2B46" />,
      path: "/clients",
      visible: isFeatureEnabled("clients") && hasClientsIndex,
    },
    {
      id: "requests",
      labelKey: "sidebar.requests",
      icon: <HiOutlineInboxArrowDown color="#0D2B46" />,
      path: "/requests",
      visible: isFeatureEnabled("service_requests") && hasServiceRequestsIndex,
    },
    {
      id: "jobs",
      labelKey: "sidebar.jobs",
      icon: <HiOutlineWrenchScrewdriver color="#0D2B46" />,
      path: "/jobs",
      visible: isFeatureEnabled("jobs") && hasJobsIndex,
    },
    {
      id: "invoices",
      labelKey: "sidebar.invoices",
      icon: <HiOutlineClipboardDocumentCheck color="#0D2B46" />,
      path: "/invoices",
      visible: isFeatureEnabled("invoices"),
    },
    {
      id: "marketing",
      labelKey: "sidebar.marketing",
      icon: <HiOutlineMegaphone color="#0D2B46" />,
      path: "/marketing",
      visible: isFeatureEnabled("marketing"),
      subItems: [
        {
          id: "insights",
          labelKey: "sidebar.insights",
          icon: <HiOutlineChartBar color="#0D2B46" />,
          path: "/marketing/insights",
          visible: isFeatureEnabled("insights"),
        },
        {
          id: "expenses",
          labelKey: "sidebar.expenses",
          icon: <HiOutlineBanknotes color="#0D2B46" />,
          path: "/marketing/expenses",
          visible: isFeatureEnabled("expenses"),
        },
        {
          id: "apps",
          labelKey: "sidebar.apps",
          icon: <HiOutlinePuzzlePiece color="#0D2B46" />,
          path: "/marketing/apps",
          visible: isFeatureEnabled("apps"),
        },
      ],
    },
    {
      id: "insights",
      labelKey: "sidebar.insights",
      icon: <HiOutlineChartBar color="#0D2B46" />,
      path: "/insights",
      visible: isFeatureEnabled("insights"),
    },
    {
      id: "expenses",
      labelKey: "sidebar.expenses",
      icon: <HiOutlineBanknotes color="#0D2B46" />,
      path: "/expenses",
      visible: isFeatureEnabled("expenses"),
    },
    {
      id: "apps",
      labelKey: "sidebar.apps",
      icon: <HiOutlinePuzzlePiece color="#0D2B46" />,
      path: "/apps",
      visible: isFeatureEnabled("apps"),
    },
  ];

  const intl = useIntl();
  const location = useLocation();
  const isRTL = intl.locale === "ar";
  const isMobile = useMediaQuery("(max-width: 1024px)");
  const { data: profileData } = useGetProfileData();
  const navigate = useNavigate();
  const showSettingsLink =
    profileData?.role_key === 1 || profileData?.role_key === 5;
  const shouldUseSafariMobileLayout =
    Boolean(onClose) && isMobile && isSafariBrowser();
  const [expandedSections, setExpandedSections] = useState<Set<string>>(
    new Set(),
  );

  const toggleSection = (sectionId: string) => {
    setExpandedSections((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(sectionId)) {
        newSet.delete(sectionId);
      } else {
        newSet.add(sectionId);
      }
      return newSet;
    });
  };

  const isActive = (path: string) => {
    return (
      location.pathname === path || location.pathname.startsWith(path + "/")
    );
  };

  const isSectionExpanded = (sectionId: string) => {
    return expandedSections.has(sectionId);
  };

  const settingsActive = isActive("/settings");

  // Close sidebar when clicking on a link (mobile)
  const handleLinkClick = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (onClose) {
      onClose();
    }
  };

  // Calculate transform for mobile sidebar
  const getTransform = () => {
    if (!onClose) return "translateX(0)"; // Desktop sidebar
    if (isOpen) return "translateX(0)"; // Open state
    // Closed state - slide off-screen based on RTL
    return isRTL ? "translateX(100%)" : "translateX(-100%)";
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

      {shouldUseSafariMobileLayout && (
        <div
          aria-hidden="true"
          className={`
            fixed
            ${isRTL ? "right-0" : "left-0"}
            w-[256px] max-w-[80vw]
            bg-[#E6E6E6]
            z-[99]
            pointer-events-none
            transition-transform duration-400 ease-in-out
          `}
          style={{
            top: "100svh",
            height: "calc(100lvh - 100svh)",
            transform: getTransform(),
          }}
        />
      )}

      <aside
        className={`
          fixed
          top-16
          ${isRTL ? "right-0" : "left-0"}
          h-[calc(100svh-4rem)]
          w-[256px] max-w-[80vw]
          bg-[#E6E6E6] 
          flex flex-col overflow-hidden z-[100]
          transition-transform duration-400 ease-in-out
          ${!isRTL ? "md:rounded-tl-2xl" : "md:rounded-tr-2xl"}
          rounded-none md:rounded-tl-2xl md:rounded-tr-2xl
        `}
        style={{
          transform: onClose ? getTransform() : "translateX(0)",
          height: shouldUseSafariMobileLayout
            ? "calc(100svh - var(--app-header-height))"
            : "calc(100lvh - var(--app-header-height))",
          maxHeight: shouldUseSafariMobileLayout
            ? "calc(100svh - var(--app-header-height))"
            : "calc(100lvh - var(--app-header-height))",
        }}
      >
        {/* Mobile Close Button */}
        {onClose && (
          <div
            className={`flex ${isRTL ? "justify-start" : "justify-end"} px-4 pt-2 lg:hidden`}
          >
            <button
              onClick={onClose}
              aria-label="Close menu"
              className="bg-transparent border-none text-[#111827] cursor-pointer p-2 rounded-lg flex items-center justify-center transition-colors duration-400 hover:bg-gray-200 focus:outline-none focus-visible:outline-none [&_svg]:w-6 [&_svg]:h-6"
            >
              <HiOutlineXMark />
            </button>
          </div>
        )}
        {isMobile && (
          <div
            className="flex items-center cursor-pointer gap-3 px-4 pb-3 w-full justify-center mt-2"
            onClick={() => navigate("/")}
          >
            <img
              src={logoImg}
              alt=""
              className="w-8 h-8 object-contain flex-shrink-0"
            />
            <h1
              className={`text-sm font-semibold m-0 leading-7 text-[#111827] truncate min-w-0`}
            >
              {profileData?.company_name}
            </h1>
          </div>
        )}
        <ul className="list-none px-[12px] py-[16px] m-0 flex-1 min-h-0 overflow-y-auto thin-scrollbar">
          {navItems.map((item) => {
            if (!item.visible) return null;
            // Add separator above Marketing section
            const showSeparator = item.id === "marketing";

            if (item.subItems && item.subItems.length > 0) {
              const isExpanded = isSectionExpanded(item.id);

              return (
                <div key={item.id} className="mb-[4px]">
                  {showSeparator && (
                    <div className="h-[1px] bg-[#CACACA] my-[12px]"></div>
                  )}
                  <div
                    onClick={() => toggleSection(item.id)}
                    className="flex items-center gap-4 py-[8px] px-[16px] text-[#111827] cursor-pointer transition-all duration-400 rounded-md hover:bg-[#E6E6E6] hover:text-[#111827]"
                  >
                    <span className="flex items-center justify-center text-xl w-5 h-5 flex-shrink-0 [&_svg]:w-full [&_svg]:h-full">
                      {item.icon}
                    </span>
                    <span className="text-[16px] font-normal leading-6 text-[#111827]">
                      {intl.formatMessage({ id: item.labelKey })}
                    </span>
                    <span
                      className={`flex items-center justify-center ml-auto text-base transition-transform duration-400 [&_svg]:w-4 [&_svg]:h-4 ${
                        isExpanded ? "rotate-180" : "rotate-0"
                      }`}
                    >
                      <IoChevronDown className="text-[#111827]" />
                    </span>
                  </div>
                  {isExpanded && (
                    <ul
                      className={`list-none py-1 m-0 ${isRTL ? "pr-8" : "pl-8"}`}
                    >
                      {item.subItems.map((subItem) => {
                        const subItemActive = isActive(
                          subItem.activePath ?? subItem.path,
                        );
                        return (
                          <li key={subItem.id} className="m-0 mb-[4px] p-0">
                            <Link
                              to={subItem.path}
                              onClick={handleLinkClick}
                              className={`flex items-center h-[48px] gap-4 py-2 px-6 text-sm no-underline transition-all duration-400 rounded-md ${
                                subItemActive
                                  ? `bg-[#FAFAFA] text-[#111827] hover:bg-[#FAFAFA] hover:text-[#111827]`
                                  : "text-[#111827] hover:bg-[#E6E6E6] hover:text-[#111827]"
                              }`}
                            >
                              <span className="flex items-center justify-center text-xl w-5 h-5 flex-shrink-0 [&_svg]:w-full [&_svg]:h-full">
                                {subItem.icon}
                              </span>
                              <span className="text-[16px] font-normal leading-6 text-[#111827]">
                                {intl.formatMessage({ id: subItem.labelKey })}
                              </span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              );
            }

            const itemActive = isActive(item.activePath ?? item.path);
            return (
              <li key={item.id} className="m-0 mb-[4px] p-0">
                {showSeparator && (
                  <div className="h-[1px] bg-[#CACACA] my-2 mx-2"></div>
                )}
                <Link
                  to={item.path}
                  onClick={handleLinkClick}
                  className={`flex items-center h-[48px] gap-4 py-[8px] px-[16px] no-underline transition-all duration-400  rounded-md ${
                    itemActive
                      ? `bg-[#FAFAFA] text-[#111827] hover:bg-[#FAFAFA] hover:text-[#111827]`
                      : "text-[#111827] hover:bg-[#E6E6E6] hover:text-[#111827]"
                  }`}
                >
                  <span className="flex items-center justify-center text-xl w-5 h-5 flex-shrink-0 [&_svg]:w-full [&_svg]:h-full">
                    {item.icon}
                  </span>
                  <span className="text-[16px] font-normal leading-6 text-[#111827]">
                    {intl.formatMessage({ id: item.labelKey })}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        {showSettingsLink && (
          <div
            className="mt-auto flex-shrink-0 bg-[#E6E6E6] px-[12px] pt-2"
            style={{
              paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))",
            }}
          >
            <Link
              to="/settings"
              onClick={handleLinkClick}
              className={`flex items-center h-[48px] gap-4 py-[8px] px-[16px] no-underline transition-all duration-400  rounded-md ${
                settingsActive
                  ? `bg-[#FAFAFA] text-[#111827] hover:bg-[#FAFAFA] hover:text-[#111827]'}`
                  : "text-[#111827] hover:bg-[#E6E6E6] hover:text-[#111827]"
              }`}
            >
              <span className="flex items-center justify-center text-xl w-5 h-5 flex-shrink-0 [&_svg]:w-full [&_svg]:h-full">
                <SlSettings />
              </span>
              <span className="text-[16px] font-normal leading-6 text-[#111827]">
                {intl.formatMessage({ id: "sidebar.settings" })}
              </span>
            </Link>
          </div>
        )}
      </aside>
    </>
  );
}
