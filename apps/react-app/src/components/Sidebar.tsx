import React, { useEffect, useLayoutEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useIntl } from "react-intl";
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
  HiOutlineCog6Tooth,
  HiOutlineDocumentText,
  HiOutlineReceiptRefund,
} from "react-icons/hi2";
import { IoChevronDown } from "react-icons/io5";
import logoImg from "@/assets/svg/logo.svg?url";
import { useNavigate } from "react-router-dom";
import { useGetProfileData } from "@/services/client-service";
import { resolveProfileCompanyName } from "@/utils/profile-company";
import { useMediaQuery } from "usehooks-ts";
import { useSelector } from "react-redux";
import { getFeatureFlags } from "@/store/profile.slice";
import { useHasPermission } from "@/hooks/usePermission";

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
  const hasQuotesIndex = useHasPermission("quotes.index");
  const hasInvoicesIndex = useHasPermission("invoices.index");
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
      id: "quotes",
      labelKey: "sidebar.quotes",
      icon: <HiOutlineClipboardDocumentCheck color="#0D2B46" />,
      path: "/quotes",
      visible: hasQuotesIndex && isFeatureEnabled("quotes"),
    },
    {
      id: "jobs",
      labelKey: "sidebar.jobs",
      icon: <HiOutlineWrenchScrewdriver color="#0D2B46" />,
      path: "/jobs",
      visible: isFeatureEnabled("jobs") && hasJobsIndex,
    },
    {
      id: "sales",
      labelKey: "sidebar.sales",
      icon: <HiOutlineBanknotes color="#0D2B46" />,
      path: "/sales",
      visible: hasInvoicesIndex && isFeatureEnabled("invoices"),
      subItems: [
        {
          id: "invoices",
          labelKey: "sidebar.invoices",
          icon: <HiOutlineClipboardDocumentCheck color="#0D2B46" />,
          path: "/invoices",
          visible: hasInvoicesIndex && isFeatureEnabled("invoices"),
        },
        {
          id: "credit-notes",
          labelKey: "sidebar.creditNotes",
          icon: <HiOutlineDocumentText color="#0D2B46" />,
          path: "/credit-notes",
          visible: hasInvoicesIndex && isFeatureEnabled("invoices"),
        },
        {
          id: "receipt-vouchers",
          labelKey: "sidebar.receiptVouchers",
          icon: <HiOutlineReceiptRefund color="#0D2B46" />,
          path: "/receipt-vouchers",
          visible: hasInvoicesIndex && isFeatureEnabled("invoices"),
        },
      ],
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
  const { data: profileData, isPending: isProfilePending } =
    useGetProfileData();
  const navigate = useNavigate();
  const roleKey = Number(profileData?.role_key);
  const isOverlaySidebar = Boolean(onClose);
  const isDockedSidebar = !isOverlaySidebar;
  const showSettingsLink =
    isProfilePending || roleKey === 1 || roleKey === 5;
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

  // Auto-expand parent section when on a sub-item route
  useEffect(() => {
    setExpandedSections((prev) => {
      const next = new Set(prev);
      for (const item of navItems) {
        if (!item.subItems) continue;
        for (const subItem of item.subItems) {
          if (isActive(subItem.activePath ?? subItem.path)) {
            next.add(item.id);
          }
        }
      }
      return next;
    });
  }, [location.pathname]);

  // Close sidebar when clicking on a link (mobile)
  const handleLinkClick = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (onClose) {
      onClose();
    }
  };

  // Re-measure viewport when drawer opens (Android/ColorOS URL bar, OPPO gesture bar).
  useLayoutEffect(() => {
    if (!isOverlaySidebar || !isOpen) return;
    window.dispatchEvent(new Event("resize"));
    const id = window.requestAnimationFrame(() => {
      window.dispatchEvent(new Event("resize"));
    });
    return () => window.cancelAnimationFrame(id);
  }, [isOverlaySidebar, isOpen]);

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

      <aside
        className={`
          ${isDockedSidebar ? "relative h-full w-full" : "fixed"}
          ${isOverlaySidebar ? (isRTL ? "right-0" : "left-0") : ""}
          ${isOverlaySidebar ? "w-[256px] max-w-[80vw]" : ""}
          bg-[#E6E6E6]
          app-sidebar-shell
          z-[100]
          transition-transform duration-400 ease-in-out
          ${!isRTL ? "md:rounded-tl-2xl" : "md:rounded-tr-2xl"}
          rounded-none md:rounded-tl-2xl md:rounded-tr-2xl
        `}
        style={{
          ...(isOverlaySidebar
            ? {
                top: "var(--app-header-height)",
                transform: getTransform(),
              }
            : {}),
          height: isDockedSidebar ? "100%" : "var(--app-content-height)",
          maxHeight: "var(--app-content-height)",
        }}
      >
        <div className="min-h-0 shrink-0">
          {onClose ? (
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
          ) : null}
          {isMobile ? (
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
              {resolveProfileCompanyName(profileData)}
            </h1>
          </div>
          ) : null}
        </div>
        <nav
          aria-label="Main navigation"
          className="app-sidebar-shell__nav thin-scrollbar overscroll-y-contain px-[12px] py-[16px]"
        >
          <ul className="m-0 list-none p-0">
          {navItems.map((item) => {
            if (!item.visible) return null;
            // Add separator above Marketing section
            const showSeparator = item.id === "marketing" || item.id === "sales";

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
        </nav>
        {showSettingsLink ? (
          <footer className="app-sidebar-shell__footer  px-[12px] pt-2">
            <Link
              to="/settings"
              onClick={handleLinkClick}
              className={`flex h-[48px] items-center gap-4 rounded-md px-[16px] py-[8px] no-underline transition-all duration-400 ${
                settingsActive
                  ? "bg-[#FAFAFA] text-[#111827] hover:bg-[#FAFAFA] hover:text-[#111827]"
                  : "text-[#111827] hover:bg-[#E6E6E6] hover:text-[#111827]"
              }`}
            >
              <span className="flex h-5 w-5 shrink-0 items-center justify-center text-xl [&_svg]:h-full [&_svg]:w-full">
                <HiOutlineCog6Tooth color="#0D2B46" />
              </span>
              <span className="text-[16px] font-normal leading-6 text-[#111827]">
                {intl.formatMessage({ id: "sidebar.settings" })}
              </span>
            </Link>
          </footer>
        ) : null}
      </aside>
    </>
  );
}
