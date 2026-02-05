import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useIntl } from "react-intl";
import {
  FiCalendar,
  FiSettings,
} from "react-icons/fi";
import {
  HiOutlineClipboardDocumentCheck,
  HiOutlineInboxArrowDown,
  HiOutlineMegaphone,
  HiOutlineChartBar,
  HiOutlineUserGroup,
  HiOutlineWrenchScrewdriver,
  HiOutlineBanknotes,
  HiOutlinePuzzlePiece
} from "react-icons/hi2";
import { IoChevronDown } from "react-icons/io5";

interface NavItemConfig {
  id: string;
  labelKey: string;
  icon: React.ReactNode;
  path: string;
  subItems?: Array<{
    id: string;
    labelKey: string;
    icon: React.ReactNode;
    path: string;
  }>;
}

const navItems: NavItemConfig[] = [
  {
    id: "calendar",
    labelKey: "sidebar.calendar",
    icon: <FiCalendar />,
    path: "/calendar",
  },
  {
    id: "clients",
    labelKey: "sidebar.clients",
    icon: <HiOutlineUserGroup />,
    path: "/clients",
  },
  {
    id: "requests",
    labelKey: "sidebar.requests",
    icon: <HiOutlineInboxArrowDown />,
    path: "/requests",
  },
  {
    id: "jobs",
    labelKey: "sidebar.jobs",
    icon: <HiOutlineWrenchScrewdriver />,
    path: "/jobs",
  },
  {
    id: "invoices",
    labelKey: "sidebar.invoices",
    icon: <HiOutlineClipboardDocumentCheck />,
    path: "/invoices",
  },
  {
    id: "marketing",
    labelKey: "sidebar.marketing",
    icon: <HiOutlineMegaphone />,
    path: "/marketing",
    subItems: [
      {
        id: "insights",
        labelKey: "sidebar.insights",
        icon: <HiOutlineChartBar />,
        path: "/marketing/insights",
      },
      {
        id: "expenses",
        labelKey: "sidebar.expenses",
        icon: <HiOutlineBanknotes />,
        path: "/marketing/expenses",
      },
      {
        id: "apps",
        labelKey: "sidebar.apps",
        icon: <HiOutlinePuzzlePiece />,
        path: "/marketing/apps",
      },
    ],
  },
  {
    id: "insights",
    labelKey: "sidebar.insights",
    icon: <HiOutlineChartBar />,
    path: "/insights",
  },
  {
    id: "expenses",
    labelKey: "sidebar.expenses",
    icon: <HiOutlineBanknotes />,
    path: "/expenses",
  },
  {
    id: "apps",
    labelKey: "sidebar.apps",
    icon: <HiOutlinePuzzlePiece />,
    path: "/apps",
  },
];

export function Sidebar() {
  const intl = useIntl();
  const location = useLocation();
  const isRTL = intl.locale === 'ar';
  const [expandedSections, setExpandedSections] = useState<Set<string>>(
    new Set(["marketing"])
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

  return (
    <aside className={`w-full min-h-[calc(100vh)] bg-[#E6E6E6] flex flex-col relative z-[100] ${isRTL ? 'border-l border-gray-300' : 'border-r border-gray-300'}`}>
      <ul className="list-none p-4 m-0 flex-1 overflow-y-auto">
        {navItems.map((item) => {
          if (item.subItems && item.subItems.length > 0) {
            const isExpanded = isSectionExpanded(item.id);

            return (
              <div key={item.id} className="mb-1">
                <div
                  onClick={() => toggleSection(item.id)}
                  className="flex items-center gap-4 py-2 px-6 text-[#111827] cursor-pointer transition-all duration-200 mx-2 rounded-md hover:bg-[#E6E6E6] hover:text-[#111827]"
                >
                  <span className="flex items-center justify-center text-xl w-5 h-5 flex-shrink-0 [&_svg]:w-full [&_svg]:h-full">
                    {item.icon}
                  </span>
                  <span className="text-sm font-medium leading-6 text-[#111827]">
                    {intl.formatMessage({ id: item.labelKey })}
                  </span>
                  <span
                    className={`flex items-center justify-center ml-auto text-base transition-transform duration-200 [&_svg]:w-4 [&_svg]:h-4 ${
                      isExpanded ? "rotate-180" : "rotate-0"
                    }`}
                  >
                    <IoChevronDown className="text-[#111827]" />
                  </span>
                </div>
                {isExpanded && (
                  <ul className={`list-none py-1 m-0 ${isRTL ? 'pr-8' : 'pl-8'}`}>
                    {item.subItems.map((subItem) => {
                      const subItemActive = isActive(subItem.path);
                      return (
                        <li key={subItem.id} className="m-0 p-0">
                          <Link
                            to={subItem.path}
                            className={`flex items-center h-[48px] gap-4 py-2 px-6 text-sm no-underline transition-all duration-200 mx-2 rounded-md ${
                              subItemActive
                                ? `bg-[#FAFAFA] text-[#111827] hover:bg-[#FAFAFA] hover:text-[#111827] ${isRTL ? 'border-l-[8px]' : 'border-r-[8px]'}`
                                : "text-[#111827] hover:bg-[#E6E6E6] hover:text-[#111827]"
                            }`}
                          >
                            <span className="flex items-center justify-center text-xl w-5 h-5 flex-shrink-0 [&_svg]:w-full [&_svg]:h-full">
                              {subItem.icon}
                            </span>
                            <span className="text-sm font-medium leading-6 text-[#111827]">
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

          const itemActive = isActive(item.path);
          return (
            <li key={item.id} className="m-0 p-0">
              <Link
                to={item.path}
                className={`flex items-center h-[48px] gap-4 py-2 px-6 no-underline transition-all duration-200 mx-2 rounded-md ${
                  itemActive
                    ? `bg-[#FAFAFA] text-[#111827] hover:bg-[#FAFAFA] hover:text-[#111827] ${isRTL ? 'border-l-[8px]' : 'border-r-[8px]'}`
                    : "text-[#111827] hover:bg-[#E6E6E6] hover:text-[#111827]"
                }`}
              >
                <span className="flex items-center justify-center text-xl w-5 h-5 flex-shrink-0 [&_svg]:w-full [&_svg]:h-full">
                  {item.icon}
                </span>
                <span className="text-sm font-medium leading-6 text-[#111827]">
                  {intl.formatMessage({ id: item.labelKey })}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>

      {/* Sticky Settings at Bottom */}
      <div className="sticky bottom-0 bg-[#E6E6E6] pt-2 pb-2">
        <Link
          to="/settings"
          className={`flex items-center h-[48px] gap-4 py-2 px-6 no-underline transition-all duration-200 mx-2 rounded-md ${
            settingsActive
              ? `bg-[#FAFAFA] text-[#111827] hover:bg-[#FAFAFA] hover:text-[#111827] ${isRTL ? 'border-l-[8px]' : 'border-r-[8px]'}`
              : "text-[#111827] hover:bg-[#E6E6E6] hover:text-[#111827]"
          }`}
        >
          <span className="flex items-center justify-center text-xl w-5 h-5 flex-shrink-0 [&_svg]:w-full [&_svg]:h-full">
            <FiSettings />
          </span>
          <span className="text-sm font-medium leading-6 text-[#111827]">
            {intl.formatMessage({ id: "sidebar.settings" })}
          </span>
        </Link>
      </div>
    </aside>
  );
}
