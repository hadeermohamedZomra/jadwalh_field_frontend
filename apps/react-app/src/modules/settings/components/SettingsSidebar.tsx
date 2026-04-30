import { useIntl } from "react-intl";
import { Link, useParams } from "react-router-dom";
import {
  HiOutlineUserGroup,
  HiOutlineWrench,
  HiOutlineMapPin,
  HiArrowsPointingIn,
  HiOutlineDocumentChartBar,
  HiOutlineCalendar,
  HiOutlineBuildingOffice2,
  HiOutlineSquaresPlus,
  HiOutlineCommandLine,
  HiArrowPath,
  HiOutlineUserCircle,
  HiAtSymbol,
  HiOutlineChatBubbleBottomCenterText,
  HiOutlineTicket,
  HiOutlinePuzzlePiece,
} from "react-icons/hi2";
import { HiOutlineDesktopComputer } from "react-icons/hi";
import type { NavCategory } from "../types";
import { useSelector } from "react-redux";
import { getFeatureFlags } from "@/store/profile.slice";
import { useGetProfileData } from "@/services/client-service";

export function SettingsSidebar() {
  const intl = useIntl();
  const { tabId: activeTab = "company-settings" } = useParams<{
    tabId: string;
  }>();

  const featureFlags = useSelector(getFeatureFlags);
  const { data: profileData } = useGetProfileData();
  const hasProductsServicesIndex =
    Array.isArray(profileData?.permissions) &&
    profileData.permissions.includes("products-and-services.index");
  const isFeatureEnabled = (key: string) => Boolean(featureFlags?.[key]);
  const hasBusinessProfileIndex =
    Array.isArray(profileData?.permissions) &&
    profileData.permissions.includes("settings.business-profile.show");
  const hasCustomFieldsIndex =
    Array.isArray(profileData?.permissions) &&
    profileData.permissions.includes("custom-fields.index");
  const getNavigationCategories = (): NavCategory[] => [
    {
      titleKey: "settings.sidebar.businessManagement",
      items: [
        {
          id: "company-settings",
          labelKey: "settings.sidebar.companySettings",
          icon: <HiOutlineBuildingOffice2 size={16} />,
          visible: true,
        },
        {
          id: "business-profile",
          labelKey: "settings.sidebar.businessProfile",
          icon: <HiOutlineDesktopComputer size={16} />,
          visible: hasBusinessProfileIndex,
        },
        {
          id: "products-services",
          labelKey: "settings.sidebar.productsServices",
          icon: <HiOutlineSquaresPlus size={16} />,
          visible: hasProductsServicesIndex,
        },
        {
          id: "custom-fields",
          labelKey: "settings.sidebar.customFields",
          icon: <HiOutlineCommandLine size={16} />,
          // visible: hasCustomFieldsIndex && isFeatureEnabled("custom_fields"),
          visible: true,
        },
        {
          id: "automations",
          labelKey: "settings.sidebar.automations",
          icon: <HiArrowPath size={16} />,
          visible: isFeatureEnabled("automations"),
        },
      ],
    },
    {
      titleKey: "settings.sidebar.teamOrganization",
      items: [
        {
          id: "manage-team",
          labelKey: "settings.sidebar.manageTeam",
          icon: <HiOutlineUserGroup size={16} />,
          visible: isFeatureEnabled("users"),
        },
        {
          id: "work-settings",
          labelKey: "settings.sidebar.workSettings",
          icon: <HiOutlineWrench size={16} />,
          visible: isFeatureEnabled("work-settings"),
        },
        {
          id: "schedule",
          labelKey: "settings.sidebar.schedule",
          icon: <HiOutlineCalendar size={16} />,
          visible: isFeatureEnabled("schedule"),
        },
        {
          id: "location-services",
          labelKey: "settings.sidebar.locationServices",
          icon: <HiOutlineMapPin size={16} />,
          visible: isFeatureEnabled("location-services"),
        },
        {
          id: "route-optimization",
          labelKey: "settings.sidebar.routeOptimization",
          icon: <HiArrowsPointingIn size={16} />,
          visible: isFeatureEnabled("route-optimization"),
        },
        {
          id: "job-forms",
          labelKey: "settings.sidebar.jobForms",
          icon: <HiOutlineDocumentChartBar size={16} />,
          visible: isFeatureEnabled("job-forms"),
        },
      ],
    },
    {
      titleKey: "settings.sidebar.clientCommunication",
      items: [
        {
          id: "client-hub",
          labelKey: "settings.sidebar.clientHub",
          icon: <HiOutlineUserCircle size={16} />,
          visible: isFeatureEnabled("client-hub"),
        },
        {
          id: "emails-text-messages",
          labelKey: "settings.sidebar.emailsTextMessages",
          icon: <HiAtSymbol size={16} />,
          visible: isFeatureEnabled("emails-text-messages"),
        },
        {
          id: "requests",
          labelKey: "settings.sidebar.requests",
          icon: <HiOutlineChatBubbleBottomCenterText size={16} />,
          visible: isFeatureEnabled("requests"),
        },
        {
          id: "bookings",
          labelKey: "settings.sidebar.bookings",
          icon: <HiOutlineTicket size={16} />,
          visible: isFeatureEnabled("bookings"),
        },
      ],
    },
    {
      titleKey: "settings.sidebar.connectedApps",
      items: [
        {
          id: "payment-integrations",
          labelKey: "settings.sidebar.paymentIntegrations",
          icon: <HiOutlinePuzzlePiece size={16} />,
          visible: isFeatureEnabled("payment-integrations"),
        },
      ],
    },
  ];
  // Update active state based on current route
  const categoriesWithActiveState = getNavigationCategories().map(
    (category) => ({
      ...category,
      items: category.items.map((item) => ({
        ...item,
        visible: item.visible,
        isActive: item.id === activeTab,
      })),
    }),
  );


  return (
    <aside
      className={`w-[314px] bg-white rounded-lg border-r border-[0.5px] py-1 border-[#3C3C434A] h-fit`}
    >
      <nav>
        {categoriesWithActiveState.map((category, categoryIndex) =>
          category.items.some((item) => item.visible) ? (
            <div key={category.titleKey}>
              <h2
                className={`text-xs font-semibold text-[#374151] tracking-wide py-[6px] px-[12px]`}
              >
                {intl.formatMessage({ id: category.titleKey })}
              </h2>
              <ul
                className={`${categoryIndex < categoriesWithActiveState.length - 1 ? "border-b border-[#E5E7EB] mb-1" : "mb-0"}`}
              >
                {category.items.map(
                  (item) =>
                    item.visible && (
                      <li key={item.id}>
                        <Link
                          to={`/settings/${item.id}`}
                          className={`w-full flex items-center h-[38px] gap-3 px-4 text-sm text-[#111827] transition-colors relative block no-underline ${
                            item.isActive
                              ? "bg-[#E5E7EB]"
                              : "bg-white hover:bg-[#E5E7EB]"
                          }`}
                        >
                          <span
                            className={`flex items-center text-[#111827] justify-center flex-shrink-0 w-4 h-4`}
                          >
                            {item.icon}
                          </span>
                          <span
                            className={`text-sm font-normal text-[#111827] flex-1`}
                          >
                            {intl.formatMessage({ id: item.labelKey })}
                          </span>
                        </Link>
                      </li>
                    ),
                )}
              </ul>
            </div>
          ) : null,
        )}
      </nav>
    </aside>
  );
}
